import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import {
  FLY_HEIGHT, JUMP_HEIGHT, JUMP_SECONDS, LANE, LANES, REGION_LENGTH, SHIFT_SECONDS, SLIDE_SECONDS, STEP, addRow, hits, speedAt, startStreet,
  type Lane, type PowerKind, type Street,
} from "./rules.ts";

export const COIN_POINTS = 5;
export const MAGNET_SECONDS = 9;
export const KITE_SECONDS = 6;
/** Çarpınca Terlik Nine bu kadar süre yakında kalır; o sırada yeniden çarpan yakalanır. */
export const CHASE_SECONDS = 9;
const SAFE_SECONDS = 1.5;
const LOOK_AHEAD = 75;
const GRAVITY = (8 * JUMP_HEIGHT) / JUMP_SECONDS ** 2;

export type Move = "left" | "right" | "up" | "down";
export type Phase = "ready" | "running" | "over";
export type SessionEvent =
  | { type: "phase" | "jump" | "slide" | "shift" | "land" | "coin" | "crash" | "shield" | "region" }
  | { type: "power"; kind: PowerKind };
export type SessionStatus = { phase: Phase; coins: number };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  street!: Street;
  x = 0;
  y = 0;
  z = 0;
  lane: Lane = 0;
  /** Kalan süreler */
  slide = 0;
  magnet = 0;
  kite = 0;
  chase = 0;
  safe = 0;
  shield = false;
  coins = 0;
  speed = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private random!: () => number;
  private velocity = 0;
  private before: Lane = 0;
  private slideNext = false;
  private leftover = 0;
  private region = 0;

  constructor(day: DayKey, seed = newSeed()) {
    super(day);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.random = createRandom(seed);
    this.street = startStreet();
    Object.assign(this, { x: 0, y: 0, z: 0, lane: 0, before: 0, slide: 0, magnet: 0, kite: 0, chase: 3, safe: 0, shield: false, coins: 0, speed: speedAt(0), velocity: 0, slideNext: false, leftover: 0, region: 0 });
    this.extend();
  }

  private extend() {
    while (this.street.next < this.z + LOOK_AHEAD) addRow(this.street, this.random);
  }

  get score() {
    return Math.floor(this.z) + this.coins * COIN_POINTS;
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "running";
    this.emit({ type: "phase" });
  }

  /** Kahraman seçimine döner. */
  leave() {
    this.prepare(newSeed());
    this.phase = "ready";
    this.emit({ type: "phase" });
  }

  move(move: Move) {
    if (this.phase !== "running") return;
    if (move === "left" || move === "right") {
      const lane = this.lane + (move === "left" ? -1 : 1);
      if (lane < -1 || lane > 1) return;
      this.before = this.lane;
      this.lane = lane as Lane;
      return this.emit({ type: "shift" });
    }
    if (this.kite > 0) return;
    if (move === "up") {
      if (this.y > 0) return;
      this.velocity = (GRAVITY * JUMP_SECONDS) / 2;
      this.y = 0.001;
      this.slide = 0;
      this.slideNext = false;
      return this.emit({ type: "jump" });
    }
    if (this.y > 0) {
      // Havadayken aşağı kaydıran hemen yere iner ve kayar.
      this.velocity = -22;
      this.slideNext = true;
    } else {
      this.slide = SLIDE_SECONDS;
      this.emit({ type: "slide" });
    }
  }

  update(seconds: number) {
    if (this.phase !== "running") return;
    this.leftover += Math.min(seconds, 0.05);
    while (this.leftover >= STEP && this.phase === "running") {
      this.leftover -= STEP;
      this.step();
    }
  }

  private step() {
    for (const key of ["slide", "magnet", "chase", "safe"] as const) this[key] = Math.max(0, this[key] - STEP);
    this.speed += (speedAt(this.z) - this.speed) * STEP * 1.6;
    this.z += this.speed * STEP;
    const target = this.lane * LANE;
    const reach = (LANE / SHIFT_SECONDS) * STEP;
    this.x += Math.max(-reach, Math.min(reach, target - this.x));
    this.rise();
    this.collect();
    const hit = this.street.obstacles.find((obstacle) => hits({ x: this.x, y: this.y, z: this.z, sliding: this.slide > 0 }, obstacle));
    if (hit && this.safe === 0 && this.kite === 0) this.crash(hit);
    if (this.phase !== "running") return;

    const behind = this.z - 8;
    const { street } = this;
    if (street.obstacles[0] && street.obstacles[0].z + street.obstacles[0].length < behind) street.obstacles = street.obstacles.filter(({ z, length }) => z + length >= behind);
    if (street.coins[0]?.z < behind) street.coins = street.coins.filter(({ z }) => z >= behind);
    street.powers = street.powers.filter(({ z }) => z >= behind);
    this.extend();
    if (this.region !== Math.floor(this.z / REGION_LENGTH)) {
      this.region = Math.floor(this.z / REGION_LENGTH);
      this.emit({ type: "region" });
    }
  }

  private rise() {
    if (this.kite > 0) {
      this.kite = Math.max(0, this.kite - STEP);
      this.y += (FLY_HEIGHT - this.y) * STEP * 5;
      this.velocity = 0;
      // İnerken engele düşmesin.
      if (this.kite === 0) this.safe = SAFE_SECONDS;
      return;
    }
    if (this.y === 0) return;
    this.velocity -= GRAVITY * STEP;
    this.y = Math.max(0, this.y + this.velocity * STEP);
    if (this.y > 0) return;
    this.velocity = 0;
    if (this.slideNext) {
      this.slideNext = false;
      this.slide = SLIDE_SECONDS;
      this.emit({ type: "slide" });
    } else this.emit({ type: "land" });
  }

  private collect() {
    const { street } = this;
    const pull = this.magnet > 0;
    let taken = 0;
    street.coins = street.coins.filter((coin) => {
      if (coin.z > this.z + (pull ? 3 : 0.7) || coin.z < this.z - 0.7) return true;
      if (!pull && (Math.abs(coin.lane * LANE - this.x) > 1 || Math.abs(coin.y - this.y - 0.8) > 1.2)) return true;
      taken++;
      return false;
    });
    for (let i = 0; i < taken; i++) {
      this.coins++;
      this.emit({ type: "coin" });
    }
    const at = street.powers.findIndex(({ lane, z }) => Math.abs(z - this.z) < 0.8 && Math.abs(lane * LANE - this.x) < 1 && this.y < 2.4);
    if (at === -1) return;
    const [{ kind }] = street.powers.splice(at, 1);
    if (kind === "magnet") this.magnet = MAGNET_SECONDS;
    if (kind === "shield") this.shield = true;
    if (kind === "kite") {
      this.kite = KITE_SECONDS;
      this.slide = 0;
      // Gökyüzünde şerit değiştiren altın yolu
      let lane: Lane = this.lane;
      for (let i = 0; i < 40; i++) {
        if (i % 10 === 9) lane = LANES[Math.floor(this.random() * 3)];
        street.coins.push({ lane, z: this.z + this.speed * 0.8 + i * this.speed * 0.12, y: FLY_HEIGHT + 0.8 });
      }
    }
    this.emit({ type: "power", kind });
  }

  private crash(hit: Street["obstacles"][number]) {
    const fromSide = (hit.kind === "wall" || hit.kind === "bus") && Math.abs(this.x - this.lane * LANE) > 0.3 && this.lane === hit.lane;
    this.safe = SAFE_SECONDS;
    if (fromSide) this.lane = this.before;
    else this.street.obstacles = this.street.obstacles.filter((obstacle) => obstacle !== hit);
    if (this.shield) {
      this.shield = false;
      return this.emit({ type: "shield" });
    }
    const caught = this.chase > 0 && this.z > 40;
    this.chase = CHASE_SECONDS;
    if (caught) {
      this.phase = "over";
      return this.emit({ type: "phase" });
    }
    this.speed *= 0.5;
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
    return { ...scoreResult(this.score), title: "Terlik Nine yakaladı!", summary: `${formatScore(this.score)} puanla Terlik Nine'den kaçtım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, coins: this.coins };
  }
}
