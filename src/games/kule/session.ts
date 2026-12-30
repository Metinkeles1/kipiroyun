import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { CALM, GRAVITY, HEAL, HOLD, LIFT, LIVES, LOOSE, PERFECT, REACH, ROOMS, SAVE_POINTS, TALL, WARN, WIDE, balance, landPoints, swingSpeed, type RoomName } from "./rules.ts";

export const STEP = 1 / 120;
/** Yeni odanın vince takılma süresi */
const LOAD_SECONDS = 0.3;
/** Kule baştan sona görünsün diye bitişte beklenir. */
const STOP_SECONDS = 2.8;
/** Devrilen katlar bu açıda birbirinden kopar. */
const BREAK = 0.42;
/** Eğilen kulenin tepesinin en çok kayması */
const LEAN = 1;
export const WRECK_SECONDS = 2.6;

export type Phase = "ready" | "play" | "stop" | "over";
/** Kuleye konan oda; `x` kulenin salınımı olmadan yeri */
export type Floor = { name: RoomName; x: number; age: number };
/** Vinçteki veya düşen oda; `y` tabanının yüksekliği */
export type Load = { name: RoomName; state: "swing" | "drop"; x: number; y: number; vy: number; tilt: number; age: number };
/** Devrilen oda */
export type Wreck = { name: RoomName; x: number; y: number; z: number; vx: number; vy: number; tilt: number; spin: number; age: number };
/** Devrilmekte olan üst katlar: `joint` katının `side` kenarından döner. */
export type Topple = { joint: number; side: number; angle: number; speed: number };
export type SessionEvent =
  | { type: "phase" | "start" | "drop" | "heal" }
  | { type: "land"; points: number; streak: number; off: number }
  | { type: "miss"; edge: boolean }
  /** Kule eğildi; `side` ağır basan yandır. */
  | { type: "lean" | "crack" | "save"; side: number }
  | { type: "crash"; lost: number };
export type SessionStatus = { phase: Phase };

