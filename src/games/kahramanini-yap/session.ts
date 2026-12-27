import type { DayKey } from "../../lib/day.ts";
import { dailySeed } from "../../lib/random.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { SCENES, slots, type Look } from "./parts.ts";
import { PEEK_SECONDS, createTask, isLook, plan, randomLook } from "./rules.ts";

/** copy: örneğin aynısı yapılır. free: çocuk istediği kahramanı yapar. */
export type Mode = "copy" | "free";
export type SessionEvent = { type: "change"; slot: number } | { type: "card" | "done" | "slot" | "reset" };
export type SessionStatus = { mode: Mode; slot: number; moves: number; left: number; look: Look; shown: boolean; done: boolean; active: readonly number[] };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly model: Look;
  readonly active: number[];
  readonly count: number;
  scene: number;
  status: SessionStatus;
  private readonly start: Look;
  private readonly seconds: number;
  private mode: Mode = "copy";
  private copy: Look;
  private free: Look;
  private slot: number;
  private moves = 0;
  /** Örneğin kapanmasına kalan süre */
  private timer: number;

  constructor(day: DayKey, saved: unknown = null, freeLook: unknown = null) {
    super(day);
    const { count, seconds } = plan(day);
    this.count = count;
    this.seconds = seconds;
    const { model, start, active, scene } = createTask(count, dailySeed(day, 640));
    this.model = model;
    this.start = start;
    this.active = active;
    this.scene = scene;
    this.copy = [...start];
    this.free = isLook(freeLook) ? [...freeLook] : [...model];
    this.slot = active[0];
    this.timer = seconds;
    const old = (saved ?? {}) as { day?: DayKey; look?: unknown; moves?: unknown };
    if (old.day === day && isLook(old.look) && old.look.every((option, i) => active.includes(i) || option === model[i])) {
      this.copy = [...old.look];
      this.moves = Math.max(0, Math.floor(Number(old.moves)) || 0);
    }
    this.status = this.computeStatus();
  }

  get look() {
    return this.mode === "free" ? this.free : this.copy;
  }

  pickSlot(slot: number) {
    if (!this.status.active.includes(slot)) return;
    this.slot = slot;
    this.emit({ type: "slot" });
  }

  choose(option: number) {
    const { slot, look } = this;
    if (this.status.done || look[slot] === option || !slots[slot].options[option]) return;
    look[slot] = option;
    if (this.mode === "copy") this.moves++;
    this.emit({ type: "change", slot });
    if (this.status.done) this.emit({ type: "done" });
  }

  /** Süreli bölümlerde örnek bir süre sonra kapanır. */
  update(seconds: number) {
    if (this.mode === "free" || this.seconds === 0 || this.timer === 0 || this.status.done) return;
    this.timer = Math.max(0, this.timer - seconds);
    if (this.timer === 0) this.emit({ type: "card" });
  }

  /** Kapanan örneğe yeniden bakmak bir hamle sayılır. */
  peek() {
    if (this.status.shown || this.mode === "free") return;
    this.moves++;
    this.timer = PEEK_SECONDS;
    this.emit({ type: "card" });
  }

  setMode(mode: Mode) {
    this.mode = mode;
    if (!this.computeStatus().active.includes(this.slot)) this.slot = this.active[0];
    this.emit({ type: "reset" });
  }

  shuffle(random: () => number = Math.random) {
    if (this.mode !== "free") return;
    this.free = randomLook(random);
    this.scene = (this.scene + 1) % SCENES.length;
    this.emit({ type: "reset" });
  }

  restart() {
    this.copy = [...this.start];
    this.moves = 0;
    this.timer = this.seconds;
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, look: this.copy, moves: this.moves };
  }

  get goals(): Goals | null {
    return this.mode === "free" ? null : { three: this.count + 1, two: this.count + 4, text: (limit) => `En çok ${limit} hamle` };
  }

  result(): GameResult | null {
    if (this.mode === "free" || !this.status.done) return null;
    return {
      day: this.day,
      title: "Tıpatıp aynısı!",
      score: this.moves,
      scoreLabel: "Hamle",
      summary: `Kahramanı ${this.moves} hamlede yaptım`,
      stars: starsFor(this.moves, { three: this.count + 1, two: this.count + 4, text: String }),
    };
  }

  protected computeStatus(): SessionStatus {
    const isFree = this.mode === "free";
    const left = this.copy.filter((option, i) => option !== this.model[i]).length;
    const done = !isFree && left === 0;
    return {
      mode: this.mode, slot: this.slot, moves: this.moves, left, look: [...this.look], done,
      shown: done || this.seconds === 0 || this.timer > 0,
      active: isFree ? slots.map((_, i) => i) : this.active,
    };
  }
}
