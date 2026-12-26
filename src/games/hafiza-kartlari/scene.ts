import type * as Phaser from "phaser";
import { buddies, buddyShapes } from "@/lib/buddies";
import { playSound, vibrate } from "@/lib/sound";
import { box, star } from "../draw";
import { BoardScene, drawShapes, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { columnsFor } from "./rules";
import type { Session, SessionEvent } from "./session";

const RATIO = 0.8;
const TURN_MS = 120;
const LOOK_MS = 1000;
const FOUND = "#2fa84f";

type CardView = { root: Phaser.GameObjects.Container; back: Phaser.GameObjects.Image; face: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Graphics };

class MemoryScene extends BoardScene {
  private session: Session;
  private views: CardView[] = [];
  private size = { width: 0, height: 0 };
  private closing: Phaser.Time.TimerEvent | null = null;

  constructor(session: Session) {
    super("hafiza-kartlari");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      const index = this.views.findIndex(
        ({ root }) => Math.abs(root.x - x) < this.size.width * 0.54 && Math.abs(root.y - y) < this.size.height * 0.54,
      );
      if (index !== -1) this.session.flip(index);
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const { cards, open, owner } = this.session;
    const columns = columnsFor(cards.length, width, height, RATIO);
    const rows = cards.length / columns;
    const cell = Math.min((width * 0.97) / columns, ((height * 0.97) / rows) * RATIO, height * 0.4);
    const w = cell * 0.92;
    const h = cell / RATIO - cell * 0.08;
    this.size = { width: w, height: h };
    const back = this.texture(`kart-arka-${Math.round(w)}`, w, h, (ctx) => {
      box(ctx, 0, 0, w, h, w * 0.14, "#12418f");
      box(ctx, 0, 0, w, h - w * 0.05, w * 0.14, "#2f7de1");
      box(ctx, w * 0.09, w * 0.09, w * 0.82, h - w * 0.23, w * 0.09, "#4b97f2");
      star(ctx, w / 2, h / 2 - w * 0.02, w * 0.26, "#ffd33d");
    });
    this.views = cards.map((card, index) => {
      const x = width / 2 + ((index % columns) - (columns - 1) / 2) * cell;
      const y = height / 2 + (Math.floor(index / columns) - (rows - 1) / 2) * (cell / RATIO);
      const paper = this.add.graphics();
      paper.fillStyle(0xc9d4e8, 1).fillRoundedRect(-w / 2, -h / 2, w, h, w * 0.14);
      paper.fillStyle(0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h - w * 0.05, w * 0.14);
      paper.lineStyle(w * 0.025, 0xc9d4e8, 1).strokeRoundedRect(-w / 2, -h / 2, w, h - w * 0.05, w * 0.14);
      const frame = this.add.graphics();
      const content = card.text
        ? this.label(0, -w * 0.02, card.text, w * (card.text.length > 3 ? 0.4 : card.text.length > 2 ? 0.46 : 0.62), { color: "#23285c" })
        : this.add.image(0, h * 0.02, this.picture(card.pair, Math.min(w, h * 0.9)));
      const face = this.add.container(0, 0, [paper, frame, content]);
      const cover = this.add.image(0, 0, back);
      const view = { root: this.add.container(x, y, [cover, face]), back: cover, face, frame };
      const isOpen = open.includes(index) || owner.has(index);
      face.setVisible(isOpen);
      cover.setVisible(!isOpen);
      return view;
    });
    for (const index of owner.keys()) this.mark(index);
    this.closing = null;
    if (open.length === 2) this.closeLater();
  }

  private picture(index: number, size: number) {
    const buddy = buddies[index];
    const unit = size / 3.5;
    return this.unitTexture(`kart-${buddy.id}`, unit, 3, 3.3, 1.5, 2.1, (ctx) => drawShapes(ctx, buddyShapes(buddy, "happy")));
  }

  /** Bulunan kartın çerçevesi: tek kişide yeşil, iki kişide bulan oyuncunun rengi. */
  private mark(index: number) {
    const { width: w, height: h } = this.size;
    const { mode } = this.session.status;
    const color = mode === "friend" ? paletteColors[this.session.owner.get(index)!] : FOUND;
    this.views[index].frame.clear().lineStyle(w * 0.07, toNumber(color), 1).strokeRoundedRect(-w * 0.465, -h * 0.47, w * 0.93, h * 0.94 - w * 0.05, w * 0.12);
  }

  private turn(index: number, isOpen: boolean) {
    const { root, back, face } = this.views[index];
    const show = () => {
      face.setVisible(isOpen);
      back.setVisible(!isOpen);
    };
    this.tweens.killTweensOf(root);
    root.setScale(1);
    if (this.calm) return show();
    this.tweens.add({
      targets: root, scaleX: 0, duration: TURN_MS, ease: "Sine.easeIn",
      onComplete: () => {
        show();
        this.tweens.add({ targets: root, scaleX: 1, duration: TURN_MS, ease: "Sine.easeOut" });
      },
    });
  }

  private closeLater() {
    this.closing = this.time.delayedCall(LOOK_MS, () => this.session.close());
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "reset") return this.rebuild();
    if (event.type === "open") {
      playSound("pick");
      return this.turn(event.index, true);
    }
    if (event.type === "close") {
      this.closing?.remove();
      this.closing = null;
      for (const index of event.cards) this.turn(index, false);
      return;
    }
    if (event.type === "miss") {
      playSound("wrong", 260);
      return this.closeLater();
    }
    const { over } = this.session.status;
    this.time.delayedCall(this.calm ? 0 : TURN_MS * 2 + 40, () => {
      playSound(over ? "win" : "complete");
      vibrate(18);
      for (const index of event.cards) {
        const { root } = this.views[index];
        this.mark(index);
        this.burst(root.x, root.y, paletteColors, 8, this.size.width * 0.06);
        if (!this.calm) this.tweens.add({ targets: root, scale: 1.12, duration: 130, yoyo: true });
      }
      if (over) this.confetti(paletteColors);
    });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new MemoryScene(session));
