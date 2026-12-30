import type * as Phaser from "phaser";
import { playNote, playSound, vibrate } from "@/lib/sound";
import { formatScore } from "@/lib/score";
import { subscribe } from "@/lib/storage";
import { readVehicle } from "@/lib/useStars";
import { box } from "../draw";
import { BoardScene, drawShapes, startGame } from "../kit";
import { RIGHT, WRONG, keyColors, paletteColors, streakNote } from "../palette";
import { GEARS, HEARTS, LANES, solve, sumText } from "./rules";
import { placeAt } from "./places";
import type { Session, SessionEvent } from "./session";

const INK = "#23285c";
/** Hız göstergesinin rengi yeşilden kırmızıya gider. */
const gearColor = (gear: number) => (gear <= 3 ? 0x5fd36a : gear <= 6 ? 0xffd33d : gear <= 8 ? 0xff9440 : 0xff4d5e);

type Board = { back: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text };

class RoadScene extends BoardScene {
  private session: Session;
  private vehicleId = "";
  private placeId = "";
  private marks!: Phaser.GameObjects.Graphics;
  private gate!: Phaser.GameObjects.Container;
  private boards: Board[] = [];
  private decor: Phaser.GameObjects.Image[] = [];
  private car!: Phaser.GameObjects.Image;
  private sum!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private cells: Phaser.GameObjects.Rectangle[] = [];
  private friend!: ReturnType<BoardScene["addFriend"]>;
  private showHearts!: (count: number) => void;
  private road = { left: 0, lane: 0, from: 0, carY: 0, carLong: 0 };
  private travel = 0;
  private passed = 0;
  private touch: { id: number; x: number; moved: boolean } | null = null;
  /** Görünen hız; vites değişince yumuşakça yetişir. */
  private pace = 0;

