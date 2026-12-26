import type * as Phaser from "phaser";
import { buddyShapes, findBuddy, type Mood } from "@/lib/buddies";
import { playSound, vibrate } from "@/lib/sound";
import { circle, oval } from "../draw";
import { BUDDY_ORIGIN, BoardScene, drawShapes, startGame, type Point } from "../kit";
import { paletteColors } from "../palette";
import { HEIGHT, SIZE, neighbors, pickCell, spot } from "./rules";
import type { Session, SessionEvent } from "./session";

const HOP_MS = 200;
const cat = findBuddy("mirnav");

class CatScene extends BoardScene {
  private session: Session;
  private grid = { left: 0, top: 0, cell: 1 };
  private player!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Ellipse;
  /** Dokunulan veya fareyle üstüne gelinen hücreyi gösteren halka */
  private ring!: Phaser.GameObjects.Arc;
  private pressed = new Set<number>();
  private bushes = new Map<number, Phaser.GameObjects.Image>();

  constructor(session: Session) {
    super("kediyi-yakala");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    // Basınca seçilen hücre halkayla görünür, parmak kaydırılınca değişir, bırakınca çalı dikilir.
    this.listen("pointerdown", (point, { pointerId }) => {
      this.pressed.add(pointerId);
      this.aim(point);
    });
    this.listen("pointermove", (point, { pointerId, pointerType }) => {
      if (this.pressed.has(pointerId) || pointerType === "mouse") this.aim(point);
    });
    this.listen("pointerup", (point, { pointerId }) => {
      const cell = this.pressed.delete(pointerId) ? this.aim(point) : -1;
      this.ring.setVisible(false);
      if (cell !== -1) this.tap(cell);
    });
    for (const type of ["pointercancel", "pointerleave"] as const) {
      this.listen(type, (_, { pointerId }) => {
        this.pressed.delete(pointerId);
        this.ring.setVisible(false);
      });
    }
  }

  private aim({ x, y }: Point) {
    const { left, top, cell: size } = this.grid;
    const { state, status } = this.session;
    const cell = status.outcome === "playing" ? pickCell(state.cat, (x - left) / size, (y - top) / size) : -1;
    const free = cell !== -1 && cell !== state.cat && !state.walls[cell];
    this.ring.setVisible(free);
    if (free) this.ring.setPosition(this.place(cell).x, this.place(cell).y);
    return cell;
  }

