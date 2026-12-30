import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { provinceOf, provinces } from "../turkiye-haritasi/provinces.ts";
import { Route, cities, loose, plateAt, solids, type Decor, type Solid, type Spot } from "./map.ts";
import { ARRIVE, MAX_SECONDS, SIMIT_POINTS, SPEED, STAMP_POINTS, START_SECONDS, chooseTarget, deliveryPoints, deliverySeconds } from "./rules.ts";

export const STEP = 1 / 60;
const STOP_SECONDS = 1.6;
const CAR = 0.5;
/** Yol üstündeki simitlerin arası (rota adımı) */
const SIMIT_GAP = 6;
/** Yol kapalıysa araba kıyı boyunca kayar. */
const SLIDES = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5];

export type Phase = "ready" | "play" | "stop" | "over";
export type SessionEvent =
  | { type: "phase" | "start" | "tick" | "bump" }
  | { type: "target"; plate: number }
  | { type: "deliver"; plate: number; points: number; seconds: number }
  | { type: "stamp"; plate: number }
  | { type: "simit"; at: Spot; chain: number }
  | { type: "knock"; thing: Decor };
export type SessionStatus = { phase: Phase; target: number; /** En son varılan il */ last: number };

const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const free = (x: number, z: number) => [[CAR, 0], [-CAR, 0], [0, CAR], [0, -CAR]].every(([dx, dz]) => plateAt({ x: x + dx, z: z + dz }));

