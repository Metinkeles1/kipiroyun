import { box } from "../draw";
import { startGame } from "../kit";
import { QuizScene } from "../QuizScene";
import type { Question } from "./rules";
import type { Session } from "./session";

const images = new Map<string, HTMLImageElement>();
const isReady = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

class FlagScene extends QuizScene<Question, string> {
  constructor(session: Session) {
    super("bayrak-bilmece", session, { right: 1200, wrong: 2600 });
  }

  protected build() {
    const { width, height } = this.scale;
    const { unit, session } = this;
    const { question: { kind, options, correct }, picked } = session;
    const answer = options[correct];
    for (const { options: next, kind: nextKind, correct: nextCorrect } of [session.question, session.following]) {
      for (const { code } of nextKind === "flag" ? next : [next[nextCorrect]]) this.loadFlag(code);
    }

    this.addTop();

    const top = unit * 0.14;
    const isWide = width > height * 1.15;
    const area = isWide
      ? { x: width * 0.5, y: top, w: width * 0.48, h: height - top - unit * 0.04 }
      : { x: width * 0.03, y: height * 0.53, w: width * 0.94, h: height * 0.45 };
    const stage = isWide ? { x: width * 0.25, y: (height + top) / 2, w: width * 0.42, h: height - top } : { x: width / 2, y: (top + height * 0.53) / 2, w: width * 0.86, h: height * 0.53 - top };

    const isShown = picked !== null;
    this.addStage(() => {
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
    });
    this.addKeys(area, 2, (i, { x, y, w, h }, alpha) => {
      const { code, name } = options[i];
      if (kind === "flag") this.addFlag(x, y, code, Math.min(w * 0.82, (h * 0.8 * 4) / 3)).setAlpha(alpha);
      else this.addName(x, y, name, w * 0.88, unit * 0.082).setAlpha(alpha);
    });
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

}

export const createGame = (parent: HTMLElement, session: Session) => startGame(parent, new FlagScene(session));
