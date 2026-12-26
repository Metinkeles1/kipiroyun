import type * as Phaser from "phaser";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { box } from "../draw";
import { BoardScene, startGame } from "../kit";
import { paletteColors } from "../palette";
import { HEARTS } from "./rules";
import type { Session, SessionEvent } from "./session";

const INK = "#23285c";
const RIGHT = "#2fa84f";
const WRONG = "#d8343c";
const RIGHT_MS = 1200;
const WRONG_MS = 2600;

const images = new Map<string, HTMLImageElement>();
const isReady = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

class FlagScene extends BoardScene {
  private session: Session;
  private keys: { x: number; y: number; w: number; h: number }[] = [];
  private showHearts!: (count: number) => void;
  private scoreText!: Phaser.GameObjects.Text;
  private answeredAt = 0;

  constructor(session: Session) {
    super("bayrak-bilmece");
    this.session = session;
  }

  protected start() {
    this.onCleanUp(this.session.subscribe(this.handleSession));
    this.listen("click", ({ x, y }) => {
      // Cevabı okuyan oyuncu beklemeden geçebilir.
      if (this.session.status.phase === "shown" && performance.now() - this.answeredAt > 500) return this.session.next();
      this.session.answer(this.keys.findIndex((key) => Math.abs(key.x - x) < key.w / 2 && Math.abs(key.y - y) < key.h / 2));
    });
    this.listenKeys(({ key }) => /^[1-4]$/.test(key) && this.session.answer(Number(key) - 1));
  }

  protected build() {
    const { width, height } = this.scale;
    const { session } = this;
    const { question: { kind, options, correct }, picked } = session;
    const answer = options[correct];
    const unit = Math.min(width, height * 0.75);
    for (const { options: next, kind: nextKind, correct: nextCorrect } of [session.question, session.following]) {
      for (const { code } of nextKind === "flag" ? next : [next[nextCorrect]]) this.loadFlag(code);
    }

    this.showHearts = this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS);
    this.showHearts(session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, formatScore(session.score), unit * 0.1).setOrigin(1, 0.5);

    const top = unit * 0.13;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.5, y: top, w: width * 0.48, h: height - top - unit * 0.04 }
      : { x: width * 0.03, y: height * 0.53, w: width * 0.94, h: height * 0.45 };
    const stage = isWide ? { x: width * 0.25, y: (height + top) / 2, w: width * 0.42, h: height - top } : { x: width / 2, y: (top + height * 0.53) / 2, w: width * 0.86, h: height * 0.53 - top };

    const isShown = picked !== null;
    if (kind === "name") {
      const flagWidth = Math.min(stage.w, (stage.h * 0.78 * 4) / 3);
      this.addFlag(stage.x, stage.y - stage.h * 0.06, answer.code, flagWidth);
      const text = isShown ? `Başkenti ${answer.capital}` : "Bu hangi ülke?";
      this.fit(this.label(stage.x, stage.y + flagWidth * 0.375 - stage.h * 0.06 + unit * 0.055, text, unit * 0.07), stage.w);
    } else {
      this.label(stage.x, stage.y - unit * 0.12, "Hangisinin bayrağı?", unit * 0.07, { color: this.theme.inkSoft });
      this.fit(this.label(stage.x, stage.y, answer.name, unit * 0.15), stage.w);
      if (isShown) this.fit(this.label(stage.x, stage.y + unit * 0.13, `Başkenti ${answer.capital}`, unit * 0.07), stage.w);
    }

    const [cw, ch] = [area.w / 2, area.h / 2];
    this.keys = options.map((_, i) => ({ x: area.x + cw * ((i % 2) + 0.5), y: area.y + ch * (Math.floor(i / 2) + 0.5), w: cw * 0.95, h: ch * 0.92 }));
    options.forEach((country, i) => {
      const { x, y, w, h } = this.keys[i];
      const color = !isShown ? this.theme.paperUnder : i === correct ? RIGHT : i === picked ? WRONG : this.theme.paperUnder;
      const isColored = color === RIGHT || color === WRONG;
      const back = this.texture(`cevap-${color}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => {
        box(ctx, 0, 0, w, h, unit * 0.045, "rgb(35 40 92 / 0.3)");
        box(ctx, 0, 0, w, h - unit * 0.014, unit * 0.045, color);
      });
      this.add.image(x, y, back).setAlpha(isShown && !isColored ? 0.55 : 1);
      if (kind === "flag") this.addFlag(x, y - unit * 0.007, country.code, Math.min(w * 0.82, ((h * 0.8) * 4) / 3)).setAlpha(isShown && !isColored ? 0.55 : 1);
      else this.addName(x, y - unit * 0.007, country.name, w * 0.88, unit * 0.082, isColored ? "#ffffff" : this.theme.ink);
    });
    if (isShown && session.status.phase === "shown") {
      this.time.delayedCall(picked === correct ? RIGHT_MS : WRONG_MS, () => session.next());
    }
  }

  private fit(text: Phaser.GameObjects.Text, width: number) {
    return text.width > width ? text.setScale(width / text.width) : text;
  }

  /** Uzun ülke adı iki satıra bölünür. */
  private addName(x: number, y: number, name: string, width: number, size: number, color: string) {
    const text = this.label(x, y, name, size, { color }).setAlign("center");
    if (text.width > width) text.setText(name.replace(" ", "\n"));
    return this.fit(text, width);
  }

  private loadFlag(code: string) {
    if (images.has(code)) return;
    const image = new Image();
    images.set(code, image);
    image.onload = () => {
      const { kind, options, correct } = this.session.question;
      const isVisible = kind === "flag" ? options.some((country) => country.code === code) : options[correct].code === code;
      if (isVisible && this.scene?.isActive()) this.rebuild();
    };
    // Bağlantı koparsa sonraki soruda yeniden denenir.
    image.onerror = () => images.delete(code);
    image.src = `/bayraklar/${code}.svg`;
  }

  private addFlag(x: number, y: number, code: string, width: number) {
    const image = images.get(code);
    const height = width * 0.75;
    const ready = image !== undefined && isReady(image);
    const key = this.texture(`bayrak-${code}-${Math.round(width)}-${ready}`, width, height, (ctx) => {
      const edge = width * 0.02;
      box(ctx, 0, 0, width, height, width * 0.05, "#8d99ab");
      ctx.beginPath();
      ctx.roundRect(edge, edge, width - edge * 2, height - edge * 2, width * 0.035);
      ctx.clip();
      if (ready) ctx.drawImage(image, edge, edge, width - edge * 2, height - edge * 2);
    });
    return this.add.image(x, y, key);
  }

  private handleSession = (event: SessionEvent) => {
    this.rebuild();
    if (event.type !== "answer") return;
    this.answeredAt = performance.now();
    const { x, y } = this.keys[event.picked];
    const unit = Math.min(this.scale.width, this.scale.height * 0.75);
    if (event.points === 0) {
      playSound("wrong");
      vibrate(40);
      return;
    }
    playSound("complete");
    const { streak } = this.session.status;
    this.floatText(x, y - unit * 0.05, event.heart ? "Bir can!" : streak >= 3 && streak % 3 === 0 ? `${streak} doğru!` : `+${event.points}`, unit * 0.1, "#ffe14d");
    this.burst(x, y, paletteColors, 16, unit * 0.02);
    if (!this.calm) this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 120, yoyo: true });
  };
}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new FlagScene(session));
