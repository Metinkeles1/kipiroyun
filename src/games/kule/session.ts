import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { GRAVITY, HEAL, HOLD, LIFT, LIVES, PERFECT, REACH, ROOMS, TALL, WIDE, landPoints, swingSpeed, type RoomName } from "./rules.ts";

export const STEP = 1 / 120;
/** Yeni odanın vince takılma süresi */
const LOAD_SECONDS = 0.3;
/** Kule baştan sona görünsün diye bitişte beklenir. */
const STOP_SECONDS = 2.8;

export type Phase = "ready" | "play" | "stop" | "over";
/** Kuleye konan oda; `x` kulenin salınımı olmadan yeri */
export type Floor = { name: RoomName; x: number; age: number };
/** Vinçteki veya düşen oda; `y` tabanının yüksekliği */
export type Load = { name: RoomName; state: "swing" | "drop"; x: number; y: number; vy: number; tilt: number; age: number };
/** Devrilen oda */
export type Wreck = { name: RoomName; x: number; y: number; z: number; vx: number; vy: number; tilt: number; spin: number; age: number };
export type SessionEvent =
  | { type: "phase" | "start" | "drop" | "heal" }
  | { type: "land"; points: number; streak: number; off: number }
  | { type: "miss"; edge: boolean };
export type SessionStatus = { phase: Phase };

/** Sonsuz kule: üç oda düşünce biter. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  floors: Floor[] = [];
  load!: Load;
  wrecks: Wreck[] = [];
  score = 0;
  lives = LIVES;
  streak = 0;
  best = 0;
  /** Kulenin kararsızlığı: kayık konan katlar artırır, tam isabet azaltır. 0 ile 1 arası */
  wobble = 0;
  /** Salınımın o anki genişliği */
  sway = 0;
  age = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private random = createRandom(0);
  private angle = 0;
  private side = 1;
  private since = 0;
  private leftover = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { floors: [], wrecks: [], score: 0, lives: LIVES, streak: 0, best: 0, wobble: 0, sway: 0, age: 0, side: 1, since: 0, leftover: 0 });
    // Kulenin zemin katı hazır gelir.
    this.floors.push({ name: "market", x: 0, age: 9 });
    this.hang();
  }

  private hang() {
    const taken = this.floors.slice(-2).map(({ name }) => name);
    const names = ROOMS.filter((name) => !taken.includes(name) && name !== this.load?.name);
    this.side = -this.side;
    this.angle = (this.side * Math.PI) / 2;
    this.load = { name: names[Math.floor(this.random() * names.length)], state: "swing", x: 0, y: 0, vy: 0, tilt: 0, age: 0 };
    this.swing();
  }

  /** Zemin kat dışındaki katlar */
  get height() {
    return this.floors.length - 1;
  }

  /** Kulenin tepesi */
  get top() {
    return this.floors.length * TALL;
  }

  /** Katın o andaki yana kayması; tepe en çok salınır. */
  swayAt(level: number) {
    return this.sway * Math.sin(this.age * 1.7) * (level / Math.max(1, this.height)) ** 1.6;
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "play";
    this.emit({ type: "phase" });
    this.emit({ type: "start" });
  }

  /** Vinç seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  /** Odayı bırakır. */
  drop() {
    if (this.phase !== "play" || this.load.state !== "swing" || this.load.age < LOAD_SECONDS) return;
    this.load.state = "drop";
    this.emit({ type: "drop" });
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
    this.age += STEP;
    this.sway += (this.wobble * 0.6 * Math.min(1, this.height / 8) - this.sway) * (1 - Math.exp(-STEP * 1.5));
    for (const floor of this.floors) floor.age += STEP;
    this.tumble();
    if (this.phase === "stop") {
      this.since += STEP;
      if (this.since < STOP_SECONDS) return;
      this.phase = "over";
      this.emit({ type: "phase" });
      return;
    }
    const { load } = this;
    load.age += STEP;
    if (load.state === "swing") {
      if (load.age > LOAD_SECONDS) this.angle += swingSpeed(this.height) * STEP;
      this.swing();
    } else this.fall();
  }

  private swing() {
    const { load } = this;
    const swing = Math.sin(this.angle);
    // Yeni oda yukarıdan iner.
    const arrive = Math.max(0, 1 - load.age / LOAD_SECONDS) ** 2;
    load.x = this.floors.at(-1)!.x + swing * REACH;
    load.y = this.top + LIFT + (1 - Math.cos(swing * 0.35)) * 6 + arrive * 6;
    load.tilt = swing * 0.12;
  }

  private fall() {
    const { load, top } = this;
    load.vy -= GRAVITY * STEP;
    load.y += load.vy * STEP;
    load.tilt *= Math.exp(-STEP * 9);
    if (load.y > top) return;
    const below = this.floors.at(-1)!;
    const off = load.x - below.x - this.swayAt(this.height);
    if (Math.abs(off) < HOLD) this.land(off, below.x);
    else this.miss(off);
  }

  private land(off: number, x: number) {
    const exact = Math.abs(off) <= PERFECT;
    this.streak = exact ? this.streak + 1 : 0;
    this.best = Math.max(this.best, this.streak);
    this.wobble = Math.max(0, Math.min(1, this.wobble + (exact ? -0.22 : (Math.abs(off) / HOLD) * 0.3)));
    this.floors.push({ name: this.load.name, x: exact ? x : x + off, age: 0 });
    const points = landPoints(this.streak);
    this.score += points;
    this.emit({ type: "land", points, streak: this.streak, off });
    if (this.streak && this.streak % HEAL === 0 && this.lives < LIVES) {
      this.lives++;
      this.emit({ type: "heal" });
    }
    this.hang();
  }

  private miss(off: number) {
    const { load } = this;
    const edge = Math.abs(off) < WIDE;
    const side = Math.sign(off);
    this.wrecks.push({ name: load.name, x: load.x, y: load.y, z: 0, vx: edge ? side * 2.2 : 0, vy: edge ? -1 : load.vy, tilt: load.tilt, spin: edge ? -side * 2.4 : -side * 0.4, age: 0 });
    this.lives--;
    this.streak = 0;
    this.emit({ type: "miss", edge });
    this.hang();
    if (this.lives > 0) return;
    this.phase = "stop";
    this.since = 0;
    this.emit({ type: "phase" });
  }

  private tumble() {
    for (const wreck of this.wrecks) {
      wreck.age += STEP;
      wreck.vy -= GRAVITY * STEP;
      wreck.x += wreck.vx * STEP;
      wreck.y += wreck.vy * STEP;
      wreck.z += 2.6 * STEP;
      wreck.tilt += wreck.spin * STEP;
    }
    if (this.wrecks[0]?.age > 2) this.wrecks.shift();
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return { ...scoreResult(this.score), title: `${this.height} katlı kule yaptın!`, summary: `Kule’de ${this.height} kat çıktım, ${formatScore(this.score)} puan topladım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase };
  }
}
