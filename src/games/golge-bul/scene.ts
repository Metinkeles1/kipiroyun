import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { box, circle } from "../draw";
import { drawHero, drawShadow } from "../heroArt";
import { heroes } from "../heroes";
import { BoardScene, startGame, toNumber } from "../kit";
import { paletteColors } from "../palette";
import { HEARTS } from "./rules";
import type { Session, SessionEvent } from "./session";

const RIGHT = "#2fa84f";
const WRONG = "#d8343c";
const RIGHT_MS = 1100;
const WRONG_MS = 2400;
const SHADOW = "#3a3f7a";
/** Büyüteçte görünen alanın yarıçapı, kahraman biriminde */
const LENS = 15;
const TITLES = { shadow: "Bu gölge kimin?", hero: "Gölgesi hangisi?", piece: "Bu parça kimin?" };

class ShadowScene extends BoardScene {
  private session: Session;
  private keys: { x: number; y: number; w: number; h: number }[] = [];
  private showHearts!: (count: number) => void;
  private scoreText!: Phaser.GameObjects.Text;
  private bar!: Phaser.GameObjects.Graphics;
  private barAt = { x: 0, y: 0, w: 0, h: 0 };
  private answeredAt = 0;

  constructor(session: Session) {
    super("golge-bul");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      if (this.session.status.phase === "shown" && performance.now() - this.answeredAt > 500) return this.session.next();
      this.session.answer(this.keys.findIndex((key) => Math.abs(key.x - x) < key.w / 2 && Math.abs(key.y - y) < key.h / 2));
    });
    this.listenKeys(({ key }) => /^[1-4]$/.test(key) && this.session.answer(Number(key) - 1));
  }

  protected build() {
    const { width, height } = this.scale;
    const { session } = this;
    const { question: { kind, options, correct, turn, spot }, picked } = session;
    const unit = Math.min(width, height * 0.75);
    const isShown = picked !== null;
    this.showHearts = this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS);
    this.showHearts(session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, formatScore(session.score), unit * 0.1).setOrigin(1, 0.5);

    const top = unit * 0.13;
    const isWide = width > height * 1.15;
    const area = isWide ? { x: width * 0.5, y: top, w: width * 0.48, h: height - top - unit * 0.03 } : { x: width * 0.03, y: height * 0.5, w: width * 0.94, h: height * 0.49 };
    const stage = isWide ? { x: width * 0.25, y: top, w: width * 0.46, h: height - top } : { x: width / 2, y: top, w: width * 0.9, h: height * 0.5 - top };

    const title = isShown ? heroes[options[correct]].name : TITLES[kind];
    this.label(stage.x, stage.y + unit * 0.045, title, unit * 0.085);
    this.bar = this.add.graphics();
    this.barAt = { x: stage.x - unit * 0.3, y: stage.y + unit * 0.1, w: unit * 0.6, h: unit * 0.025 };

    const size = Math.min(stage.w, stage.h - unit * 0.15);
    const [cx, cy] = [stage.x, stage.y + unit * 0.14 + size / 2];
    const hero = options[correct];
    // Koyu temada da gölge açık zeminde görünür.
    this.add.graphics().fillStyle(0xeaf2ff, 1).fillRoundedRect(cx - size / 2, cy - size / 2, size, size, unit * 0.06);
    if (!isShown && kind === "piece") this.addLens(cx, cy, size * 0.92, hero, spot);
    else {
      const image = this.add.image(cx, cy, this.heroKey(hero, size * 0.94, isShown || kind === "hero"));
      if (!isShown) image.setAngle(kind === "shadow" ? turn : 0);
      if (!this.calm && picked === correct) this.tweens.add({ targets: image, scale: { from: 0.8, to: 1 }, duration: 380, ease: "Back.easeOut" });
    }

    const [cw, ch] = [area.w / 2, area.h / 2];
    this.keys = options.map((_, i) => ({ x: area.x + cw * ((i % 2) + 0.5), y: area.y + ch * (Math.floor(i / 2) + 0.5), w: cw * 0.95, h: ch * 0.94 }));
    options.forEach((option, i) => {
      const { x, y, w, h } = this.keys[i];
      const color = !isShown ? "#eaf2ff" : i === correct ? RIGHT : i === picked ? WRONG : "#eaf2ff";
      const alpha = isShown && color === "#eaf2ff" ? 0.5 : 1;
      const back = this.texture(`secenek-${color}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => {
        box(ctx, 0, 0, w, h, unit * 0.045, "rgb(35 40 92 / 0.3)");
        box(ctx, 0, 0, w, h - unit * 0.014, unit * 0.045, color);
      });
      this.add.image(x, y, back).setAlpha(alpha);
      const asShadow = kind === "hero" && !isShown;
      const image = this.add.image(x, y - unit * 0.007, this.heroKey(option, Math.min(w, h) * 0.92, !asShadow)).setAlpha(alpha);
      if (asShadow) image.setAngle(turn);
    });
    this.drawBar();
    if (isShown && session.status.phase === "shown") this.time.delayedCall(picked === correct ? RIGHT_MS : WRONG_MS, () => session.next());
  }

  private heroKey(index: number, size: number, inColor: boolean) {
    const hero = heroes[index];
    return this.texture(`kahraman-${hero.id}-${inColor}-${Math.round(size)}`, size, size, (ctx) => {
      ctx.scale(size / 100, size / 100);
      if (inColor) drawHero(ctx, hero);
      else drawShadow(ctx, hero, SHADOW);
    });
  }

  /** Kahramanın küçük bir parçasını gösteren büyüteç */
  private addLens(x: number, y: number, size: number, index: number, [sx, sy]: readonly [number, number]) {
    const hero = heroes[index];
    const key = this.texture(`buyutec-${hero.id}-${sx}-${sy}-${Math.round(size)}`, size, size, (ctx) => {
      ctx.scale(size / 100, size / 100);
      ctx.strokeStyle = "#9a5f34";
      ctx.lineCap = "round";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(78, 78);
      ctx.lineTo(93, 93);
      ctx.stroke();
      circle(ctx, 46, 46, 45, "#23285c");
      circle(ctx, 46, 46, 42, "#ffc21a");
      circle(ctx, 46, 46, 38, "#eaf2ff");
      ctx.beginPath();
      ctx.arc(46, 46, 38, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(46, 46);
      ctx.scale(38 / LENS, 38 / LENS);
      ctx.translate(-sx, -sy);
      drawHero(ctx, hero);
    });
    this.add.image(x, y, key);
  }

  update(_time: number, delta: number) {
    this.session.update(Math.min(delta, 100) / 1000);
    this.drawBar();
  }

  private drawBar() {
    const { bar, barAt: { x, y, w, h }, session } = this;
    const { question, left, status } = session;
    bar.clear();
    if (question.seconds === 0 || status.phase !== "asking") return;
    const part = left / question.seconds;
    bar.fillStyle(toNumber(this.theme.paperUnder), 1).fillRoundedRect(x, y, w, h, h / 2);
    bar.fillStyle(part < 0.3 ? 0xff4d5e : part < 0.6 ? 0xffb52e : 0x5cd46b, 1).fillRoundedRect(x, y, Math.max(h, w * part), h, h / 2);
  }

  private handleSession = (event: SessionEvent) => {
    this.rebuild();
    if (event.type !== "answer") return;
    this.answeredAt = performance.now();
    const unit = Math.min(this.scale.width, this.scale.height * 0.75);
    if (event.points === 0) {
      playSound("wrong");
      vibrate(40);
      if (event.picked === -1) this.floatText(this.scale.width / 2, this.scale.height * 0.4, "Süre bitti!", unit * 0.11);
      return;
    }
    const { x, y } = this.keys[event.picked];
    playSound("complete");
    const { streak } = this.session.status;
    this.floatText(x, y - unit * 0.05, event.heart ? "Bir can!" : streak >= 3 && streak % 3 === 0 ? `${streak} doğru!` : `+${event.points}`, unit * 0.1, "#ffe14d");
    this.burst(x, y, paletteColors, 16, unit * 0.02);
    if (!this.calm) this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 120, yoyo: true });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ShadowScene(session));
