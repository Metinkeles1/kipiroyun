import type { DayKey } from "../../lib/day.ts";
import { dailySeed } from "../../lib/random.ts";
import { newSeed } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { deal, plan, type Card, type Theme } from "./rules.ts";

export type Mode = "solo" | "friend";
export type SessionEvent =
  | { type: "open"; index: number }
  | { type: "match"; cards: [number, number] }
  | { type: "miss"; cards: [number, number] }
  | { type: "close"; cards: number[] }
  | { type: "reset" };
export type SessionStatus = {
  mode: Mode;
  misses: number;
  left: number;
  turn: 0 | 1;
  scores: readonly [number, number];
  started: boolean;
  over: boolean;
};

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly theme: Theme;
  readonly pairs: number;
  cards: Card[];
  /** Açık duran bir veya iki kart */
  open: number[] = [];
  /** Bulunan kartı bulan oyuncu */
  owner = new Map<number, 0 | 1>();
  status: SessionStatus;
  private seed: number;
  private mode: Mode = "solo";
  private misses = 0;
  private turn: 0 | 1 = 0;
  private started = false;

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    const { theme, pairs } = plan(day);
    this.theme = theme;
    this.pairs = pairs;
    this.seed = dailySeed(day, 910);
    const old = (saved ?? {}) as { day?: DayKey; seed?: unknown; mode?: Mode; misses?: unknown; turn?: unknown; owner?: unknown };
    const isOld = old.day === day && Number.isInteger(old.seed);
    if (isOld) this.seed = old.seed as number;
    this.cards = deal(theme, pairs, this.seed);
    if (isOld && Array.isArray(old.owner)) {
      if (old.mode === "friend") this.mode = "friend";
      if (old.turn === 1) this.turn = 1;
      this.misses = Math.max(0, Math.floor(Number(old.misses)) || 0);
      for (const entry of old.owner as unknown[]) {
        if (Array.isArray(entry) && this.cards[entry[0]]) this.owner.set(entry[0], entry[1] === 1 ? 1 : 0);
      }
      this.started = this.misses > 0 || this.owner.size > 0;
    }
    this.status = this.computeStatus();
  }

  flip(index: number) {
    if (!this.cards[index] || this.owner.has(index) || this.status.over) return;
    // Eşleşmeyen iki kart açıkken yeni karta dokunan oyuncu beklemez.
    if (this.open.length === 2) this.close();
    if (this.open.includes(index)) return;
    this.open.push(index);
    this.started = true;
    this.emit({ type: "open", index });
    if (this.open.length < 2) return;
    const [a, b] = this.open;
    if (this.cards[a].pair === this.cards[b].pair) {
      this.open = [];
      this.owner.set(a, this.turn).set(b, this.turn);
      this.emit({ type: "match", cards: [a, b] });
    } else {
      this.misses++;
      this.emit({ type: "miss", cards: [a, b] });
    }
  }

  /** Eşleşmeyen kartları kapatır; iki kişilik oyunda sıra karşıya geçer. */
  close() {
    if (this.open.length < 2) return;
    const cards = this.open;
    this.open = [];
    if (this.mode === "friend") this.turn = this.turn === 0 ? 1 : 0;
    this.emit({ type: "close", cards });
  }

  restart(mode: Mode = this.mode, seed = newSeed()) {
    this.mode = mode;
    this.seed = seed;
    this.cards = deal(this.theme, this.pairs, seed);
    this.open = [];
    this.owner.clear();
    this.misses = 0;
    this.turn = 0;
    this.started = false;
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, seed: this.seed, mode: this.mode, misses: this.misses, turn: this.turn, owner: [...this.owner] };
  }

  get goals(): Goals | null {
    if (this.mode === "friend") return null;
    return { three: Math.ceil(this.pairs * 0.9), two: Math.ceil(this.pairs * 1.7), text: (limit) => `En çok ${limit} yanlış` };
  }

  result(): GameResult | null {
    if (this.mode === "friend" || this.owner.size < this.cards.length) return null;
    return {
      day: this.day,
      title: "Hepsini buldun!",
      score: this.misses,
      scoreLabel: "Yanlış",
      summary: `${this.pairs} çifti ${this.misses} yanlışla buldum`,
      stars: starsFor(this.misses, this.goals!),
    };
  }

  protected computeStatus(): SessionStatus {
    const owners = [...this.owner.values()];
    const blue = owners.filter((side) => side === 1).length / 2;
    return {
      mode: this.mode,
      misses: this.misses,
      left: (this.cards.length - owners.length) / 2,
      turn: this.turn,
      scores: [owners.length / 2 - blue, blue],
      started: this.started,
      over: owners.length === this.cards.length,
    };
  }
}