/** Sonsuz kule: oda düşünce veya yamuk kule yıkılınca can gider. */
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
  /** Ağırlığın kaydığı yan: -1 ile 1 arası */
  lean = 0;
  topple: Topple | null = null;
  /** Ulaşılan en yüksek kat */
  peak = 0;
  /** Salınımın o anki genişliği */
  sway = 0;
  age = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private random = createRandom(0);
  private bent = 0;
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
    Object.assign(this, { floors: [], wrecks: [], score: 0, lives: LIVES, streak: 0, best: 0, wobble: 0, lean: 0, bent: 0, topple: null, peak: 0, sway: 0, age: 0, side: 1, since: 0, leftover: 0 });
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
    return this.sway * Math.sin(this.age * 1.7) * (level / Math.max(1, this.height)) ** 1.6 + this.bentAt(level);
  }

  /** Ağır basan yana eğilme */
  private bentAt(level: number) {
    const loose = Math.min(LOOSE, this.height);
    return loose ? this.bent * LEAN * (Math.max(0, level - this.height + loose) / loose) ** 1.4 : 0;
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
    if (this.phase !== "play" || this.topple || this.load.state !== "swing" || this.load.age < LOAD_SECONDS) return;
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
    this.bent += (Math.sign(this.lean) * this.lean ** 2 - this.bent) * (1 - Math.exp(-STEP * 4));
    for (const floor of this.floors) floor.age += STEP;
    this.tumble();
    if (this.phase === "stop") {
      this.since += STEP;
      if (this.since < STOP_SECONDS) return;
      this.phase = "over";
      this.emit({ type: "phase" });
      return;
    }
    if (this.topple) return this.tip(this.topple);
    const { load } = this;
    load.age += STEP;
    if (load.state === "swing") {
      if (load.age > LOAD_SECONDS) this.angle += swingSpeed(this.peak) * (Math.abs(this.lean) >= WARN ? CALM : 1) * STEP;
      this.swing();
    } else this.fall();
  }

  private swing() {
    const { load } = this;
    const swing = Math.sin(this.angle);
    // Yeni oda yukarıdan iner.
    const arrive = Math.max(0, 1 - load.age / LOAD_SECONDS) ** 2;
    load.x = this.floors.at(-1)!.x + this.bentAt(this.height) + swing * REACH;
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
    this.peak = Math.max(this.peak, this.height);
    const points = landPoints(this.streak);
    this.score += points;
    this.emit({ type: "land", points, streak: this.streak, off });
    if (this.streak && this.streak % HEAL === 0 && this.lives < LIVES) {
      this.lives++;
      this.emit({ type: "heal" });
    }
    const before = this.lean;
    const { lean, joint } = balance(this.floors.map((floor) => floor.x));
    this.lean = lean;
    const side = Math.sign(lean);
    // Tam isabet kuleyi yıkmaz.
    if (Math.abs(lean) >= 1 && !exact) {
      this.topple = { joint, side, angle: 0, speed: 0.25 };
      this.emit({ type: "crack", side });
      return;
    }
    if (Math.abs(before) >= WARN && Math.abs(lean) < WARN) {
      this.score += SAVE_POINTS;
      this.emit({ type: "save", side });
    }
    if (Math.abs(lean) >= WARN && (Math.abs(before) < WARN || side !== Math.sign(before))) this.emit({ type: "lean", side });
    this.hang();
  }

  /** Üst katlar kenardan döner, sonra oda oda dağılır. */
  private tip(topple: Topple) {
    topple.speed += Math.sin(topple.angle + 0.12) * 7 * STEP;
    topple.angle += topple.speed * STEP;
    if (topple.angle < BREAK) return;
    const { joint, speed } = topple;
    const pivot = this.pivot(topple);
    for (let level = joint + 1; level < this.floors.length; level++) {
      const { x, y, tilt } = this.toppled(level, topple);
      // Yukarıdaki oda daha hızlı savrulur.
      this.wrecks.push({ name: this.floors[level].name, x, y, z: 0, vx: topple.side * speed * (y - pivot.y) * 0.8, vy: -speed * Math.abs(x - pivot.x) * 0.8, tilt, spin: -topple.side * (speed + (level % 3) * 0.5), age: 0 });
    }
    const lost = this.height - joint;
    this.floors.length = joint + 1;
    this.topple = null;
    this.wobble = 0;
    this.lean = this.bent = balance(this.floors.map((floor) => floor.x)).lean * 0.5;
    this.emit({ type: "crash", lost });
    this.lose();
  }

  private pivot({ joint, side }: Topple) {
    return { x: this.floors[joint].x + this.swayAt(joint) + (side * WIDE) / 2, y: (joint + 1) * TALL };
  }

  /** Devrilen katın tabanının yeri ve açısı */
  toppled(level: number, topple: Topple) {
    const pivot = this.pivot(topple);
    const tilt = -topple.side * topple.angle;
    const [dx, dy] = [this.floors[level].x + this.swayAt(level) - pivot.x, level * TALL - pivot.y];
    return { x: pivot.x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y: pivot.y + dx * Math.sin(tilt) + dy * Math.cos(tilt), tilt };
  }

  private miss(off: number) {
    const { load } = this;
    const edge = Math.abs(off) < WIDE;
    const side = Math.sign(off);
    this.wrecks.push({ name: load.name, x: load.x, y: load.y, z: 0, vx: edge ? side * 2.2 : 0, vy: edge ? -1 : load.vy, tilt: load.tilt, spin: edge ? -side * 2.4 : -side * 0.4, age: 0 });
    this.emit({ type: "miss", edge });
    this.lose();
  }

  private lose() {
    this.lives--;
    this.streak = 0;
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
      if (wreck.y > 0 || wreck.vy > 0) continue;
      // Yere çarpan oda hafifçe zıplar.
      wreck.y = 0;
      wreck.vy *= -0.3;
      wreck.vx *= 0.6;
      wreck.spin *= 0.5;
    }
    this.wrecks = this.wrecks.filter(({ age }) => age < WRECK_SECONDS);
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return { ...scoreResult(this.score), title: `${this.peak} katlı kule yaptın!`, summary: `Kule’de ${this.peak} kat çıktım, ${formatScore(this.score)} puan topladım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase };
  }
}
