import type * as Phaser from "phaser";
import { playSound, vibrate } from "@/lib/sound";
import { BoardScene, startGame } from "../kit";
import { paletteColors } from "../palette";
import { drawBackdrop, drawCard, drawLook } from "./art";
import type { Session, SessionEvent } from "./session";

/** Değişen yerin yaklaşık ortası, 100x100 birimde; slots sırasıyla */
const SPOTS = [[50, 40], [50, 42], [50, 15], [50, 70], [82, 26], [50, 76]] as const;

class MakerScene extends BoardScene {
  private session: Session;
  private hero!: Phaser.GameObjects.Image;
  private card: Phaser.GameObjects.Image | null = null;
  private size = 1;
  private clock = 0;

  constructor(session: Session) {
    super("kahramanini-yap");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      if (this.card?.getBounds().contains(x, y)) this.session.peek();
    });
  }

  protected build() {
    const { width, height } = this.scale;
    const { scene, status: { mode } } = this.session;
    this.size = Math.floor(Math.min(width, height) * 0.96);
    const unit = this.size / 100;
    this.add.image(0, 0, this.texture(`zemin-${scene}-${width}-${height}`, width, height, (ctx) => {
      ctx.scale(unit, unit);
      drawBackdrop(ctx, width / unit, height / unit, scene);
    })).setOrigin(0);
    // Ayakları yerde kalsın diye alttan ölçeklenir.
    this.hero = this.add.image(width / 2, height / 2 + this.size * 0.46, this.heroKey()).setOrigin(0.5, 0.96);
    this.card = mode === "copy" ? this.add.image(width * 0.015, width * 0.015, this.cardKey()).setOrigin(0).setDepth(20) : null;
  }

  private heroKey() {
    const { size, session } = this;
    // Eski görünüş silinir; her deneme bellekte yeni resim bırakmasın.
    const key = `kahraman-${session.look.join("")}-${size}`;
    for (const old of this.textures.getTextureKeys()) if (old.startsWith("kahraman-") && old !== key && old !== this.hero?.texture?.key) this.textures.remove(old);
    return this.texture(key, size, size, (ctx) => {
      ctx.scale(size / 100, size / 100);
      drawLook(ctx, session.look);
    });
  }

  private cardKey() {
    const { width, height } = this.scale;
    const { session } = this;
    const size = Math.round(Math.max(Math.min(width, height) * 0.32, Math.min((width - this.size * 0.75) / 2, height * 0.5)));
    const { shown } = session.status;
    return this.texture(`ornek-${shown}-${size}`, size, size * 1.03, (ctx) => {
      ctx.scale(size / 112, size / 112);
      drawCard(ctx, shown ? session.model : null, session.scene);
    });
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(delta, 100) / 1000;
    this.session.update(seconds);
    this.clock += seconds;
    if (!this.calm && !this.tweens.isTweening(this.hero)) this.hero.setScale(1 - Math.sin(this.clock * 3) * 0.006, 1 + Math.sin(this.clock * 3) * 0.012);
  }

  private handleSession = (event: SessionEvent) => {
    const { size, hero, card } = this;
    if (event.type === "slot") return playSound("pick");
    if (event.type === "reset") {
      playSound("boing");
      return this.rebuild();
    }
    if (event.type === "card") {
      playSound("pick");
      card?.setTexture(this.cardKey());
      return;
    }
    const at = (x: number, y: number): [number, number] => [hero.x + ((x - 50) / 100) * size, hero.y + ((y - 96) / 100) * size];
    if (event.type === "change") {
      hero.setTexture(this.heroKey());
      playSound("boing");
      vibrate(10);
      const [spotX, spotY] = SPOTS[event.slot];
      this.burst(...at(spotX, spotY), paletteColors, 12, size * 0.014);
      this.tweens.killTweensOf(hero);
      if (!this.calm) this.tweens.add({ targets: hero, scaleX: { from: 1.1, to: 1 }, scaleY: { from: 0.9, to: 1 }, duration: 380, ease: "Back.easeOut" });
      return;
    }
    playSound("win");
    card?.setTexture(this.cardKey());
    this.confetti(paletteColors);
    this.floatText(...at(50, 50), "Aynısı!", size * 0.14, "#ffde6b");
    if (!this.calm) this.tweens.add({ targets: hero, y: hero.y - size * 0.08, duration: 180, yoyo: true, repeat: 3, ease: "Quad.easeOut" });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new MakerScene(session));
