import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { GEARS, HEARTS, LANES, createQuestion, sumText, secondsFor, multiplyLevel, withAnswers, type Level, type Question, type Sum } from "./rules.ts";

/** Kaç doğruda bir can geri gelir. */
export const HEART_EVERY = 10;
/** Bilinmeyen soru bu kadar soru sonra yeniden sorulur. */
const REPEAT_AFTER = 3;
const TURBO = 4;
/** Kaç doğruda bir vites yükselir; turboyla bilinen soru iki sayılır. */
const CLIMB = 2;
/** Yanlışta kaç vites düşer. */
const SLIP = 2;

export type Phase = "choosing" | "playing" | "over" | "practiced";
export type SessionEvent =
  | { type: "phase" }
  | { type: "question" }
  | { type: "lane" }
  | { type: "go" }
  | { type: "turbo" }
  | { type: "right"; points: number; heart: boolean; faster: boolean }
  | { type: "wrong" };
export type SessionStatus = { phase: Phase; level: Level; gear: number; solved: number; streak: number; /** Çalışılacak yanlış sayısı; normal oyunda 0 */ left: number; /** Oyuncunun ilk dokunuşu bekleniyor */ waiting: boolean };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  question: Question;
  score = 0;
  hearts = HEARTS;
  lane = 1;
  /** Kapının yolu: 0 ekranın üstü, 1 araba. */
  progress = 0;
  turbo = false;
  /** Hız, 1 ile GEARS arası */
  gear = 1;
  private climb = 0;
  /** Cevaptan sonraki bekleme ve cevabın sonucu */
  hold = 0;
  answered: "right" | "wrong" | null = null;
  status: SessionStatus = { phase: "choosing", level: multiplyLevel(null), gear: 1, solved: 0, streak: 0, left: 0, waiting: false };
  /** Bu oyunda yanlış bilinen işlemler; her biri bir kez yazılır. */
  wrongs: Sum[] = [];
  private queue: Sum[] = [];
  private waiting = false;
  private phase: Phase = "choosing";
  private level = multiplyLevel(null);
  private random: () => number;
  private solved = 0;
  private streak = 0;
  private asked = 0;
  private left = 0;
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

  /** Kapı, oyuncu nasıl oynandığını görüp dokunana kadar bekler. */
  wait() {
    this.waiting = true;
    this.emit({ type: "go" });
  }

  go() {
    if (!this.waiting) return;
    this.waiting = false;
    this.emit({ type: "go" });
  }

  update(seconds: number) {
    if (this.phase !== "playing" || this.waiting) return;
    const step = Math.min(seconds, 0.05);
    if (this.answered) {
      this.hold -= step;
      if (this.hold > 0) return;
      const practiced = this.left > 0 && this.queue.length === 0;
      this.left = this.queue.length;
      if (this.hearts <= 0 || practiced) {
        this.phase = practiced ? "practiced" : "over";
        return this.emit({ type: "phase" });
      }
      this.ask();
      return this.emit({ type: "question" });
    }
    this.progress += (step / secondsFor(this.gear, this.question)) * (this.turbo ? TURBO : 1);
    if (this.progress >= 1) this.answer();
  }

  private answer() {
    this.progress = 1;
    const climb = this.turbo ? CLIMB : 1;
    this.turbo = false;
    if (this.lane === this.question.correct) {
      this.answered = "right";
      this.hold = 0.55;
      this.solved++;
      this.queue.shift();
      this.streak++;
      const points = 10 + Math.min(5, this.streak - 1) * 2 + this.gear - 1;
      this.score += points;
      const heart = this.solved % HEART_EVERY === 0 && this.hearts < HEARTS;
      if (heart) this.hearts++;
      this.climb += climb;
      const faster = this.climb >= CLIMB && this.gear < GEARS;
      if (this.climb >= CLIMB) this.climb = 0;
      if (faster) this.gear++;
      return this.emit({ type: "right", points, heart, faster });
    }
    // Doğru cevap okunabilsin diye yanlışta daha uzun beklenir.
    this.answered = "wrong";
    this.hold = 2.4;
    this.streak = 0;
    this.climb = 0;
    this.gear = Math.max(1, this.gear - SLIP);
    const { a, b, op } = this.question;
    if (this.left > 0) {
      // Çalışmada can gitmez; bilinemeyen işlem sıranın sonuna geçer.
      this.queue.push(this.queue.shift()!);
      return this.emit({ type: "wrong" });
    }
    this.hearts--;
    if (!this.wrongs.some((sum) => sumText(sum) === sumText(this.question))) this.wrongs.push({ a, b, op });
    this.missed.push({ a, b, op, at: this.asked + REPEAT_AFTER });
    this.emit({ type: "wrong" });
  }

  private ask() {
    this.asked++;
    const again = this.missed.findIndex(({ at }) => at <= this.asked);
    this.question = this.queue.length > 0
      ? withAnswers(this.random, this.queue[0])
      : again === -1
        ? createQuestion(this.random, this.level, this.solved, this.asked > 1 ? this.question : null)
        : withAnswers(this.random, this.missed.splice(again, 1)[0]);
    this.answered = null;
    this.progress = 0;
    this.turbo = false;
  }

  /** Yalnızca yanlış bilinen işlemler, hepsi bilinene kadar. Can gitmez, rekora yazılmaz. */
  practice() {
    if (this.wrongs.length === 0) return;
    Object.assign(this, { score: 0, hearts: HEARTS, lane: 1, gear: 1, climb: 0, phase: "playing", solved: 0, streak: 0, asked: 0, missed: [], queue: [...this.wrongs], left: this.wrongs.length });
    this.ask();
    this.emit({ type: "phase" });
  }

  restart(seed = newSeed()) {
    this.random = createRandom(seed);
    Object.assign(this, {
      score: 0, hearts: HEARTS, lane: 1, gear: 1, climb: 0, progress: 0, turbo: false, hold: 0, answered: null,
      phase: "choosing", solved: 0, streak: 0, asked: 0, missed: [], wrongs: [], queue: [], left: 0, waiting: false,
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
    return { phase: this.phase, level: this.level, gear: this.gear, solved: this.solved, streak: this.streak, left: this.left, waiting: this.waiting };
  }
}
