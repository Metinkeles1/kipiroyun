import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { HEARTS, createQuestion, type Question } from "./rules.ts";

export const HEART_EVERY = 10;
/** Son sorulan kahramanlar hemen yeniden gelmez. */
const MEMORY = 4;

/** picked -1 ise süre bitmiştir. */
export type SessionEvent = { type: "question" } | { type: "answer"; picked: number; points: number; heart: boolean } | { type: "phase" };
export type SessionStatus = { phase: "asking" | "shown" | "over"; right: number; streak: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  question!: Question;
  score = 0;
  hearts = HEARTS;
  picked: number | null = null;
  /** Bu soruda kalan saniye */
  left = 0;
  status: SessionStatus = { phase: "asking", right: 0, streak: 0 };
  private phase: SessionStatus["phase"] = "asking";
  private random!: () => number;
  private right = 0;
  private streak = 0;
  private index = 0;
  private recent: number[] = [];

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.begin(seed);
  }

  private begin(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { score: 0, hearts: HEARTS, phase: "asking", right: 0, streak: 0, index: 0, recent: [] });
    this.ask();
  }

  private ask() {
    this.question = createQuestion(this.random, this.index++, this.recent);
    this.recent = [...this.recent, this.question.options[this.question.correct]].slice(-MEMORY);
    this.left = this.question.seconds;
    this.picked = null;
  }

  /** Süreyi işletir; süre bitince yanlış sayılır. */
  update(seconds: number) {
    if (this.phase !== "asking" || this.question.seconds === 0) return;
    this.left = Math.max(0, this.left - seconds);
    if (this.left === 0) this.settle(-1);
  }

  answer(option: number) {
    if (this.phase === "asking" && this.question.options[option] !== undefined) this.settle(option);
  }

  private settle(option: number) {
    this.picked = option;
    this.phase = "shown";
    let points = 0;
    let heart = false;
    if (option === this.question.correct) {
      this.right++;
      this.streak++;
      points = 10 + Math.min(5, this.streak - 1) * 2;
      this.score += points;
      heart = this.right % HEART_EVERY === 0 && this.hearts < HEARTS;
      if (heart) this.hearts++;
    } else {
      this.streak = 0;
      this.hearts--;
    }
    this.emit({ type: "answer", picked: option, points, heart });
  }

  /** Cevap gösterildikten sonra sahne çağırır. */
  next() {
    if (this.phase !== "shown") return;
    if (this.hearts <= 0) {
      this.phase = "over";
      return this.emit({ type: "phase" });
    }
    this.ask();
    this.phase = "asking";
    this.emit({ type: "question" });
  }

  restart(seed = newSeed()) {
    this.begin(seed);
    this.emit({ type: "question" });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    return this.phase === "over" ? scoreResult(this.score) : null;
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, right: this.right, streak: this.streak };
  }
}