  constructor(session: Session) {
    super("carpim-yolu");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.onCleanUp(subscribe(() => readVehicle().id !== this.vehicleId && this.rebuild()));
    const laneAt = (x: number) => Math.max(0, Math.min(LANES - 1, Math.floor((x - this.road.left) / this.road.lane)));
    // Araba parmağın altındaki şeride gelir. Kaydırmadan kendi şeridine dokunan turbo açar.
    const follow = (x: number) => {
      if (laneAt(x) === this.session.lane) return;
      this.session.steer(laneAt(x));
      if (this.touch) this.touch.moved = true;
    };
    this.listen("pointerdown", ({ x }, event) => {
      if (this.touch) return;
      this.game.canvas.setPointerCapture(event.pointerId);
      this.touch = { id: event.pointerId, x, moved: this.session.status.waiting };
      this.session.go();
      follow(x);
    });
    this.listen("pointermove", ({ x }, event) => {
      if (this.touch?.id !== event.pointerId) return;
      if (Math.abs(x - this.touch.x) > this.road.lane * 0.15) this.touch.moved = true;
      follow(x);
    });
    this.listen("pointerup", (_point, event) => {
      if (this.touch?.id !== event.pointerId) return;
      if (!this.touch.moved) this.session.steer(this.session.lane);
      this.touch = null;
    });
    this.listen("pointercancel", () => (this.touch = null));
    this.listenKeys((event) => {
      const { lane } = this.session;
      const to = { ArrowLeft: lane - 1, ArrowRight: lane + 1, ArrowUp: lane, " ": lane, 1: 0, 2: 1, 3: 2 }[event.key];
      if (to === undefined || this.session.status.phase !== "playing") return;
      event.preventDefault();
      if (event.repeat) return;
      if (this.session.status.waiting) {
        this.session.go();
        if (to === lane) return;
      }
      this.session.steer(to);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const roadWidth = Math.min(width * 0.82, height * 0.72);
    const lane = roadWidth / LANES;
    const carLong = Math.min(lane * 1.25, height * 0.18);
    const unit = Math.min(width, height * 0.8);
    this.road = { left: (width - roadWidth) / 2, lane, from: unit * 0.33 + lane * 0.4, carY: height * 0.975 - carLong / 2, carLong };
    this.passed = 0;
    const place = placeAt(this.session.status.solved);
    this.placeId = place.id;

    const ground = this.add.graphics();
    ground.fillStyle(place.ground, 1).fillRect(0, 0, width, height);
    ground.fillStyle(place.road, 1).fillRect(this.road.left, 0, roadWidth, height);
    ground.fillStyle(place.edge, 1);
    for (const x of [this.road.left, this.road.left + roadWidth]) ground.fillRect(x - lane * 0.03, 0, lane * 0.06, height);
    this.marks = this.add.graphics();

    const size = lane * 0.46;
    const keys = [0, 1].map((kind) => this.unitTexture(`yol-${place.id}-${kind}`, size, 1.2, 1.2, 0.6, 0.6, (ctx) => place.decor(ctx, kind)));
    this.decor = Array.from({ length: 10 }, (_, i) =>
      this.add.image(i % 2 === 0 ? this.road.left * 0.45 : width - this.road.left * 0.45, (i / 10) * height * 1.2, keys[Math.floor(i / 2) % 2]),
    );

    this.boards = Array.from({ length: LANES }, (_, i) => {
      const x = this.road.left + lane * (i + 0.5);
      const back = this.add.image(x, 0, this.boardTexture(keyColors[i]));
      return { back, text: this.label(x, 0, "", lane * 0.46, { color: "#ffffff" }) };
    });
    const beam = this.add.rectangle(width / 2, -lane * 0.36, roadWidth * 1.06, lane * 0.12, 0xffc928);
    this.gate = this.add.container(0, 0, [beam, ...this.boards.flatMap(({ back, text }) => [back, text])]).setDepth(10);

    const vehicle = readVehicle();
    this.vehicleId = vehicle.id;
    const carKey = this.unitTexture(`yol-${vehicle.id}`, carLong / 2.3, 2.3, 1.2, 1.15, 0.6, (ctx) => drawShapes(ctx, vehicle.top));
    this.car = this.add.image(this.laneX(this.session.lane), this.road.carY, carKey).setAngle(-90).setDepth(20);

    const panel = this.unitTexture("yol-soru", unit, 0.78, 0.19, 0, 0, (ctx) => {
      box(ctx, 0, 0.012, 0.78, 0.175, 0.045, "rgb(35 40 92 / 0.35)");
      box(ctx, 0, 0, 0.78, 0.172, 0.045, "#ffffff");
    });
    const panelY = unit * 0.225;
    this.friend = this.addFriend(width / 2 + unit * 0.05, unit * 0.09, unit * 0.055);
    this.add.image(width / 2, panelY, panel).setDepth(30);
    this.sum = this.label(width / 2, panelY - unit * 0.02, "", unit * 0.125, { color: INK }).setDepth(31);
    const cell = (unit * 0.68) / GEARS;
    this.cells = Array.from({ length: GEARS }, (_, i) =>
      this.add.rectangle(width / 2 - unit * 0.34 + cell * (i + 0.5), panelY + unit * 0.056, cell * 0.8, unit * 0.018, 0xd9dfee).setDepth(31),
    );
    this.showHearts = this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS, this.session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, "", unit * 0.095, { color: "#ffffff" })
      .setOrigin(1, 0.5).setDepth(60).setStroke(INK, unit * 0.018);
    this.showQuestion();
    this.showGear();
    this.place();
  }

  private boardTexture(color: string) {
    return this.unitTexture(`kapi-${color}`, this.road.lane, 0.94, 0.68, 0.47, 0.34, (ctx) => {
      box(ctx, -0.45, -0.32, 0.9, 0.64, 0.12, "#ffffff");
      box(ctx, -0.4, -0.27, 0.8, 0.54, 0.08, color);
    });
  }

  private laneX = (lane: number) => this.road.left + this.road.lane * (lane + 0.5);

  private showQuestion() {
    const { question, answered, lane, score } = this.session;
    this.boards.forEach(({ back, text }, i) => {
      const color = answered && i === question.correct ? RIGHT : answered === "wrong" && i === lane ? WRONG : keyColors[i];
      const alpha = answered && color === keyColors[i] ? 0.35 : 1;
      back.setTexture(this.boardTexture(color)).setAlpha(alpha);
      text.setText(String(question.answers[i])).setAlpha(alpha);
    });
    this.sum.setText(`${sumText(question)} = ${answered ? solve(question) : "?"}`);
    this.scoreText.setText(formatScore(score));
  }

  private showGear() {
    const { gear } = this.session;
    this.cells.forEach((cell, i) => cell.setFillStyle(i < gear ? gearColor(i + 1) : 0xd9dfee));
  }

  private pop(targets: object | object[], from = 0.4, duration = 260) {
    if (this.calm) return;
    this.tweens.killTweensOf(targets);
    this.tweens.add({ targets, scale: { from, to: 1 }, duration, ease: "Back.easeOut" });
  }

  /** Kapı üstten gelir; doğru cevapta arabanın üstünden geçip gider. */
  private place() {
    const { from, carY, carLong, lane, left } = this.road;
    const { height } = this.scale;
    const end = carY - carLong * 0.5 - lane * 0.35;
    this.gate.setY(from + (end - from) * this.session.progress + this.passed);
    this.marks.clear().fillStyle(0xffffff, 0.75);
    const step = lane * 0.9;
    for (let i = 1; i < LANES; i++) {
      for (let y = (this.travel % step) - step; y < height; y += step) {
        this.marks.fillRect(left + lane * i - lane * 0.03, y, lane * 0.06, step * 0.5);
      }
    }
    if (this.calm) return;
    // Hızlandıkça yolda rüzgâr çizgileri çoğalır.
    const lines = this.session.turbo ? 12 : Math.max(0, this.session.gear - 3);
    this.marks.fillStyle(0xffffff, 0.3);
    for (let i = 0; i < lines; i++) {
      const y = ((this.travel * 1.7 + i * height * 0.37) % (height * 1.3)) - height * 0.3;
      this.marks.fillRect(left + ((i * 0.382 + 0.09) % 1) * lane * LANES, y, lane * 0.025, height * 0.13);
    }
  }

  update(_time: number, delta: number) {
    if (!this.gate) return;
    const { session, car, road, scale: { height } } = this;
    session.update(delta / 1000);
    if (session.status.phase !== "playing" || session.status.waiting || session.answered === "wrong") {
      this.pace = 0;
      return;
    }
    const seconds = Math.min(delta / 1000, 0.05);
    this.pace += ((session.turbo ? 2 : 0.4 + session.gear * 0.11) - this.pace) * Math.min(1, seconds * 5);
    const speed = height * this.pace * seconds;
    if (session.answered === "right") this.passed += speed * 1.4;
    this.travel += speed;
    for (const image of this.decor) {
      image.y += speed;
      if (image.y > height * 1.1) image.y -= height * 1.2;
    }
    if (!this.calm) {
      car.y = road.carY + Math.sin(this.travel / (road.lane * 0.25)) * road.lane * 0.012;
      if (session.turbo || Math.random() < session.gear * 0.03) {
        const colors = session.turbo || session.gear >= 7 ? ["#ffc928", "#ff7a2e"] : ["#ffffff", "#dfe5f2"];
        this.burst(car.x, road.carY + road.carLong * 0.5, colors, 1, road.lane * 0.045, { depth: 15, up: -road.lane * 0.3 });
      }
    }
    this.place();
  }

  private handleSession = (event: SessionEvent) => {
    const { car, road, session } = this;
    const { width, height } = this.scale;
    const middle = height * 0.5;
    if (event.type === "phase") {
      this.rebuild();
      if (session.status.phase === "playing") session.wait();
      return;
    }
    if (event.type === "go") {
      if (!session.status.waiting) this.floatText(width / 2, middle, placeAt(0).hello, road.lane * 0.6, "#ffe14d");
      return;
    }
    if (event.type === "question") {
      this.passed = 0;
      const place = placeAt(session.status.solved);
      if (place.id !== this.placeId) {
        this.rebuild();
        this.flash(0xffffff, 0.9, 450);
        this.floatText(width / 2, middle, place.hello, road.lane * 0.6, "#ffe14d");
        this.friend.react("wow");
        playSound("win");
      } else {
        this.showQuestion();
        this.friend.react("happy", false);
      }
      this.pop(this.sum);
      return this.place();
    }
    if (event.type === "turbo") return playSound("turbo");
    if (event.type === "lane") {
      playSound("pick");
      const x = this.laneX(session.lane);
      this.tweens.killTweensOf(car);
      car.setAngle(-90);
      if (this.calm) return void car.setX(x);
      this.tweens.add({ targets: car, x, duration: 180, ease: "Sine.easeOut" });
      this.tweens.add({ targets: car, angle: x > car.x ? -76 : -104, duration: 90, yoyo: true, onComplete: () => car.setAngle(-90) });
      return;
    }
    this.showQuestion();
    this.showGear();
    this.showHearts(session.hearts);
    const { streak } = session.status;
    if (event.type === "right") {
      playSound("complete");
      playNote(streakNote(streak), 0.25);
      const praise = event.heart ? "Bir can!" : event.faster ? "Hızlandın!" : streak % 5 === 0 ? `${streak} doğru!` : `+${event.points}`;
      this.floatText(car.x, road.carY - road.carLong * 0.7, praise, road.lane * 0.38, "#ffe14d");
      this.burst(car.x, road.carY - road.carLong * 0.5, paletteColors, event.faster ? 26 : 16, road.lane * 0.07);
      this.ripple(car.x, road.carY - road.carLong * 0.5, road.lane * 0.6, 0xffffff);
      this.friend.react("wow");
      this.pop([this.sum, this.scoreText], 1.3);
      if (event.faster) this.pop(this.cells[session.gear - 1], 3, 400);
    } else {
      playSound("wrong");
      vibrate(40);
      this.friend.react("sad");
      if (this.calm) return;
      this.cameras.main.shake(260, 0.012);
      this.burst(car.x, road.carY, ["#ffffff", "#c9d2e6"], 14, road.lane * 0.09, { depth: 15 });
      this.tweens.killTweensOf(car);
      this.tweens.add({ targets: car, angle: 270, duration: 800, ease: "Cubic.easeOut", onComplete: () => car.setAngle(-90) });
    }
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new RoadScene(session), 2);
