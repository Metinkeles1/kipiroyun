import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { HEARTS, LANES, createQuestion, secondsFor, multiplyLevel, withAnswers, type Level, type Question, type Sum } from "./rules.ts";

/** Kaç doğruda bir can geri gelir. */
export const HEART_EVERY = 10;
/** Bilinmeyen soru bu kadar soru sonra yeniden sorulur. */
const REPEAT_AFTER = 3;
const TURBO = 4;

export type Phase = "choosing" | "playing" | "over";
export type SessionEvent =
  | { type: "phase" }
  | { type: "question" }
  | { type: "lane" }
  | { type: "turbo" }
  | { type: "right"; points: number; heart: boolean }
  | { type: "wrong" };
export type SessionStatus = { phase: Phase; level: Level; solved: number; streak: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  question: Question;
  score = 0;
  hearts = HEARTS;
  lane = 1;
  /** Kapının yolu: 0 ekranın üstü, 1 araba. */
  progress = 0;
  turbo = false;
  /** Cevaptan sonraki bekleme ve cevabın sonucu */
  hold = 0;
  answered: "right" | "wrong" | null = null;
  status: SessionStatus = { phase: "choosing", level: multiplyLevel(null), solved: 0, streak: 0 };
  private phase: Phase = "choosing";
  private level = multiplyLevel(null);
  private random: () => number;
  private solved = 0;
  private streak = 0;
  private asked = 0;
  private missed: (Sum & { at: number })[] = [];

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.random = createRandom(seed);
    this.question = createQuestion(this.random, this.level, 0, null);
  }

  choose(level: Level) {
    if (this.phase !== "choosing") return;
    this.level = level;
    this.phase = "playing";
    this.ask();
    this.emit({ type: "phase" });
  }

  /** Şerit seçer; seçili şeride yeniden dokunmak turbo açar. */
  steer(lane: number) {
    if (this.phase !== "playing" || this.answered || lane < 0 || lane >= LANES) return;
    if (lane === this.lane) {
      if (this.turbo) return;
      this.turbo = true;
      return this.emit({ type: "turbo" });
    }
    this.lane = lane;
    this.emit({ type: "lane" });
  }

  update(seconds: number) {
    if (this.phase !== "playing") return;
    const step = Math.min(seconds, 0.05);
    if (this.answered) {
      this.hold -= step;
      if (this.hold > 0) return;
      if (this.hearts <= 0) {
        this.phase = "over";
        return this.emit({ type: "phase" });
      }
      this.ask();
      return this.emit({ type: "question" });
    }
    this.progress += (step / secondsFor(this.solved, this.question)) * (this.turbo ? TURBO : 1);
    if (this.progress >= 1) this.answer();
  }

  private answer() {
    this.progress = 1;
    this.turbo = false;
    if (this.lane === this.question.correct) {
      this.answered = "right";
      this.hold = 0.55;
      this.solved++;
      this.streak++;
      const points = 10 + Math.min(5, this.streak - 1) * 2;
      this.score += points;
      const heart = this.solved % HEART_EVERY === 0 && this.hearts < HEARTS;
      if (heart) this.hearts++;
      return this.emit({ type: "right", points, heart });
    }
    // Doğru cevap okunabilsin diye yanlışta daha uzun beklenir.
    this.answered = "wrong";
    this.hold = 2.4;
    this.streak = 0;
    this.hearts--;
    const { a, b, op } = this.question;
    this.missed.push({ a, b, op, at: this.asked + REPEAT_AFTER });
    this.emit({ type: "wrong" });
  }

  private ask() {
    this.asked++;
    const again = this.missed.findIndex(({ at }) => at <= this.asked);
    this.question =
      again === -1
        ? createQuestion(this.random, this.level, this.solved, this.asked > 1 ? this.question : null)
        : withAnswers(this.random, this.missed.splice(again, 1)[0]);
    this.answered = null;
    this.progress = 0;
    this.turbo = false;
  }

  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    Object.assign(this, {
      score: 0, hearts: HEARTS, lane: 1, progress: 0, turbo: false, hold: 0, answered: null,
      phase: "choosing", solved: 0, streak: 0, asked: 0, missed: [],
    });
    this.emit({ type: "phase" });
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
    return { phase: this.phase, level: this.level, solved: this.solved, streak: this.streak };
  }
}