  /** Dolu yere dokununca çalı veya kedi sallanır; dokunuş boşa gitmiş gibi olmaz. */
  private tap(cell: number) {
    if (this.session.plant(cell)) return;
    playSound("wrong");
    const image = this.bushes.get(cell) ?? this.player;
    if (this.calm || (image !== this.player && this.tweens.isTweening(image))) return;
    this.tweens.add({ targets: image, angle: { from: -9, to: 9 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => image.setAngle(0) });
  }

  private place(cell: number) {
    const { left, top, cell: size } = this.grid;
    const { x, y } = spot(cell);
    return { x: left + x * size, y: top + y * size };
  }

  protected build() {
    const { width, height } = this.scale;
    const size = Math.min((width * 0.98) / (SIZE + 0.5), (height * 0.94) / (HEIGHT + 0.2));
    this.grid = { left: (width - size * (SIZE + 0.5)) / 2, top: (height - size * HEIGHT) / 2 + size * 0.1, cell: size };
    this.bushes.clear();
    this.add.graphics().fillStyle(0x4d9f45, 1).fillRect(0, 0, width, height);
    const tile = this.unitTexture("cim", size, 1, 1, 0.5, 0.5, (ctx) => {
      circle(ctx, 0, 0.03, 0.46, "#3d8638");
      circle(ctx, 0, 0, 0.45, "#a8e07f");
      circle(ctx, 0, -0.04, 0.37, "#bcec95");
    });
    const { walls, cat: at } = this.session.state;
    walls.forEach((wall, cell) => {
      const { x, y } = this.place(cell);
      this.add.image(x, y, tile);
      if (wall) this.addBush(cell);
    });
    this.ring = this.add.circle(0, 0, size * 0.42).setStrokeStyle(size * 0.1, 0xffffff).setDepth(40).setVisible(false);
    const { x, y } = this.place(at);
    this.shadow = this.add.ellipse(x, y + size * 0.28, size * 0.72, size * 0.24, 0x23285c, 0.25).setDepth(5);
    this.player = this.add.image(x, y, this.catKey("happy")).setOrigin(...BUDDY_ORIGIN).setDepth(30);
    const { outcome, gone } = this.session.status;
    if (outcome === "escaped") {
      this.player.setVisible(false);
      this.shadow.setVisible(false);
      // Kaçarken ekran döndürülürse kutu yine açılır.
      if (!gone) this.time.delayedCall(0, () => this.session.leave());
    } else if (outcome === "caught") this.player.setTexture(this.catKey("wow"));
    else this.breathe();
  }

  private catKey(mood: Mood) {
    return this.unitTexture(`kedi-${mood}`, this.grid.cell * 0.36, 3, 3.3, 1.5, 2.1, (ctx) => drawShapes(ctx, buddyShapes(cat, mood)));
  }

  private breathe() {
    if (!this.calm) this.tweens.add({ targets: this.player, scaleY: 0.93, duration: 420, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  private addBush(cell: number) {
    const { x, y } = this.place(cell);
    const kind = cell % 3;
    const key = this.unitTexture(`cali-${kind}`, this.grid.cell, 1.2, 1.2, 0.6, 0.6, (ctx) => {
      oval(ctx, 0, 0.32, 0.42, 0.14, "rgb(35 40 92 / 0.25)");
      circle(ctx, 0, 0.04, 0.42, "#1f6b35");
      for (const [dx, dy] of [[-0.18, 0.02], [0.18, 0.02], [0, -0.16]]) circle(ctx, dx, dy, 0.25, "#2f8f47");
      for (const [dx, dy] of [[-0.2, -0.04], [0.14, -0.2], [0.18, 0.1], [-0.04, 0.12]]) circle(ctx, dx, dy, 0.065, ["#ff86b8", "#ffd33d", "#ffffff"][kind]);
    });
    const bush = this.add.image(x, y, key).setDepth(10);
    this.bushes.set(cell, bush);
    return bush;
  }

  private hop(x: number, y: number, onComplete: () => void) {
    const { player, shadow, grid } = this;
    // Hızlı oynayan, kedi havadayken de diker; kedi olduğu yerden yeni hücreye zıplar.
    this.tweens.killTweensOf([player, shadow]);
    player.setScale(1).setAngle(0);
    this.tweens.add({ targets: player, x, duration: HOP_MS });
    this.tweens.add({ targets: shadow, x, y: y + grid.cell * 0.28, duration: HOP_MS });
    const peak = Math.min(player.y, y) - grid.cell * 0.45;
    this.tweens.add({
      targets: player, y: peak, duration: HOP_MS / 2, ease: "Quad.easeOut",
      onComplete: () => this.tweens.add({ targets: player, y, duration: HOP_MS / 2, ease: "Quad.easeIn", onComplete }),
    });
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") return this.rebuild();
    if (event.type === "gone") return;
    playSound("pick");
    vibrate(10);
    const bush = this.addBush(event.cell);
    const { outcome } = this.session.status;
    const { state } = this.session;
    if (this.calm) {
      playSound(outcome === "caught" ? "win" : "drop");
      return this.rebuild();
    }
    bush.setScale(0.2);
    this.tweens.add({ targets: bush, scale: 1, duration: 220, ease: "Back.easeOut" });
    this.burst(bush.x, bush.y, ["#58b54c", "#a8e07f"], 7, this.grid.cell * 0.08);
    const to = this.place(state.cat);
    if (outcome === "caught") {
      this.tweens.killTweensOf([this.player, this.shadow]);
      this.shadow.setPosition(to.x, to.y + this.grid.cell * 0.28);
      this.player.setPosition(to.x, to.y).setAngle(0).setScale(1).setTexture(this.catKey("wow"));
      playSound("win");
      this.floatText(this.player.x, this.player.y - this.grid.cell, "Miyav!", this.grid.cell * 0.8, "#ffe14d");
      return this.confetti(paletteColors, 200);
    }
    playSound("boing");
    this.hop(to.x, to.y, () => {
      if (outcome === "playing") return this.breathe();
      // Kedi kenardan dışarı, geldiği yönün tersine zıplar.
      const inside = neighbors[state.cat].map((cell) => this.place(cell));
      const [cx, cy] = [inside.reduce((sum, p) => sum + p.x, 0) / inside.length, inside.reduce((sum, p) => sum + p.y, 0) / inside.length];
      const angle = Math.atan2(to.y - cy, to.x - cx);
      const reach = this.scale.width + this.scale.height;
      this.tweens.add({ targets: [this.player, this.shadow], x: to.x + Math.cos(angle) * reach, y: to.y + Math.sin(angle) * reach, duration: 900, ease: "Quad.easeIn" });
      this.time.delayedCall(650, () => this.session.leave());
    });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new CatScene(session));
