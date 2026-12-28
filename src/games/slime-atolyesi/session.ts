import type { DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import type { Stars } from "../../lib/stars.ts";
import { orderFor, review, shades, zones, type Checks, type Order } from "./orders.ts";
import { steps, toolOf, toppings, type ToolId } from "./shelf.ts";
import { ENOUGH, MAX, Slime, START_FIRM, type Pigment } from "./slime.ts";

/** order: müşterinin istediği slime yapılır. free: çocuk istediğini yapar ve rafa kaldırır. */
export type Mode = "order" | "free";
export type Jar = { pigment: Pigment; topping: number | null; foam: boolean };
export type SessionEvent = { type: "status" | "reset" | "done" } | { type: "take"; tool: ToolId; x: number; y: number; pointer: number } | { type: "auto"; tool: ToolId };
export type SessionStatus = { mode: Mode; step: number; firm: number; fill: number; checks: Checks; streaky: boolean; enough: boolean; done: boolean };

const NONE: Checks = { color: false, firm: false, topping: false, foam: false };
export const JARS = 7;

export function readJars(value: unknown): Jar[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((jar): jar is Jar => Array.isArray(jar?.pigment) && jar.pigment.length === 4 && jar.pigment.every(Number.isFinite) && (jar.topping === null || toppings[jar.topping] !== undefined))
    .slice(-JARS);
}

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly order: Order;
  readonly slime: Slime;
  /** Rafta duran, daha önce yapılmış slime'lar; en yenisi sonda */
  jars: Jar[];
  status: SessionStatus;
  private mode: Mode = "order";
  private step = 0;
  private done = false;
  /** Teslim edilen slime'ın aldığı yıldız */
  private stars: Stars = 1;
  /** Bu bölüme kadar açılan malzemeler kullanılabilir. */
  private readonly reached: number;

  constructor(day: DayKey, saved: unknown = null, jars: unknown = null, reached = 1, random?: () => number) {
    super(day);
    this.order = orderFor(day);
    this.slime = new Slime(23, 33, random);
    this.jars = readJars(jars);
    this.reached = Math.max(reached, levelOf(day) ?? 1);
    const old = (saved ?? {}) as { day?: DayKey; done?: unknown; stars?: unknown };
    if (old.day === day && old.done === true) {
      this.done = true;
      this.stars = old.stars === 3 || old.stars === 2 ? old.stars : 1;
    }
    this.status = this.computeStatus();
  }

  /** Malzeme kilitliyse açılacağı bölüm, değilse null */
  lockOf(tool: ToolId) {
    const { from = 1 } = toolOf(tool);
    return from > this.reached ? from : null;
  }

  pickStep(step: number) {
    if (!steps[step]) return;
    this.step = step;
    this.emit({ type: "status" });
  }

  /** Malzeme raftan alınır; sahne parmağı izler. */
  take(tool: ToolId, x: number, y: number, pointer: number) {
    if (!this.done && this.lockOf(tool) === null) this.emit({ type: "take", tool, x, y, pointer });
  }

  /** Klavyeyle seçilen malzeme kabın üstünde kendiliğinden biraz dökülür. */
  auto(tool: ToolId) {
    if (!this.done && this.lockOf(tool) === null) this.emit({ type: "auto", tool });
  }

  /** Sahne belli aralıklarla çağırır; ekran yalnızca bir şey değişince yenilenir. */
  refresh() {
    if (JSON.stringify(this.computeStatus()) !== JSON.stringify(this.status)) this.emit({ type: "status" });
  }

  setMode(mode: Mode) {
    this.mode = mode;
    this.clear();
  }

  restart() {
    this.clear();
  }

  /** Slime teslim edilir. Tutmayan her istek bir yıldız götürür, en az bir yıldız kalır. */
  finish() {
    const { checks, enough } = review(this.order, this.slime);
    if (this.done || this.mode === "free" || !enough) return;
    const missed = Object.values(checks).filter((met) => !met).length;
    this.stars = Math.max(1, 3 - missed) as Stars;
    this.done = true;
    this.keep();
    this.emit({ type: "done" });
  }

  /** Serbest oyunda da slime rafa kaldırılabilir. */
  shelve() {
    if (this.mode !== "free" || this.slime.count < ENOUGH) return;
    this.keep();
    this.clear();
  }

  save() {
    return { day: this.day, done: this.done, stars: this.stars };
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (!this.done || this.mode === "free") return null;
    const { hero, shade } = this.order;
    return {
      day: this.day,
      title: this.stars === 3 ? `${hero.name} bayıldı!` : this.stars === 2 ? `${hero.name} beğendi!` : "Slime teslim edildi",
      score: `${shades[shade].name} slime`,
      scoreLabel: "Raftaki yeni kavanoz",
      summary: `${hero.name} için ${shades[shade].name.toLocaleLowerCase("tr")} slime yaptım`,
      stars: this.stars,
      rank: 3 - this.stars,
    };
  }

  private keep() {
    const { slime } = this;
    const counts = toppings.map((_, kind) => slime.toppings.filter((topping) => topping.kind === kind).length);
    const most = Math.max(...counts);
    const pigment = slime.mean().map((value) => Math.round(value * 100) / 100) as unknown as Pigment;
    this.jars = [...this.jars, { pigment, topping: most > 0 ? counts.indexOf(most) : null, foam: slime.foam > 0.35 }].slice(-JARS);
  }

  private clear() {
    this.slime.reset();
    this.done = false;
    this.step = 0;
    this.emit({ type: "reset" });
  }

  protected computeStatus(): SessionStatus {
    const { slime, mode, step, done } = this;
    const { checks, streaky, enough } = slime.count > 0 ? review(this.order, slime) : { checks: NONE, streaky: false, enough: false };
    return {
      mode, step, done, streaky, enough,
      checks: done ? { color: true, firm: true, topping: true, foam: true } : checks,
      firm: slime.count > 0 ? Math.round(slime.firm * 50) / 50 : START_FIRM,
      fill: Math.min(1, Math.round((slime.count / MAX) * 20) / 20),
    };
  }
}

/** Sıradaki işi söyleyen kısa cümle */
export function hintFor({ mode, enough, done, checks, streaky, firm }: SessionStatus, order: Order): string {
  if (mode === "free") return enough ? "Tut, çek, uzat!" : "Şişeyi tut, kabın üstüne getir";
  if (done) return "Kavanoz rafa kondu!";
  if (!enough) return "Tutkalı tut, kabın üstüne getir";
  if (streaky) return "Kaşıkla iyice karıştır";
  if (!checks.color) return `Rengi: ${shades[order.shade].name.toLocaleLowerCase("tr")}`;
  if (!checks.firm) return firm < zones[order.zone].low ? "Koyulaşsın: nişasta kat" : "Cıvıklaşsın: su kat";
  if (!checks.foam) return "Köpük sık, kabarsın";
  if (!checks.topping) return `${toppings[order.topping!].name} serp`;
  return "Harika oldu, teslim et!";
}

