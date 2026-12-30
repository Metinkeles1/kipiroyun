import type { DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { formatScore, newSeed, scoreResult } from "../../lib/score.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { provinceOf, provinces } from "../turkiye-haritasi/provinces.ts";
import { along, cities, exits, plateAt, roads, type Exit, type Spot } from "./map.ts";
import { BACK_LIMIT, CRASH_SECONDS, HORN_REACH, ITEM_POINTS, LIST_POINTS, MAX_SECONDS, RIDDLE_POINTS, RIDDLE_SECONDS, SHEEP_POINTS, SIMIT_POINTS, SPEED, STAMP_POINTS, START_SECONDS, TURBO, TURBO_SECONDS, TURBO_SIMITS, TURN_LIMIT, bestTour, chooseList, itemSeconds, riddleIn } from "./rules.ts";

export const STEP = 1 / 60;
const STOP_SECONDS = 1.6;
const SIMIT_GAP = 2.4;
/** Yenen simitlerin yeri bu kadar sonra yeniden dolar. */
const REGROW_SECONDS = 50;
/** Meydanın dönüş kararı bu uzaklıktan sonra verilir; daha yakında geri dönülmez. */
export const JUNCTION = 6;

export type Phase = "ready" | "play" | "stop" | "over";
export type Item = { plate: number; /** Kartın sırası ve rengi */ slot: number; got: boolean; /** İl adı bu ana kadar gizlidir. */ until: number };
export type Simit = Spot & { d: number; eaten: number };
/** Yoldaki koyun sürüsü; `d` yolun `a` ucundan uzaklığıdır. */
export type Flock = Spot & { road: number; d: number; angle: number; born: number; /** Kaçmaya başladığı an */ fled: number };
export type SessionEvent =
  | { type: "phase" | "start" | "tick" | "list" | "turbo" | "horn" | "turn" }
  | { type: "item"; item: Item; points: number; seconds: number; riddle: boolean }
  | { type: "done"; points: number }
  | { type: "reveal"; item: Item }
  | { type: "stamp"; plate: number }
  | { type: "simit"; at: Spot; chain: number }
  | { type: "flee"; flock: Flock; points: number }
  | { type: "crash"; flock: Flock };
export type SessionStatus = { phase: Phase; items: Item[]; /** En son varılan il */ last: number };

const gapOf = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Süreye karşı hatıra turu: araba yolların üstünde gider, oyuncu her meydanda yolunu seçer. */
export class Session extends DailySession<SessionStatus, SessionEvent> {
  /** `angle` 0 iken araba güneye (+z) bakar. */
  car = { x: 0, z: 0, angle: 0, speed: 0 };
  /** Arabanın durduğu veya en son geçtiği il */
  city = 6;
  /** Üstünde gidilen yol; meydanda `null` */
  leg: Exit | null = null;
  /** Yolda alınan uzaklık */
  gone = 0;
  items: Item[] = [];
  simits: Simit[][] = [];
  flocks: Flock[] = [];
  stamps: Set<number>;
  score = 0;
  /** Biten listeler ve alınan hatıralar */
  round = 0;
  found = 0;
  seconds = START_SECONDS;
  /** Turbo için biriken simit */
  fuel = 0;
  turbo = 0;
  dizzy = 0;
  /** Süre ilk hareketle başlar. */
  moved = false;
  age = 0;
  status: SessionStatus;
  private phase: Phase = "ready";
  private last = 0;
  private wish: number | null = null;
  private holding = false;
  private gift = 0;
  private recent: number[] = [];
  private random = createRandom(0);
  private leftover = 0;
  private since = 0;
  private chain = 0;
  private bite = -9;
  private nextFlock = 0;

  constructor(day: DayKey, stamps: Iterable<number> = [], seed = newSeed()) {
    super(day);
    this.stamps = new Set(stamps);
    this.prepare(seed);
    this.status = this.computeStatus();
  }

  private prepare(seed: number) {
    this.random = createRandom(seed);
    Object.assign(this, { score: 0, round: 0, found: 0, seconds: START_SECONDS, fuel: 0, turbo: 0, dizzy: 0, moved: false, age: 0, last: 0, recent: [], leftover: 0, since: 0, chain: 0, bite: -9, nextFlock: 7, wish: null, holding: false, leg: null, gone: 0, flocks: [] });
    const known = provinces.filter(({ tier, plate }) => tier === 0 && exits[plate - 1].length > 2);
    this.city = known[Math.floor(this.random() * known.length)].plate;
    this.car = { ...cities[this.city - 1], angle: 0, speed: 0 };
    this.simits = roads.map(({ path }) => {
      if (this.random() < 0.45) return [];
      const length = exits.flat().find((exit) => exit.path === path)!.length;
      const count = Math.floor((length - 6.5) / SIMIT_GAP) + 1;
      return Array.from({ length: Math.max(0, count) }, (_, i) => {
        const d = length / 2 + (i - (count - 1) / 2) * SIMIT_GAP;
        return { ...along(path, d), d, eaten: -99 };
      });
    });
    this.deal();
  }

  private deal() {
    const plates = chooseList(this.random, this.city, this.round, this.recent);
    const riddle = riddleIn(plates, this.round);
    this.items = plates.map((plate, slot) => ({ plate, slot, got: false, until: plate === riddle ? this.age + RIDDLE_SECONDS : 0 }));
    this.gift = itemSeconds(bestTour(this.city, plates), this.round);
    this.recent = [...this.recent, ...plates].slice(-12);
  }

  start(seed = newSeed()) {
    this.prepare(seed);
    this.phase = "play";
    this.emit({ type: "phase" });
    this.emit({ type: "start" });
    this.emit({ type: "list" });
    this.stamp();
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

  /** İli henüz söylenmeyen hatıra */
  secret({ until, got }: Item) {
    return !got && until > this.age;
  }

  /** Parmağın yönü. Bırakılınca son yön, sıradaki meydan için akılda kalır. */
  steer(x: number, z: number) {
    if (this.phase !== "play") return;
    this.holding = Math.hypot(x, z) > 0.1;
    if (this.holding) this.wish = Math.atan2(x, z);
  }

  /** Dokunulan yere doğru gider. */
  head({ x, z }: Spot) {
    const { car, leg } = this;
    const back = leg && Math.abs(gapOf(car.angle, Math.atan2(x - car.x, z - car.z))) > BACK_LIMIT;
    const from = leg && !back ? cities[leg.to - 1] : car;
    if (Math.hypot(x - from.x, z - from.z) < 1) return;
    this.steer(x - from.x, z - from.z);
    this.holding = false;
  }

  /** Sıradaki (veya durulan) meydan */
  get junction() {
    return this.leg?.to ?? this.city;
  }

  /** Parmağın gösterdiği yola göre meydanda sapılacak yol */
  get choice(): Exit | null {
    const { wish } = this;
    if (wish === null) return null;
    const best = exits[this.junction - 1].reduce((near, exit) => (Math.abs(gapOf(wish, exit.angle)) < Math.abs(gapOf(wish, near.angle)) ? exit : near));
    return Math.abs(gapOf(wish, best.angle)) < TURN_LIMIT ? best : null;
  }

  /** İlerideki sürü: korna zamanı */
  get danger() {
    return this.flocks.find((flock) => !flock.fled && this.before(flock)) ?? null;
  }

  private before({ road, x, z }: Flock) {
    const { car, leg, choice } = this;
    const near = Math.hypot(x - car.x, z - car.z) < HORN_REACH;
    return near && ((leg?.road === road && Math.cos(Math.atan2(x - car.x, z - car.z) - car.angle) > 0) || choice?.road === road);
  }

  horn() {
    if (this.phase !== "play") return;
    this.emit({ type: "horn" });
    for (const flock of this.flocks) if (!flock.fled && this.before(flock)) this.scatter(flock, SHEEP_POINTS);
  }

  private scatter(flock: Flock, points: number) {
    flock.fled = this.age;
    this.score += points;
    this.emit({ type: "flee", flock, points });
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
    if (this.phase === "stop") {
      this.car.speed *= 0.93;
      this.since += STEP;
      if (this.since < STOP_SECONDS) return;
      this.phase = "over";
      this.emit({ type: "phase" });
      return;
    }
    this.drive();
    this.herd();
    for (const item of this.items) if (item.until && !this.secret(item)) {
      item.until = 0;
      if (!item.got) this.emit({ type: "reveal", item });
    }
    if (!this.moved) return;
    const before = this.seconds;
    this.seconds = Math.max(0, before - STEP);
    if (this.seconds > 0) {
      if (before <= 5.01 && Math.ceil(before) !== Math.ceil(this.seconds)) this.emit({ type: "tick" });
      return;
    }
    this.phase = "stop";
    this.wish = null;
    this.emit({ type: "phase" });
  }

  private drive() {
    const { car } = this;
    this.turbo = Math.max(0, this.turbo - STEP);
    this.dizzy = Math.max(0, this.dizzy - STEP);
    if (this.dizzy) {
      car.speed = 0;
      return;
    }
    if (!this.leg) {
      const { choice } = this;
      if (!choice) {
        car.speed *= 0.8;
        return;
      }
      this.depart(choice);
    }
    let leg = this.leg!;
    // Geri çekilen araba yolun ortasında döner.
    if (this.wish !== null && leg.length - this.gone > JUNCTION && this.gone > 1 && Math.abs(gapOf(along(leg.path, this.gone).angle, this.wish)) > BACK_LIMIT) {
      const back = exits[leg.to - 1].find(({ road }) => road === leg.road)!;
      this.city = leg.to;
      this.gone = leg.length - this.gone;
      this.leg = leg = back;
      car.speed *= 0.35;
      if (!this.holding) this.wish = null;
      this.emit({ type: "turn" });
    }
    const top = SPEED * (this.turbo ? TURBO : 1);
    const left = leg.length - this.gone;
    // Yol seçilmediyse meydanda yumuşakça durur, sert dönüşte yavaşlar.
    const next = this.choice;
    const slow = left > 3.5 ? 1 : next ? 1 - (Math.abs(gapOf(car.angle, next.angle)) / Math.PI) * 0.45 : Math.max(0.25, left / 3.5);
    car.speed += (top * slow - car.speed) * (1 - Math.exp(-STEP * 9));
    this.gone += car.speed * STEP;
    if (this.gone >= leg.length) this.arrive(leg);
    else Object.assign(car, along(leg.path, this.gone));
    if (this.leg === leg) this.eat(leg);
  }

  private depart(exit: Exit) {
    this.leg = exit;
    this.gone = 0;
    this.moved = true;
    if (!this.holding) this.wish = null;
  }

  private arrive({ to, length }: Exit) {
    const extra = this.gone - length;
    Object.assign(this.car, cities[to - 1]);
    this.leg = null;
    this.city = to;
    this.last = to;
    this.stamp();
    const item = this.items.find(({ plate, got }) => plate === to && !got);
    if (item) this.take(item);
    const { choice } = this;
    if (choice) {
      this.depart(choice);
      this.gone = extra;
      Object.assign(this.car, along(choice.path, extra));
    } else if (!this.holding) this.wish = null;
  }

  private stamp() {
    if (this.stamps.has(this.city)) return;
    this.stamps.add(this.city);
    this.score += STAMP_POINTS;
    this.emit({ type: "stamp", plate: this.city });
  }

  private take(item: Item) {
    const riddle = this.secret(item);
    const points = ITEM_POINTS + (riddle ? RIDDLE_POINTS : 0);
    item.got = true;
    this.found++;
    this.score += points;
    this.seconds = Math.min(MAX_SECONDS, this.seconds + this.gift);
    this.emit({ type: "item", item, points, seconds: this.gift, riddle });
    if (this.items.some(({ got }) => !got)) return;
    const bonus = LIST_POINTS + Math.min(this.round, 10) * 5;
    this.round++;
    this.score += bonus;
    this.emit({ type: "done", points: bonus });
    this.deal();
    this.emit({ type: "list" });
  }

  private eat(leg: Exit) {
    const forward = roads[leg.road].a !== leg.to;
    const at = forward ? this.gone : leg.length - this.gone;
    for (const simit of this.simits[leg.road]) {
      if (Math.abs(simit.d - at) > 0.6 || this.age - simit.eaten < REGROW_SECONDS) continue;
      simit.eaten = this.age;
      this.chain = this.age - this.bite < 1.5 ? this.chain + 1 : 1;
      this.bite = this.age;
      this.score += SIMIT_POINTS;
      this.emit({ type: "simit", at: simit, chain: this.chain });
      if (this.turbo || ++this.fuel < TURBO_SIMITS) continue;
      this.fuel = 0;
      this.turbo = TURBO_SECONDS;
      this.emit({ type: "turbo" });
    }
  }

  /** Sürüler arabanın yakınındaki yollara çıkar; yol seçimi onlardan da kaçınmaktır. */
  private herd() {
    const { car } = this;
    this.flocks = this.flocks.filter(({ fled, born, x, z }) => (fled ? this.age - fled < 1.6 : this.age - born < 25 && Math.hypot(x - car.x, z - car.z) < 60));
    for (const flock of this.flocks) {
      if (flock.fled || Math.hypot(flock.x - car.x, flock.z - car.z) > 1.7) continue;
      if (this.turbo) {
        this.scatter(flock, SHEEP_POINTS);
        continue;
      }
      flock.fled = this.age;
      this.dizzy = CRASH_SECONDS;
      car.speed = 0;
      this.emit({ type: "crash", flock });
    }
    if (!this.moved || this.age < this.nextFlock) return;
    this.nextFlock = this.age + Math.max(2.2, 5.5 - this.round * 0.4);
    const near = exits[this.junction - 1].flatMap((exit) => [exit, ...exits[exit.to - 1]]).filter(({ road, length }) => length > 11 && road !== this.leg?.road && !this.flocks.some((flock) => flock.road === road));
    if (!near.length) return;
    const { road, length } = near[Math.floor(this.random() * near.length)];
    const d = length * (0.4 + this.random() * 0.2);
    const at = along(roads[road].path, d);
    if (Math.hypot(at.x - car.x, at.z - car.z) > HORN_REACH) this.flocks.push({ ...at, road, d, born: this.age, fled: 0 });
  }

  save() {
    return null;
  }

  get goals() {
    return null;
  }

  result(): GameResult | null {
    if (this.phase !== "over") return null;
    return { ...scoreResult(this.score), title: `${this.found} hatıra topladın!`, summary: `Türkiye Turu’nda ${this.found} hatıra topladım, ${formatScore(this.score)} puan yaptım` };
  }

  protected computeStatus(): SessionStatus {
    return { phase: this.phase, items: this.items, last: this.last };
  }
}

/** Varılan ilin kısa bilgisi */
export const about = (plate: number) => `${provinceOf(plate).name}: ${provinceOf(plate).known}`;
