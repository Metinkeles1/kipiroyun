import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import type { Ctx } from "../draw";
import { BoardScene, startGame, type Point } from "../kit";
import { drawPicture } from "./art";
import { paints } from "./pictures";
import type { Session, SessionEvent } from "./session";

/** Bu alandan küçük parçaların çevresine dokunmak da yeter (resim 100x100 birimdir). */
const SMALL = 110;

class PaintScene extends BoardScene {
  private session: Session;
  private shapes: { path: Path2D; small: boolean }[] = [];
  private frame = { left: 0, top: 0, size: 1 };
  private probe = document.createElement("canvas").getContext("2d")!;
  private ctx!: Ctx;
  private canvasTexture!: Phaser.Textures.CanvasTexture;
  private touched: Point = { x: 0, y: 0 };

  constructor(session: Session) {
    super("boyama");
    this.session = session;
    this.probe.lineWidth = 5;
    this.shapes = session.picture.regions.map((d) => {
      const path = new Path2D(d);
      let area = 0;
      for (let x = 1; x < 100; x += 2) for (let y = 1; y < 100; y += 2) if (this.probe.isPointInPath(path, x, y)) area += 4;
      return { path, small: area < SMALL };
    });
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", (point) => {
      const { left, top, size } = this.frame;
      const [x, y] = [((point.x - left) / size) * 100, ((point.y - top) / size) * 100];
      if (x < 0 || y < 0 || x > 100 || y > 100) return;
      this.touched = point;
      const inside = this.shapes.findLastIndex(({ path }) => this.probe.isPointInPath(path, x, y));
      const near = this.shapes[inside]?.small ? -1 : this.shapes.findLastIndex(({ path, small }) => small && this.probe.isPointInStroke(path, x, y));
      this.session.fill(near > inside ? near : inside);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const size = Math.floor(Math.min(width, height) * 0.97);
    this.frame = { left: (width - size) / 2, top: (height - size) / 2, size };
    const key = `boyama-${size}`;
    this.canvasTexture = this.textures.exists(key)
      ? (this.textures.get(key) as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas(key, size, size)!;
    this.ctx = this.canvasTexture.getContext();
    this.draw();
    this.add.image(width / 2, height / 2, key);
  }

  private draw() {
    drawPicture(this.ctx, this.session.picture, this.session.fills, this.frame.size);
    this.canvasTexture.refresh();
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "tool") return playSound("pick");
    if (event.type === "done") {
      playSound("win");
      return this.confetti(paints.map(({ color }) => color));
    }
    this.draw();
    if (event.type === "reset") return;
    const { color } = paints[this.session.status.paint];
    playSound(this.session.status.left === 0 ? "complete" : "drop");
    vibrate(10);
    this.burst(this.touched.x, this.touched.y, [color, "#ffffff"], 10, this.frame.size * 0.012);
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new PaintScene(session));
