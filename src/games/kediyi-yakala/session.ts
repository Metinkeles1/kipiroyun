import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { createGarden, outcome, play, type Garden, type Outcome, type State } from "./rules.ts";

export type SessionEvent = { type: "plant"; cell: number; from: number } | { type: "gone" } | { type: "reset" };
export type SessionStatus = { outcome: Outcome; planted: number; gone: boolean };

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly garden: Garden;
  state: State;
  status: SessionStatus;
  private moves: number[] = [];
  /** Kaçan kedi bahçeden çıktı mı? Bilgi kutusu bundan sonra açılır. */
  private gone = false;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.garden = createGarden(day);
    this.state = this.garden.start;
    const old = (saved ?? {}) as { day?: DayKey; moves?: unknown };
    if (old.day === day && Array.isArray(old.moves)) for (const cell of old.moves) if (!this.apply(cell)) break;
    this.gone = outcome(this.state) === "escaped";
    this.status = this.computeStatus();
  }

  private apply(cell: number): boolean {
    if (outcome(this.state) !== "playing") return false;
    const next = play(this.state, cell);
    if (!next) return false;
    this.state = next;
    this.moves.push(cell);
    return true;
  }

  plant(cell: number): boolean {
    const from = this.state.cat;
    if (!this.apply(cell)) return false;
    this.emit({ type: "plant", cell, from });
    return true;
  }

  leave() {
    this.gone = true;
    this.emit({ type: "gone" });
  }

  restart() {
    this.state = this.garden.start;
    this.moves = [];
    this.gone = false;
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, moves: this.moves };
  }

  get goals(): Goals {
    const { best } = this.garden;
    return { three: best + 3, two: best + 7, text: (limit) => `En çok ${limit} çalı` };
  }

  result(): GameResult | null {
    if (outcome(this.state) !== "caught") return null;
    const count = this.moves.length;
    return {
      day: this.day,
      title: "Kediyi yakaladın!",
      score: count,
      scoreLabel: "Çalı",
      summary: `kediyi ${count} çalıyla yakaladım`,
      stars: starsFor(count, this.goals),
    };
  }

  protected computeStatus(): SessionStatus {
    return { outcome: outcome(this.state), planted: this.moves.length, gone: this.gone };
  }
}
