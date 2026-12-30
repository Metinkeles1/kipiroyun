import type { DayKey } from "../../lib/day.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { CLEAR, GROWTH, HALF, SIZES, createCity, follow, type City, type Thing } from "./rules.ts";

export const STEP = 1 / 60;
export const START_SECONDS = 60;
const STOP_SECONDS = 1.6;
const GRAVITY = 15;
/** Bu süre içinde yutulan bir sonraki şey zinciri uzatır. */
const CHAIN_SECONDS = 1.1;

/** Büyüyünce ve yeni mahallede verilen süre; mahalleler ilerledikçe azalır. */
export const growSeconds = (city: number) => Math.max(2, 7 - city);
export const citySeconds = (city: number) => Math.max(10, 34 - city * 4);

export type Phase = "ready" | "play" | "stop" | "over";
export type SessionEvent =
  | { type: "phase" | "start" | "tick" }
  | { type: "eat"; thing: Thing; chain: number }
  | { type: "grow"; seconds: number }
  | { type: "city"; seconds: number; number: number }
  /** Deliğe sığmayan şeyin altına girildi. */
  | { type: "big"; thing: Thing };
export type SessionStatus = { phase: Phase };
export type Hole = { x: number; z: number; vx: number; vz: number; radius: number };

/** Süreye karşı: delik yuttukça büyür, mahalle bitince yenisi gelir. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  city!: City;
  hole!: Hole;
  /** İstenen yön ve hız; boyu en çok 1 */
  pull = { x: 0, z: 0 };
  seconds = START_SECONDS;
  score = 0;
  /** Bu mahallede yenen puan */
  eaten = 0;
  size = 0;
  number = 0;
  /** Mahalle kurulalı geçen saniye */
  age = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private seed: number;
  private since = 0;
  private leftover = 0;
  private chain = 0;
  private calm = 0;
  private warned = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.seed = seed;
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.seed = seed;
    Object.assign(this, { pull: { x: 0, z: 0 }, seconds: START_SECONDS, score: 0, number: 0, since: 0, leftover: 0 });
    this.settle();
  }

  /** Yeni mahalle: delik yine ortada ve küçüktür. */
  private settle() {
    this.city = createCity((this.seed + this.number * 7919) >>> 0);
    this.hole = { x: 0, z: 0, vx: 0, vz: 0, radius: SIZES[0] };
    Object.assign(this, { eaten: 0, size: 0, age: 0, chain: 0, calm: 0, warned: 0 });
  }

  /** Mahallenin yenen payı */
  get share() {
    return this.eaten / this.city.total;
  }

  /** Bir sonraki boya ne kadar kaldığı: 0 ile 1 arası */
  get growth() {
    const [from, to] = [GROWTH[this.size - 1] ?? 0, GROWTH[this.size] ?? CLEAR];
    return Math.max(0, Math.min(1, (this.share - from) / (to - from)));
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "play";
    this.emit({ type: "phase" });
    this.emit({ type: "start" });
  }

  /** Delik seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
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
    this.move();
    this.swallow();
    if (this.phase === "play") {
      this.calm += STEP;
      const before = this.seconds;
      this.seconds = Math.max(0, before - STEP);
      if (before <= 5.01 && Math.ceil(before) !== Math.ceil(this.seconds)) this.emit({ type: "tick" });
      if (this.seconds > 0) return;
      this.phase = "stop";
      this.since = 0;
      this.emit({ type: "phase" });
    } else if (this.phase === "stop") {
      this.since += STEP;
      if (this.since < STOP_SECONDS) return;
      this.phase = "over";
      this.emit({ type: "phase" });
    }
  }

  private move() {
    const { hole, pull } = this;
    const length = Math.max(1, Math.hypot(pull.x, pull.z));
    const speed = this.phase === "play" ? 4.4 + hole.radius * 1.5 : 0;
    const ease = 1 - Math.exp(-STEP * 11);
    hole.vx += ((pull.x / length) * speed - hole.vx) * ease;
    hole.vz += ((pull.z / length) * speed - hole.vz) * ease;
    const edge = HALF - 0.4;
    hole.x = Math.max(-edge, Math.min(edge, hole.x + hole.vx * STEP));
    hole.z = Math.max(-edge, Math.min(edge, hole.z + hole.vz * STEP));
    hole.radius += (SIZES[this.size] - hole.radius) * (1 - Math.exp(-STEP * 6));
  }

  private swallow() {
    const { hole } = this;
    let gone = false;
    let under: Thing | null = null;
    for (const thing of this.city.things) {
      if (thing.fall >= 0) {
        this.drop(thing);
        gone ||= thing.y < -6 - thing.tall;
        continue;
      }
      if (thing.drive) follow(thing, this.age);
      const far = Math.hypot(thing.x - hole.x, thing.z - hole.z);
      const fits = thing.fit <= hole.radius * 1.05;
      // Kenara gelen şey eğilip içeri kayar, ortası boşluğa geçince düşer; kenarda yarım kalmaz.
      // Dudağın dışı yarıçapın 1,15 katıdır; dudağa değen şey yakalanır.
      const reach = hole.radius * 1.15 + thing.fit * 0.85;
      const lean = fits && far < reach ? (reach - far) / (thing.fit * 0.85) : 0;
      thing.lean += (Math.min(1, lean) - thing.lean) * 0.35;
      if (this.phase !== "play") continue;
      if (!fits) {
        if (far < hole.radius * 0.8 && !under) under = thing;
      } else if (far < hole.radius * 0.97) this.eat(thing);
      else if (far < reach) this.tug(thing, far);
    }
    if (gone) this.city.things = this.city.things.filter(({ y, tall }) => y >= -6 - tall);
    if (under && this.age - this.warned > 2.5) {
      this.warned = this.age;
      this.emit({ type: "big", thing: under });
    }
    if (this.phase === "play" && this.share >= CLEAR) this.nextCity();
  }

  /** Kenara değen şeyi deliğe doğru kaydırır. */
  private tug(thing: Thing, far: number) {
    // Yakalanan araba yolundan çıkar.
    thing.drive = null;
    const step = ((2 + this.hole.radius * 2) * STEP) / far;
    thing.x += (this.hole.x - thing.x) * step;
    thing.z += (this.hole.z - thing.z) * step;
  }

  private eat(thing: Thing) {
    thing.fall = 0;
    this.chain = this.calm < CHAIN_SECONDS ? this.chain + 1 : 1;
    this.calm = 0;
    this.score += thing.points;
    this.eaten += thing.points;
    this.emit({ type: "eat", thing, chain: this.chain });
    while (this.size < GROWTH.length && this.share >= GROWTH[this.size]) {
      this.size++;
      const seconds = growSeconds(this.number);
      this.seconds += seconds;
      this.emit({ type: "grow", seconds });
    }
  }

  /** Düşen şey delikle birlikte gider ve kenardan içeri çekilir. */
  private drop(thing: Thing) {
    const { hole } = this;
    thing.fall += STEP;
    thing.y -= (0.6 + thing.fall * GRAVITY) * STEP;
    const [dx, dz] = [thing.x - hole.x, thing.z - hole.z];
    const far = Math.hypot(dx, dz);
    const room = Math.max(0, hole.radius - thing.fit) * 0.8;
    const inner = far > room ? room + (far - room) * Math.exp(-STEP * 13) : far;
    const part = far > 0 ? inner / far : 0;
    thing.x = hole.x + dx * part + hole.vx * STEP;
    thing.z = hole.z + dz * part + hole.vz * STEP;
  }

  private nextCity() {
    this.number++;
    this.settle();
    const seconds = citySeconds(this.number);
    this.seconds += seconds;
    this.emit({ type: "city", seconds, number: this.number + 1 });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    const percent = Math.round(this.share * 100);
    const title = this.number ? `${this.number} mahalleyi yuttun!` : `Mahallenin %${percent}’${ending(percent)} yuttun!`;
    return { ...scoreResult(this.score), title, summary: `Obur Delik’te ${formatScore(this.score)} puanlık eşya yuttum` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase };
  }
}

/** Sayının okunuşuna uyan ek: %5’ini, %40’ını, %30’unu */
export function ending(value: number) {
  const ones = ["", "ini", "sini", "ünü", "ünü", "ini", "sını", "sini", "ini", "unu"];
  const tens = ["ını", "unu", "sini", "unu", "ını", "sini", "ını", "ini", "ini", "ını"];
  if (value === 100) return "ünü";
  if (value === 0) return "ını";
  return value % 10 ? ones[value % 10] : tens[value / 10];
}
