import type * as Phaser from "phaser";
import type { Shape } from "@/lib/buddies";
import { drawShapes, startGame } from "../kit";
import { QuizScene } from "../QuizScene";
import { FACE, HOUR_HAND, MINUTE_HAND, NUMBERS, NUMBER_SIZE, PIN, hourAngle, minuteAngle } from "./dial";
import type { Question } from "./rules";
import type { Session } from "./session";
import { DAY, digital, spoken } from "./time";

class ClockScene extends QuizScene<Question, number> {
  /** Büyük saatin kolları; yeni soruda önceki saatten döner. */
  private hands: { hour: Phaser.GameObjects.Image; minute: Phaser.GameObjects.Image } | null = null;
  private shownTime = 0;
  private lastTime = 0;

  constructor(session: Session) {
    super("saat-okuma", session, { right: 1300, wrong: 2800 });
  }

  protected build() {
    const { width, height } = this.scale;
    const { unit, session: { question: { kind, options, correct }, picked } } = this;
    const time = options[correct];
    this.lastTime = this.shownTime;
    this.hands = null;
    this.addTop();

    const top = unit * 0.14;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.5, y: top, w: width * 0.48, h: height - top - unit * 0.04 }
      : { x: width * 0.03, y: height * 0.56, w: width * 0.94, h: height * 0.42 };
    const stage = isWide ? { x: width * 0.25, y: (height + top) / 2, w: width * 0.44, h: height - top } : { x: width / 2, y: (top + height * 0.56) / 2, w: width * 0.9, h: height * 0.56 - top };

    const isShown = picked !== null;
    this.hands = null;
    this.addStage(() => {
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
    });
    this.addKeys(area, 2, (i, { x, y, w, h }, alpha) => {
      if (kind === "find") this.addClock(x, y, Math.min(w, h) * 0.86, options[i], alpha);
      else this.label(x, y, digital(options[i]), unit * 0.125, { color: "#ffffff" }).setAlpha(alpha);
    });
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
  protected enter() {
    const { hands, shownTime, lastTime: from } = this;
    if (!hands) return super.enter();
    if (this.calm || from === shownTime) return;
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

}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new ClockScene(session));
