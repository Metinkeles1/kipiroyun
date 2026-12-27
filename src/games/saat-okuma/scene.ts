import type * as Phaser from "phaser";
import type { Shape } from "@/lib/buddies";
import { formatScore } from "@/lib/score";
import { playSound, vibrate } from "@/lib/sound";
import { box } from "../draw";
import { BoardScene, drawShapes, startGame } from "../kit";
import { paletteColors } from "../palette";
import { HEARTS, type QuizEvent } from "../quiz";
import { FACE, HOUR_HAND, MINUTE_HAND, NUMBERS, NUMBER_SIZE, PIN, hourAngle, minuteAngle } from "./dial";
import type { Session } from "./session";
import { DAY, digital, spoken } from "./time";

const RIGHT = "#2fa84f";
const WRONG = "#d8343c";
const RIGHT_MS = 1300;
const WRONG_MS = 2800;

class ClockScene extends BoardScene {
  private session: Session;
  private keys: { x: number; y: number; w: number; h: number }[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private answeredAt = 0;
  /** Büyük saatin kolları; yeni soruda önceki saatten döner. */
  private hands: { hour: Phaser.GameObjects.Image; minute: Phaser.GameObjects.Image } | null = null;
  private shownTime = 0;

  constructor(session: Session) {
    super("saat-okuma");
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
    const time = options[correct];
    const unit = Math.min(width, height * 0.75);

    this.addHearts(unit * 0.07, unit * 0.06, unit * 0.078, HEARTS)(session.hearts);
    this.scoreText = this.label(width - unit * 0.03, unit * 0.06, formatScore(session.score), unit * 0.1).setOrigin(1, 0.5);

    const top = unit * 0.13;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.5, y: top, w: width * 0.48, h: height - top - unit * 0.04 }
      : { x: width * 0.03, y: height * 0.56, w: width * 0.94, h: height * 0.42 };
    const stage = isWide ? { x: width * 0.25, y: (height + top) / 2, w: width * 0.44, h: height - top } : { x: width / 2, y: (top + height * 0.56) / 2, w: width * 0.9, h: height * 0.56 - top };

    const isShown = picked !== null;
    this.hands = null;
    if (kind === "read") {
      const size = Math.min(stage.w, stage.h * 0.8);
      const y = stage.y - stage.h * 0.08;
      this.hands = this.addClock(stage.x, y, size, time);
      this.fit(this.label(stage.x, y + size / 2 + unit * 0.06, isShown ? spoken(time) : "Saat kaç?", unit * 0.085, { color: isShown ? "#ffe14d" : this.theme.ink }), stage.w);
      this.shownTime = time;
    } else {
      this.label(stage.x, stage.y - unit * 0.14, "Hangisi?", unit * 0.08, { color: this.theme.inkSoft });
      this.fit(this.label(stage.x, stage.y, spoken(time), unit * 0.14), stage.w);
      if (isShown) this.label(stage.x, stage.y + unit * 0.15, digital(time), unit * 0.12, { color: "#ffe14d" });
    }

    const [cw, ch] = [area.w / 2, area.h / 2];
    this.keys = options.map((_, i) => ({ x: area.x + cw * ((i % 2) + 0.5), y: area.y + ch * (Math.floor(i / 2) + 0.5), w: cw * 0.95, h: ch * 0.92 }));
    options.forEach((option, i) => {
      const { x, y, w, h } = this.keys[i];
      const color = !isShown ? this.theme.paperUnder : i === correct ? RIGHT : i === picked ? WRONG : this.theme.paperUnder;
      const isColored = color === RIGHT || color === WRONG;
      const back = this.texture(`cevap-${color}-${Math.round(w)}-${Math.round(h)}`, w, h, (ctx) => {
        box(ctx, 0, 0, w, h, unit * 0.045, "rgb(35 40 92 / 0.3)");
        box(ctx, 0, 0, w, h - unit * 0.014, unit * 0.045, color);
      });
      const alpha = isShown && !isColored ? 0.55 : 1;
      this.add.image(x, y, back).setAlpha(alpha);
      if (kind === "find") this.addClock(x, y - unit * 0.007, Math.min(w * 0.86, h * 0.86), option, alpha);
      else this.label(x, y - unit * 0.007, digital(option), unit * 0.125, { color: isColored ? "#ffffff" : this.theme.ink });
    });
    if (isShown && session.status.phase === "shown") {
      this.time.delayedCall(picked === correct ? RIGHT_MS : WRONG_MS, () => session.next());
    }
  }

  private addClock(x: number, y: number, size: number, time: number, alpha = 1) {
    const px = Math.round(size);
    const part = (name: string, draw: (ctx: CanvasRenderingContext2D) => void) =>
      this.add
        .image(
          x,
          y,
          this.texture(`saat-${name}-${px}`, px, px, (ctx) => {
            ctx.scale(px / 100, px / 100);
            ctx.translate(50, 50);
            draw(ctx);
          }),
        )
        .setAlpha(alpha);
    const shapes = (...list: Shape[]) => (ctx: CanvasRenderingContext2D) => drawShapes(ctx, list);
    part("yuz", (ctx) => {
      drawShapes(ctx, FACE);
      ctx.fillStyle = "#23285c";
      ctx.font = `800 ${NUMBER_SIZE}px ${this.fonts.sans}`;
      ctx.textAlign = "center";
      for (const number of NUMBERS) ctx.fillText(number.text, number.x, number.y + NUMBER_SIZE * 0.36);
    });
    // Kollar üst üste gelince kısa kol üstte kalır, ikisi de görünür.
    const minute = part("dakika-kolu", shapes(MINUTE_HAND)).setAngle(minuteAngle(time));
    const hour = part("saat-kolu", shapes(HOUR_HAND)).setAngle(hourAngle(time));
    part("pim", shapes(PIN));
    return { hour, minute };
  }

  /** Kollar önceki saatten yeni saate kısa yoldan ilerler; dakika kolu saat koluyla birlikte döner. */
  private spin(from: number) {
    const { hands, shownTime } = this;
    if (!hands || this.calm || from === shownTime) return;
    const way = ((shownTime - from + DAY * 1.5) % DAY) - DAY / 2;
    this.tweens.addCounter({
      from: shownTime - way,
      to: shownTime,
      duration: 600,
      ease: "Cubic.easeOut",
      onUpdate: (tween) => {
        const now = tween.getValue() ?? shownTime;
        hands.hour.setAngle(hourAngle(now));
        hands.minute.setAngle(now * 6);
      },
    });
  }

  private fit(text: Phaser.GameObjects.Text, width: number) {
    return text.width > width ? text.setScale(width / text.width) : text;
  }

  private handleSession = (event: QuizEvent) => {
    const before = this.shownTime;
    this.rebuild();
    if (event.type === "question") this.spin(before);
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

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ClockScene(session));
