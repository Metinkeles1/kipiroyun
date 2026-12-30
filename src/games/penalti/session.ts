import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import {
  BALL, BULLSEYE_POINTS, GOAL_POINTS, HEARTS, LINE, MAX_STREAK_BONUS, SPOT, WALL_AWAY, atGoal, ballAt, createKick, flightSeconds, gloves, keeperX, stray, targetAt, touchesKeeper, touchesWall, wallX,
  type Kick, type Outcome, type Shot, type Spot,
} from "./rules.ts";

export const STEP = 1 / 120;
/** Oyuncunun koşup topa vurması */
export const WINDUP_SECONDS = 0.5;
const AFTER_SECONDS = 1.9;

export type Phase = "ready" | "aim" | "windup" | "flight" | "after" | "over";
export type SessionEvent =
  | { type: "phase" | "next" | "windup" | "kick" }
  | { type: "result"; outcome: Outcome; points: number; bullseye: boolean; heart: boolean };
export type SessionStatus = { phase: Phase; streak: number; /** Bu oyunda henüz vurulmadı */ fresh: boolean };

/** Sonsuz penaltı atışı: kaçan her atış bir can götürür. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  kick!: Kick;
  shot: Shot | null = null;
  score = 0;
  scored = 0;
  hearts = HEARTS;
  ball = { x: 0, y: BALL, z: SPOT };
  hands: Spot = { x: 0, y: 1.1 };
  /** Eldivenlerin ekranda görünen yeri: top kurtarılacaksa tam topla buluşur. */
  reach: Spot = this.hands;
  /** Topun kaleciyle buluşacağı yer ve vuruştan sonraki saniyesi; kurtaramayacaksa null */
  private meeting: (Spot & { at: number }) | null = null;
  /** Kalecinin ayaklarının yeri */
  keeper = 0;
  wall = 0;
  /** Hedefin o anki yeri */
  target: Spot | null = null;
  status: SessionStatus;
  private phase: Phase = "ready";
  private kicks = 0;
  private random!: () => number;
  private streak = 0;
  private clock = 0;
  /** Vuruştan veya sonuçtan beri geçen süre */
  private since = 0;
  private leftover = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { score: 0, scored: 0, hearts: HEARTS, streak: 0, kicks: 0, clock: 0, leftover: 0 });
    this.place();
  }

  private place() {
    this.kick = createKick(this.random, this.scored);
    this.shot = null;
    this.since = 0;
    this.ball = { x: this.kick.spot, y: BALL, z: SPOT };
    this.sway();
  }

  private sway() {
    this.keeper = keeperX(this.kick, this.clock);
    this.hands = this.reach = { x: this.keeper, y: 1.1 };
    this.target = targetAt(this.kick, this.clock);
    if (this.kick.wall) this.wall = wallX(this.kick.wall, this.clock);
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "aim";
    this.emit({ type: "phase" });
    this.emit({ type: "next" });
  }

  /** Top ve forma seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
    this.emit({ type: "next" });
  }

  shoot({ x, y, curve, power }: Shot) {
    if (this.phase !== "aim") return;
    this.shot = stray({ x, y, curve: Math.max(-1, Math.min(1, curve)), power: Math.max(0, Math.min(1, power)) }, this.random);
    this.phase = "windup";
    this.kicks++;
    this.since = 0;
    this.emit({ type: "windup" });
  }

  update(seconds: number) {
    if (this.phase === "over") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.step();
    }
  }

  private step() {
    this.since += STEP;
    if (this.phase === "ready" || this.phase === "aim") {
      this.clock += STEP;
      this.sway();
    } else if (this.phase === "windup") {
      if (this.since < WINDUP_SECONDS) return;
      this.since = 0;
      this.phase = "flight";
      this.meeting = this.meet();
      this.emit({ type: "kick" });
    } else if (this.phase === "flight") this.fly();
    else if (this.phase === "after" && this.since >= AFTER_SECONDS) {
      if (this.hearts > 0) {
        this.place();
        this.phase = "aim";
        return this.emit({ type: "next" });
      }
      this.phase = "over";
      this.emit({ type: "phase" });
    }
  }

  /** Vuruş anında topla kalecinin nerede buluşacağını önceden bulur. */
  private meet() {
    const { kick, keeper } = this;
    const shot = this.shot!;
    const at = (1 - LINE / SPOT) * flightSeconds(shot);
    const { x, y } = ballAt(kick.spot, shot, 1 - LINE / SPOT);
    return touchesKeeper({ x, y }, keeper, gloves(kick, keeper, shot, at)) ? { x, y, at } : null;
  }

  private fly() {
    const { kick } = this;
    const shot = this.shot!;
    const before = this.ball.z;
    const t = Math.min(1, this.since / flightSeconds(shot));
    this.ball = ballAt(kick.spot, shot, t);
    this.hands = gloves(kick, this.keeper, shot, this.since);
    this.reach = this.hands;
    if (this.meeting) {
      const { reaction } = kick.keeper;
      // Eller toptan biraz önce varır.
      const part = Math.max(0, Math.min(1, (this.since - reaction) / (this.meeting.at - reaction) / 0.85));
      this.reach = { x: this.hands.x + (this.meeting.x - this.hands.x) * part, y: this.hands.y + (this.meeting.y - this.hands.y) * part };
    }
    const passes = (z: number) => before > z && this.ball.z <= z;
    if (kick.wall && passes(SPOT - WALL_AWAY) && touchesWall(this.ball, this.wall, kick.wall.count)) return this.finish("wall");
    if (passes(LINE) && this.meeting) return this.finish("save");
    if (t === 1) this.finish(atGoal(this.ball));
  }

  private finish(outcome: Outcome) {
    const { golden } = this.kick;
    const { target } = this;
    const goal = outcome === "goal";
    const bullseye = goal && target !== null && Math.hypot(this.ball.x - target.x, this.ball.y - target.y) < this.kick.target!.r + BALL * 0.5;
    this.streak = goal ? this.streak + 1 : 0;
    const points = goal ? GOAL_POINTS + Math.min((this.streak - 1) * 2, MAX_STREAK_BONUS) + (bullseye ? BULLSEYE_POINTS : 0) : 0;
    const heart = goal && golden && this.hearts < HEARTS;
    this.score += points;
    if (goal) this.scored++;
    else this.hearts--;
    if (heart) this.hearts++;
    this.phase = "after";
    this.since = 0;
    this.emit({ type: "result", outcome, points, bullseye, heart });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return { ...scoreResult(this.score), title: `${this.scored} gol attın!`, summary: `${this.scored} penaltı golü attım, ${formatScore(this.score)} puan topladım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, streak: this.streak, fresh: this.kicks === 0 };
  }
}
