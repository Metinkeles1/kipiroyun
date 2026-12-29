import type { DayKey } from "../../lib/day.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { GRAVITY, ICE_HALF, Road, halfWidth, part, topSpeed } from "./rules.ts";

export const STEP = 1 / 120;
export const START_SECONDS = 15;
export const GATE_POINTS = 20;
export const SNOWMAN_POINTS = 5;
export const JUMP_POINTS = 10;
const DRIFT_POINTS_PER_SECOND = 10;
/** Nişanlı burnun gidilen yönden ayrıldığı açı; bundan çoğu yan gitmedir. */
export const SLIDE = 0.2;
const TURN = 1.55;
const STOP_SECONDS = 1.8;

export type Phase = "ready" | "drive" | "stop" | "over";
export type SessionEvent =
  | { type: "phase" | "start" | "crash" | "tick" | "land" }
  | { type: "gate"; seconds: number; number: number }
  | { type: "snowman"; d: number; u: number }
  | { type: "drift" | "jump"; points: number };
export type SessionStatus = { phase: Phase };
export type Car = { x: number; y: number; d: number; vy: number; speed: number; heading: number; way: number; steer: number; air: number; surface: "road" | "ice" | "snow" };

/** Kontrol noktasında verilen süre: ilerledikçe pay azalır. */
export const gateSeconds = (road: Road, number: number, d: number) => (road.gap(number) / topSpeed(d)) * Math.max(0.98, 1.3 - number * 0.02);

