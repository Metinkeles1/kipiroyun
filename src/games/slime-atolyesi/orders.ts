import { dayNumber, describeDay, type DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";
import { heroes, type Hero } from "../heroes.ts";
import { toColor } from "./gloss.ts";
import { ENOUGH, type Pigment, type Slime } from "./slime.ts";

export const shades: { name: string; pigment: Pigment }[] = [
  { name: "Kırmızı", pigment: [0.7, 0, 0, 0] },
  { name: "Sarı", pigment: [0, 0.7, 0, 0] },
  { name: "Mavi", pigment: [0, 0, 0.7, 0] },
  { name: "Turuncu", pigment: [0.4, 0.4, 0, 0] },
  { name: "Yeşil", pigment: [0, 0.4, 0.4, 0] },
  { name: "Mor", pigment: [0.4, 0, 0.4, 0] },
  { name: "Pembe", pigment: [0.24, 0, 0, 0] },
  { name: "Açık mavi", pigment: [0, 0, 0.24, 0] },
  { name: "Gri", pigment: [0, 0, 0, 0.32] },
];

/** Kıvam çubuğunun bölgeleri. İpucu, çocuğa ne katacağını söyler. */
export const zones = [
  { name: "su gibi", low: 0, high: 0.15 },
  { name: "cıvık", low: 0.15, high: 0.38 },
  { name: "uzayan", low: 0.38, high: 0.64 },
  { name: "koyu", low: 0.64, high: 0.85 },
  { name: "hamur gibi", low: 0.85, high: 1 },
] as const;
export const zoneOf = (firm: number) => zones.findIndex(({ high }) => firm <= high);

export type Order = { hero: Hero; shade: number; zone: number; topping: number | null; foam: boolean };

/** Bölümler: [renk, kıvam, süs, köpük]. Süsler `shelf.ts` içindeki açılma bölümlerinden önce istenmez. */
const plan: [shade: number, zone: number, topping: number | null, foam?: boolean][] = [
  [0, 2, null], [2, 2, 0], [1, 1, 1], [0, 3, 2], [2, 1, 2], [1, 2, null, true], [6, 2, 0], [2, 4, 3], [0, 2, 3, true], [1, 0, 1],
  [4, 2, 2], [3, 2, 4], [5, 2, 0], [4, 1, 3], [3, 4, 1], [5, 3, 4], [7, 2, 2, true], [4, 4, 0], [3, 1, 3], [5, 2, 1, true],
  [6, 1, 3, true], [7, 0, 4], [8, 2, 0], [5, 4, 2], [4, 3, 4, true], [6, 4, 3], [3, 0, 2], [8, 3, 1], [7, 4, 4, true], [5, 0, 0],
];
export const LEVELS = plan.length;

/** Dağ gibi süs istemeyiz; bu kadarı yeter. */
export const TOPPINGS_NEEDED = 8;
const FOAM_NEEDED = 0.35;

export function orderFor(day: DayKey): Order {
  const level = levelOf(day);
  if (level !== null) {
    const [shade, zone, topping, foam = false] = plan[(level - 1) % LEVELS];
    return { hero: heroes[(level * 3) % heroes.length], shade, zone, topping, foam };
  }
  // Günün siparişi yalnızca baştan açık olan malzemeleri ister; hafta sonuna doğru zorlaşır.
  const random = createRandom(dailySeed(day, 910));
  const { weekdayIndex } = describeDay(day);
  const hard = weekdayIndex === 0 || weekdayIndex >= 4;
  return {
    hero: heroes[dayNumber(day) % heroes.length],
    shade: hard ? 3 + Math.floor(random() * 5) : Math.floor(random() * 6),
    zone: hard ? Math.floor(random() * 5) : 1 + Math.floor(random() * 3),
    topping: Math.floor(random() * 2),
    foam: false,
  };
}

export type Checks = { color: boolean; firm: boolean; topping: boolean; foam: boolean };
export type Review = { checks: Checks; /** Rengi tutuyor ama iyice karışmamış */ streaky: boolean; enough: boolean };

const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const CLOSE = 78;

export function review(order: Order, slime: Slime): Review {
  const enough = slime.count >= ENOUGH;
  const goal = toColor(shades[order.shade].pigment);
  const right = far(toColor(slime.mean()), goal) < CLOSE;
  let even = 0;
  if (right) {
    for (let i = 0; i < slime.count; i++) {
      const at = i * 4;
      if (far(toColor([slime.pigment[at], slime.pigment[at + 1], slime.pigment[at + 2], slime.pigment[at + 3]]), goal) < CLOSE * 1.25) even++;
    }
  }
  const mixed = even > slime.count * 0.7;
  const { low, high } = zones[order.zone];
  return {
    enough,
    streaky: enough && right && !mixed,
    checks: {
      color: enough && right && mixed,
      firm: enough && slime.firm >= low && slime.firm <= high,
      topping: order.topping === null || slime.toppings.filter(({ kind }) => kind === order.topping).length >= TOPPINGS_NEEDED,
      foam: !order.foam || slime.foam >= FOAM_NEEDED,
    },
  };
}
