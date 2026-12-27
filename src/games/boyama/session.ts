import { dayNumber, type DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { paints, pictures, type Picture } from "./pictures.ts";

export type SessionEvent = { type: "paint"; region: number } | { type: "tool" } | { type: "reset" } | { type: "done" };
export type SessionStatus = { paint: number; left: number; started: boolean; done: boolean };

export const pictureFor = (day: DayKey, album: readonly Picture[] = pictures): Picture => album[((levelOf(day) ?? dayNumber(day)) - 1) % album.length];

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly picture: Picture;
  /** Her parçanın boyası; boyanmamışsa -1. */
  fills: number[];
  status: SessionStatus;
  private paint = 0;
  private done = false;
  private past: { region: number; before: number }[] = [];

  constructor(day: DayKey, saved: unknown = null, album: readonly Picture[] = pictures) {
    super(day);
    this.picture = pictureFor(day, album);
    this.fills = this.picture.regions.map(() => -1);
    const old = (saved ?? {}) as { day?: DayKey; fills?: unknown; done?: unknown };
    if (old.day === day && Array.isArray(old.fills)) {
      this.fills = this.fills.map((empty, i) => (paints[(old.fills as number[])[i]] ? (old.fills as number[])[i] : empty));
      this.done = old.done === true && !this.fills.includes(-1);
    }
    this.status = this.computeStatus();
  }

  choose(paint: number) {
    if (!paints[paint]) return;
    this.paint = paint;
    this.emit({ type: "tool" });
  }

  fill(region: number) {
    if (this.done || this.fills[region] === undefined || this.fills[region] === this.paint) return;
    this.past.push({ region, before: this.fills[region] });
    this.fills[region] = this.paint;
    this.emit({ type: "paint", region });
  }

  undo() {
    const last = this.past.pop();
    if (!last || this.done) return;
    this.fills[last.region] = last.before;
    this.emit({ type: "reset" });
  }

  get canUndo() {
    return this.past.length > 0 && !this.done;
  }

  /** Bütün parçalar boyanınca çocuk "Bitti!" düğmesine basar; o zamana kadar renk değiştirebilir. */
  finish() {
    if (this.done || this.fills.includes(-1)) return;
    this.done = true;
    this.emit({ type: "done" });
  }

  restart() {
    this.fills = this.fills.map(() => -1);
    this.past = [];
    this.done = false;
    this.emit({ type: "reset" });
  }

  save() {
    return { day: this.day, fills: this.fills, done: this.done };
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (!this.done) return null;
    return {
      day: this.day,
      title: "Harika boyadın!",
      score: this.picture.name,
      scoreLabel: "Resim",
      summary: `${this.picture.name} resmini boyadım`,
      stars: 3,
    };
  }

  protected computeStatus(): SessionStatus {
    const left = this.fills.filter((paint) => paint === -1).length;
    return { paint: this.paint, left, started: left < this.fills.length, done: this.done };
  }
}