/** Sonsuz kar rallisi: süre bitene kadar kontrol noktasından kontrol noktasına. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  road!: Road;
  car!: Car;
  /** İstenen direksiyon: -1 sol, 1 sağ */
  steer = 0;
  seconds = START_SECONDS;
  gates = 0;
  bonus = 0;
  /** Süren yan gitmenin saniyesi */
  drift = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private calm = 0;
  private hurt = 0;
  private since = 0;
  private leftover = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.road = new Road(seed);
    this.car = { x: 0, y: 0, d: 0, vy: 0, speed: 0, heading: 0, way: 0, steer: 0, air: 0, surface: "road" };
    Object.assign(this, { steer: 0, seconds: START_SECONDS, gates: 0, bonus: 0, drift: 0, calm: 0, hurt: 0, since: 0, leftover: 0 });
  }

  get score() {
    return Math.floor(this.car.d / 10) + this.bonus;
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "drive";
    this.emit({ type: "phase" });
    this.emit({ type: "start" });
  }

  /** Araba seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  update(seconds: number) {
    if (this.phase === "ready" || this.phase === "over") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.step();
    }
    this.road.grow(this.car.d);
  }

  private step() {
    this.move();
    if (this.phase === "drive") {
      const before = this.seconds;
      this.seconds = Math.max(0, this.seconds - STEP);
      this.meet();
      if (before <= 5.01 && Math.ceil(before) !== Math.ceil(this.seconds)) this.emit({ type: "tick" });
      if (this.seconds > 0) return;
      this.endDrift();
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
    const { car, road } = this;
    const u = road.u(car.x, car.d);
    const lake = road.lakeAt(car.d) !== null;
    const off = Math.abs(u) > (lake ? ICE_HALF : halfWidth(car.d));
    car.surface = off ? "snow" : lake ? "ice" : "road";
    this.hurt = Math.max(0, this.hurt - STEP);

    const driving = this.phase === "drive";
    const wanted = driving ? Math.max(-1, Math.min(1, this.steer)) : 0;
    car.steer += (wanted - car.steer) * 9 * STEP;
    const flying = car.air > 0;
    const quick = part(car.speed / 14);
    const roadWay = road.heading(car.d);
    // Direksiyon bırakılınca burun yavaşça yola döner; yoldan çok çıkan geri çekilir.
    const pull = 1.3 * (1 - Math.abs(car.steer)) + (off ? 0.8 : 0);
    const home = off ? roadWay - Math.sign(u) * 0.3 : roadWay;
    car.heading += (car.steer * TURN * (flying ? 0.35 : 1) * quick + (home - car.heading) * pull * quick) * STEP;
    car.heading = Math.max(-1.2, Math.min(1.2, car.heading));
    const grip = flying ? 0.2 : { road: 4.3, ice: 1.7, snow: 3 }[car.surface];
    car.way += (car.heading - car.way) * grip * STEP;
    const slide = Math.abs(car.heading - car.way);

    const target = driving ? topSpeed(car.d) * (off ? 0.5 : 1) : 0;
    car.speed += (target - car.speed) * (driving ? (target < car.speed ? 1.8 : 0.85) : 2.2) * STEP;
    if (!flying) car.speed -= slide * car.speed * (car.surface === "ice" ? 0.1 : 0.22) * STEP;

    car.x += Math.sin(car.way) * car.speed * STEP;
    car.d += Math.cos(car.way) * car.speed * STEP;
    this.lift();
    if (driving) this.slide(slide, off || flying);
  }

  /** Tekerlek yere basar; rampadan veya tepeden fırlayan araba havada kalır. */
  private lift() {
    const { car, road } = this;
    const ground = road.drive(car.d, car.x);
    const before = car.y;
    car.vy -= GRAVITY * STEP;
    const next = car.y + car.vy * STEP;
    if (next > ground + 0.02) {
      car.y = next;
      car.air += STEP;
      return;
    }
    if (car.air > 0.3) {
      if (this.phase === "drive" && car.air > 0.45) {
        this.bonus += JUMP_POINTS;
        this.emit({ type: "jump", points: JUMP_POINTS });
      }
      this.emit({ type: "land" });
    }
    car.air = 0;
    car.y = ground;
    car.vy = Math.max(-4, Math.min(6, (ground - before) / STEP));
  }

  private slide(angle: number, spoiled: boolean) {
    if (angle > SLIDE && !spoiled && this.car.speed > 12) {
      this.drift += STEP;
      this.calm = 0;
    } else if (this.drift > 0 && (this.calm += STEP) > 0.3) this.endDrift();
  }

  private endDrift() {
    const points = this.drift >= 0.6 ? Math.round(this.drift * DRIFT_POINTS_PER_SECOND) : 0;
    this.drift = 0;
    this.calm = 0;
    if (!points) return;
    this.bonus += points;
    this.emit({ type: "drift", points });
  }

  private meet() {
    const { car, road } = this;
    const u = road.u(car.x, car.d);
    for (const man of road.snowmen) {
      if (man.d > car.d + 2) break;
      if (man.hit || Math.abs(man.d - car.d) > 1.8 || Math.abs(man.u - u) > 1.6 || car.air > 0.25) continue;
      man.hit = true;
      this.bonus += SNOWMAN_POINTS;
      this.emit({ type: "snowman", d: man.d, u: man.u });
    }
    if (this.hurt === 0) {
      for (const tree of road.trees) {
        if (tree.d > car.d + 3) break;
        if (Math.hypot(tree.d - car.d, tree.x - car.x) > 1.45) continue;
        this.crash(u);
        break;
      }
    }
    const [gate] = road.gates.filter(({ number }) => number > this.gates);
    if (!gate || car.d < gate.d) return;
    this.gates = gate.number;
    const seconds = Math.round(gateSeconds(road, gate.number, car.d));
    this.seconds += seconds;
    this.bonus += GATE_POINTS;
    this.emit({ type: "gate", seconds, number: gate.number });
  }

  /** Ağaca çarpan yavaşlar ve yola doğru döner; can gitmez, süre gider. */
  private crash(u: number) {
    const { car, road } = this;
    this.hurt = 1;
    this.drift = 0;
    car.speed *= 0.25;
    car.heading = car.way = road.heading(car.d) - Math.sign(u) * 0.55;
    car.x -= Math.sign(u) * 0.8;
    this.emit({ type: "crash" });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    const metres = formatScore(Math.floor(this.car.d));
    return { ...scoreResult(this.score), title: `${metres} metre gittin!`, summary: `Karda ${metres} metre gittim, ${formatScore(this.score)} puan topladım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase };
  }
}
