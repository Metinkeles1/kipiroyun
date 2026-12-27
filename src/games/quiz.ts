import type { DayKey } from "../lib/day.ts";
import { newSeed, scoreResult } from "../lib/score.ts";
import { createRandom } from "../lib/random.ts";
import { shuffle } from "./race/rules.ts";
import { DailySession, type GameResult } from "../lib/session.ts";

/** Dört seçenekli bilmecelerin ortak oturumu: can, puan, seri ve sıradaki soru. Soruyu oyun verir. */
export const HEARTS = 3;
export const HEART_EVERY = 10;
/** Hızlı cevabın ek puanı. Süre bitince ceza yoktur; art arda bildikçe çubuk daha çabuk boşalır. */
export const bonusSeconds = (streak: number) => Math.max(5, 12 - streak * 0.5);
/** Son sorulanlar hemen yeniden gelmez. */
const MEMORY = 10;

export type QuizQuestion = { options: readonly unknown[]; correct: number };
export type QuizEvent = { type: "question" } | { type: "answer"; picked: number; points: number; bonus: number; heart: boolean } | { type: "phase" };
export type QuizStatus = { phase: "asking" | "shown" | "over" | "practiced"; right: number; streak: number; /** Çalışılacak yanlış sayısı; normal oyunda 0 */ left: number };

export abstract class QuizSession<Q extends QuizQuestion, Id extends string | number> extends DailySession<QuizStatus, QuizEvent> {
  question!: Q;
  /** Sıradaki soru önceden bilinir; resmi erkenden iner. */
  following!: Q;
  score = 0;
  hearts = HEARTS;
  picked: number | null = null;
  status: QuizStatus = { phase: "asking", right: 0, streak: 0, left: 0 };
  /** Bu oyunda yanlış bilinen sorular; aynı konu bir kez yazılır. */
  missed: Q[] = [];
  private queue: Q[] = [];
  private phase: QuizStatus["phase"] = "asking";
  private random!: () => number;
  private right = 0;
  private streak = 0;
  private index = 0;
  private recent: Id[] = [];

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.begin(seed);
  }

  protected abstract ask(random: () => number, index: number, recent: readonly Id[]): Q;
  /** Sorunun konusu; kısa süre içinde yinelenmez. */
  protected abstract idOf(question: Q): Id;

  private begin(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { score: 0, hearts: HEARTS, picked: null, phase: "asking", right: 0, streak: 0, index: 0, recent: [], missed: [], queue: [] });
    this.question = this.create();
    this.following = this.create();
  }

  private create() {
    const question = this.ask(this.random, this.index++, this.recent);
    this.recent = [...this.recent, this.idOf(question)].slice(-MEMORY);
    return question;
  }

  /** left: süre çubuğunda kalan pay, 0 ile 1 arası */
  answer(option: number, left = 0) {
    if (this.phase !== "asking" || !(option in this.question.options)) return;
    this.picked = option;
    this.phase = "shown";
    let points = 0;
    let bonus = 0;
    let heart = false;
    if (option === this.question.correct) {
      this.right++;
      this.streak++;
      points = 10 + Math.min(5, this.streak - 1) * 2;
      if (this.queue.length === 0) bonus = Math.round(left * 5) * 2;
      points += bonus;
      this.score += points;
      heart = this.right % HEART_EVERY === 0 && this.hearts < HEARTS;
      if (heart) this.hearts++;
    } else {
      this.streak = 0;
      if (this.queue.length === 0) {
        this.hearts--;
        const id = this.idOf(this.question);
        if (!this.missed.some((question) => this.idOf(question) === id)) this.missed.push(this.question);
      }
    }
    this.emit({ type: "answer", picked: option, points, bonus, heart });
  }

  /** Cevap gösterildikten sonra sahne çağırır. */
  next() {
    if (this.phase !== "shown") return;
    if (this.hearts <= 0) {
      this.phase = "over";
      return this.emit({ type: "phase" });
    }
    if (this.queue.length > 0) {
      const done = this.queue.shift()!;
      if (this.picked !== done.correct) this.queue.push(this.mixed(done));
      if (this.queue.length === 0) {
        this.phase = "practiced";
        return this.emit({ type: "phase" });
      }
      this.line();
    } else {
      this.question = this.following;
      this.following = this.create();
    }
    this.picked = null;
    this.phase = "asking";
    this.emit({ type: "question" });
  }

  /** Yalnızca yanlış bilinen sorular, hepsi bilinene kadar. Can gitmez, rekora yazılmaz. */
  practice() {
    if (this.missed.length === 0) return;
    this.queue = this.missed.map((question) => this.mixed(question));
    Object.assign(this, { score: 0, hearts: HEARTS, picked: null, phase: "asking", right: 0, streak: 0 });
    this.line();
    this.emit({ type: "question" });
  }

  private line() {
    this.question = this.queue[0];
    this.following = this.queue[1] ?? this.queue[0];
  }

  /** Cevapların yeri değişir; yeri ezberleyen değil, cevabı bilen geçer. */
  private mixed(question: Q): Q {
    const order = shuffle(this.random, question.options.map((_, i) => i));
    return { ...question, options: order.map((i) => question.options[i]), correct: order.indexOf(question.correct) };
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

  protected computeStatus(): QuizStatus {
    return { phase: this.phase, right: this.right, streak: this.streak, left: this.queue.length };
  }
}
