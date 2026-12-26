import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { formatScore } from "@/lib/score";
import { subscribe } from "@/lib/storage";
import { readVehicle } from "@/lib/useStars";
import { box, circle } from "../draw";
import { BoardScene, drawShapes, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { HEARTS, LANES } from "./rules";
import type { Session, SessionEvent } from "./session";

const INK = "#23285c";
const RIGHT = "#2fa84f";
const WRONG = "#d8343c";

type Board = { back: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text };

class RoadScene extends BoardScene {
  private session: Session;
  private vehicleId = "";
  private marks!: Phaser.GameObjects.Graphics;
  private gate!: Phaser.GameObjects.Container;
  private boards: Board[] = [];
  private bushes: Phaser.GameObjects.Image[] = [];
  private car!: Phaser.GameObjects.Image;
  private sum!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private showHearts!: (count: number) => void;
  private road = { left: 0, lane: 0, from: 0, carY: 0, carLong: 0 };
  private travel = 0;
  private passed = 0;

  constructor(session: Session) {
    super("carpim-yolu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(subscribe(() => readVehicle().id !== this.vehicleId && this.rebuild()));
    this.listen("pointerdown", ({ x }) => {
      this.session.steer(Math.max(0, Math.min(LANES - 1, Math.floor((x - this.road.left) / this.road.lane))));
    });
    this.listenKeys((event) => {
      const { lane } = this.session;
      const to = { ArrowLeft: lane - 1, ArrowRight: lane + 1, ArrowUp: lane, " ": lane, 1: 0, 2: 1, 3: 2 }[event.key];
      if (to === undefined || this.session.status.phase !== "playing") return;
      event.preventDefault();
      if (!event.repeat) this.session.steer(to);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const roadWidth = Math.min(width * 0.82, height * 0.72);
    const lane = roadWidth / LANES;
    const carLong = Math.min(lane * 1.25, height * 0.18);
    const unit = Math.min(width, height * 0.8);
    this.road = { left: (width - roadWidth) / 2, lane, from: height * 0.16, carY: height * 0.985 - carLong / 2, carLong };
    this.passed = 0;

    const ground = this.add.graphics();
    ground.fillStyle(0x7ccb5c, 1).fillRect(0, 0, width, height);
    ground.fillStyle(0x596279, 1).fillRect(this.road.left, 0, roadWidth, height);
    ground.fillStyle(0xffffff, 1);
    for (const x of [this.road.left, this.road.left + roadWidth]) ground.fillRect(x - lane * 0.03, 0, lane * 0.06, height);
    this.marks = this.add.graphics();

    const bush = lane * 0.42;
    const key = this.unitTexture("yol-cali", bush, 1.2, 1.2, 0.6, 0.6, (ctx) => {
      circle(ctx, 0, 0.06, 0.5, "#3c8d3a");
      for (const [x, y, r] of [[-0.2, -0.05, 0.27], [0.2, -0.02, 0.27], [0, -0.2, 0.26]]) circle(ctx, x, y, r, "#58b54c");
      for (const [x, y] of [[-0.18, 0], [0.16, -0.16], [0.08, 0.2]]) circle(ctx, x, y, 0.07, "#ffd33d");
    });
    this.bushes = Array.from({ length: 10 }, (_, i) =>
      this.add.image(i % 2 === 0 ? this.road.left * 0.45 : width - this.road.left * 0.45, (i / 10) * height * 1.2, key),
    );

    this.boards = Array.from({ length: LANES }, (_, i) => {
      const x = this.road.left + lane * (i + 0.5);
      const back = this.add.rectangle(x, 0, lane * 0.88, lane * 0.6, 0xffffff).setStrokeStyle(lane * 0.05, toNumber(INK));
      return { back, text: this.label(x, 0, "", lane * 0.44, { color: INK }) };
    });
    const beam = this.add.rectangle(width / 2, -lane * 0.36, roadWidth * 1.06, lane * 0.12, 0xffc928);
    this.gate = this.add.container(0, 0, [beam, ...this.boards.flatMap(({ back, text }) => [back, text])]).setDepth(10);

    const vehicle = readVehicle();
    this.vehicleId = vehicle.id;
    const carKey = this.unitTexture(`yol-${vehicle.id}`, carLong / 2.3, 2.3, 1.2, 1.15, 0.6, (ctx) => drawShapes(ctx, vehicle.top));
    this.car = this.add.image(this.laneX(this.session.lane), this.road.carY, carKey).setAngle(-90).setDepth(20);

    const panel = this.unitTexture("yol-soru", unit, 0.78, 0.17, 0, 0, (ctx) => {
      box(ctx, 0, 0.012, 0.78, 0.158, 0.045, "rgb(35 40 92 / 0.35)");
      box(ctx, 0, 0, 0.78, 0.155, 0.045, "#ffffff");
    });
    const panelY = unit * 0.2;
    this.add.image(width / 2, panelY, panel).setDepth(30);
    this.sum = this.label(width / 2, panelY - unit * 0.005, "", unit * 0.125, { color: INK }).setDepth(31);
    this.showHearts = this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS);
    this.showHearts(this.session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, "", unit * 0.095, { color: "#ffffff" })
      .setOrigin(1, 0.5).setDepth(60).setStroke(INK, unit * 0.018);
    this.showQuestion();
    this.place();
  }

  private laneX = (lane: number) => this.road.left + this.road.lane * (lane + 0.5);

  private showQuestion() {
    const { question, answered, lane, score } = this.session;
    this.boards.forEach(({ back, text }, i) => {
      const color = answered && i === question.correct ? RIGHT : answered === "wrong" && i === lane ? WRONG : "#ffffff";
      back.setFillStyle(toNumber(color));
      text.setText(String(question.answers[i])).setColor(color === "#ffffff" ? INK : "#ffffff");
    });
    this.sum.setText(`${question.a} × ${question.b} = ${answered ? question.a * question.b : "?"}`);
    this.scoreText.setText(formatScore(score));
  }

  /** Kapı üstten gelir; doğru cevapta arabanın üstünden geçip gider. */
  private place() {
    const { from, carY, carLong, lane } = this.road;
    const end = carY - carLong * 0.5 - lane * 0.35;
    this.gate.setY(from + (end - from) * this.session.progress + this.passed);
    this.marks.clear().fillStyle(0xffffff, 0.75);
    const step = lane * 0.9;
    for (let i = 1; i < LANES; i++) {
      for (let y = (this.travel % step) - step; y < this.scale.height; y += step) {
        this.marks.fillRect(this.road.left + lane * i - lane * 0.03, y, lane * 0.06, step * 0.5);
      }
    }
  }

  update(_time: number, delta: number) {
    if (!this.gate) return;
    const { session, scale: { height } } = this;
    session.update(delta / 1000);
    if (session.status.phase !== "playing" || session.answered === "wrong") return;
    const speed = height * (session.turbo ? 1.6 : 0.5 + Math.min(0.35, session.status.solved * 0.008)) * Math.min(delta / 1000, 0.05);
    if (session.answered === "right") this.passed += speed * 1.6;
    this.travel += speed;
    for (const bush of this.bushes) {
      bush.y += speed;
      if (bush.y > height * 1.1) bush.y -= height * 1.2;
    }
    if (session.turbo && !this.calm) this.burst(this.car.x, this.car.y + this.road.carLong * 0.5, ["#ffc928", "#ff7a2e"], 1, this.road.lane * 0.05, { depth: 15, up: -this.road.lane * 0.3 });
    this.place();
  }

  private handleSession = (event: SessionEvent) => {
    const { car, road, session } = this;
    if (event.type === "phase") return this.rebuild();
    if (event.type === "question") {
      this.passed = 0;
      this.showQuestion();
      return this.place();
    }
    if (event.type === "turbo") return playSound("turbo");
    if (event.type === "lane") {
      playSound("pick");
      const x = this.laneX(session.lane);
      this.tweens.killTweensOf(car);
      if (this.calm) return void car.setPosition(x, road.carY).setAngle(-90);
      this.tweens.add({ targets: car, x, duration: 180, ease: "Sine.easeOut" });
      this.tweens.add({ targets: car, angle: x > car.x ? -76 : -104, duration: 90, yoyo: true, onComplete: () => car.setAngle(-90) });
      return;
    }
    this.showQuestion();
    this.showHearts(session.hearts);
    const { streak } = session.status;
    if (event.type === "right") {
      playSound("complete");
      const praise = event.heart ? "Bir can!" : streak >= 3 && streak % 3 === 0 ? `${streak} doğru!` : `+${event.points}`;
      this.floatText(car.x, car.y - road.carLong * 0.7, praise, road.lane * 0.36, "#ffe14d");
      this.burst(car.x, car.y - road.carLong * 0.5, paletteColors, 14, road.lane * 0.07);
    } else {
      playSound("wrong");
      vibrate(40);
      if (!this.calm) this.tweens.add({ targets: car, x: car.x + road.lane * 0.06, duration: 50, yoyo: true, repeat: 3 });
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RoadScene(session), 2);