/** Süreye karşı posta: paketi istenen ile götürür, yeni paketle yeni süre gelir. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  /** `angle` 0 iken araba güneye (+z) bakar. */
  car = { x: 0, z: 0, angle: Math.PI, speed: 0 };
  /** Parmağın çektiği yön; boyu en çok 1 */
  pull = { x: 0, z: 0 };
  target = 6;
  route!: Route;
  simits: Spot[] = [];
  /** Devrilen ağaçlar ve ne zaman devrildikleri */
  knocked = new Map<Decor, { at: number; angle: number }>();
  /** Pasaporttaki plakalar */
  stamps: Set<number>;
  fresh = 0;
  score = 0;
  done = 0;
  seconds = START_SECONDS;
  age = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private last = 0;
  private recent: number[] = [];
  private random = createRandom(0);
  private leftover = 0;
  private since = 0;
  private chain = 0;
  private eaten = -9;
  private bumped = -9;

  constructor(day: DayKey, stamps: Iterable<number> = [], seed = newSeed()) {
    super(day);
    this.stamps = new Set(stamps);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { score: 0, done: 0, fresh: 0, seconds: START_SECONDS, age: 0, last: 0, recent: [], leftover: 0, since: 0, chain: 0, eaten: -9, bumped: -9, pull: { x: 0, z: 0 } });
    this.knocked.clear();
    const known = provinces.filter(({ tier }) => tier === 0);
    const { plate } = known[Math.floor(this.random() * known.length)];
    this.car = { ...cities[plate - 1], angle: 0, speed: 0 };
    this.recent = [plate];
    this.aimAt(chooseTarget(this.random, plate, 0, this.recent));
  }

  private aimAt(plate: number) {
    this.target = plate;
    this.route = new Route(cities[plate - 1]);
    this.simits = this.route.path(this.car).filter((_, i, all) => i % SIMIT_GAP === SIMIT_GAP - 1 && i < all.length - 3);
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "play";
    this.emit({ type: "phase" });
    this.emit({ type: "start" });
    this.emit({ type: "target", plate: this.target });
  }

  /** Araba seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  /** Arabanın üstünde olduğu il */
  get here() {
    return plateAt(this.car);
  }

  /** Yolun gösterdiği yön: birkaç adım ilerisi */
  get ahead(): Spot {
    return this.route.path(this.car, 4).at(-1) ?? this.route.target;
  }

  update(seconds: number) {
    if (this.phase === "over") return;
    this.leftover += Math.min(seconds, 0.1);
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.step();
    }
  }

  private step() {
    this.age += STEP;
    if (this.phase === "ready") return;
    this.drive();
    if (this.phase === "stop") {
      this.since += STEP;
      if (this.since < STOP_SECONDS) return;
      this.phase = "over";
      this.emit({ type: "phase" });
      return;
    }
    this.collect();
    const before = this.seconds;
    this.seconds = Math.max(0, before - STEP);
    if (this.seconds > 0) {
      if (before <= 5.01 && Math.ceil(before) !== Math.ceil(this.seconds)) this.emit({ type: "tick" });
      return;
    }
    this.phase = "stop";
    this.pull = { x: 0, z: 0 };
    this.emit({ type: "phase" });
  }

  private drive() {
    const { car, pull } = this;
    const power = this.phase === "play" ? Math.min(1, Math.hypot(pull.x, pull.z)) : 0;
    let wanted = 0;
    if (power > 0.1) {
      const turn = turnTo(car.angle, Math.atan2(pull.x, pull.z));
      car.angle += turn * (1 - Math.exp(-STEP * 9));
      wanted = SPEED * power * Math.max(0.35, Math.cos(turn));
    }
    car.speed += (wanted - car.speed) * (1 - Math.exp(-STEP * (wanted > car.speed ? 5 : 6)));
    const far = car.speed * STEP;
    if (far < 1e-5) return;
    for (const slide of SLIDES) {
      const [x, z] = [car.x + Math.sin(car.angle + slide) * far * Math.cos(slide), car.z + Math.cos(car.angle + slide) * far * Math.cos(slide)];
      if (!free(x, z)) continue;
      const hit = solids.find((solid) => Math.hypot(solid.x - x, solid.z - z) < solid.r + CAR);
      if (hit) this.push(hit, x, z);
      else [car.x, car.z] = [x, z];
      if (Math.abs(slide) > 1) this.bump(0.9);
      return;
    }
    this.bump(0.5);
  }

  /** Dağın veya evin çevresinden dolanır. */
  private push({ x, z, r }: Solid, toX: number, toZ: number) {
    const { car } = this;
    const gap = Math.hypot(toX - x, toZ - z) || 1;
    const [px, pz] = [x + ((toX - x) / gap) * (r + CAR), z + ((toZ - z) / gap) * (r + CAR)];
    // Tam karşıdan gelen araba yana kayar.
    const side = Math.sign((toX - x) * Math.cos(car.angle) - (toZ - z) * Math.sin(car.angle)) || 1;
    const [sx, sz] = [px + Math.cos(car.angle) * side * car.speed * STEP * 0.5, pz - Math.sin(car.angle) * side * car.speed * STEP * 0.5];
    if (free(sx, sz)) [car.x, car.z] = [sx, sz];
    else if (free(px, pz)) [car.x, car.z] = [px, pz];
    this.bump(0.97);
  }

  private bump(slow: number) {
    const { car } = this;
    if (car.speed > SPEED * 0.6 && this.age - this.bumped > 0.7) this.emit({ type: "bump" });
    this.bumped = this.age;
    car.speed *= slow;
  }

  private collect() {
    const { car } = this;
    const eaten = this.simits.findIndex(({ x, z }) => Math.hypot(x - car.x, z - car.z) < 1.35);
    if (eaten >= 0) {
      const [at] = this.simits.splice(eaten, 1);
      this.chain = this.age - this.eaten < 2.5 ? this.chain + 1 : 1;
      this.eaten = this.age;
      this.score += SIMIT_POINTS;
      this.emit({ type: "simit", at, chain: this.chain });
    }
    for (const thing of loose) {
      if (Math.abs(thing.x - car.x) > 1 || Math.hypot(thing.x - car.x, thing.z - car.z) > 0.85 || this.knocked.has(thing)) continue;
      this.knocked.set(thing, { at: this.age, angle: car.angle });
      car.speed *= 0.85;
      this.emit({ type: "knock", thing });
    }
    // Yoldan geçerken uğranan il de pasaporta damga vurur.
    const { here } = this;
    if (!here) return;
    const { x, z } = cities[here - 1];
    if (Math.hypot(x - car.x, z - car.z) > ARRIVE) return;
    if (here !== this.recent.at(-1)) this.last = here;
    if (!this.stamps.has(here)) {
      this.stamps.add(here);
      this.fresh++;
      this.score += STAMP_POINTS;
      this.emit({ type: "stamp", plate: here });
    }
    if (here === this.target) this.deliver(here);
  }

  private deliver(plate: number) {
    const from = cities[this.recent.at(-1)! - 1];
    const points = deliveryPoints(this.route.length(from));
    this.done++;
    this.score += points;
    this.last = plate;
    this.recent = [...this.recent, plate].slice(-6);
    this.aimAt(chooseTarget(this.random, plate, this.done, this.recent));
    const seconds = deliverySeconds(this.route.length(this.car), this.done);
    this.seconds = Math.min(MAX_SECONDS, this.seconds + seconds);
    this.emit({ type: "deliver", plate, points, seconds });
    this.emit({ type: "target", plate: this.target });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return { ...scoreResult(this.score), title: `${this.done} paket ulaştırdın!`, summary: `Türkiye Turu’nda ${this.done} paket ulaştırdım, ${formatScore(this.score)} puan topladım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, target: this.target, last: this.last };
  }
}

/** Varılan ilin kısa bilgisi */
export const about = (plate: number) => `${provinceOf(plate).name}: ${provinceOf(plate).known}`;
