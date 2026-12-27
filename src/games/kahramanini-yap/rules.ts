import { levelOf } from "../../lib/level.ts";
import { describeDay, type DayKey } from "../../lib/day.ts";
import { createRandom } from "../../lib/random.ts";
import { SCENES, slots, type Look } from "./parts.ts";

export const LEVELS = 20;
/** Örneğe yeniden bakılınca kaç saniye açık kalır */
export const PEEK_SECONDS = 3;
const SLOTS_BY_LEVEL = [2, 3, 3, 4, 4, 5, 5, 6, 6, 6];
/** Pazardan başlar. */
const SLOTS_BY_WEEKDAY = [6, 4, 4, 5, 5, 6, 6];

/** count: değiştirilecek yer sayısı. seconds: örneğin açık kaldığı süre; 0 ise hep açıktır. */
export function plan(day: DayKey): { count: number; seconds: number } {
  const level = levelOf(day);
  if (level === null) return { count: SLOTS_BY_WEEKDAY[describeDay(day).weekdayIndex], seconds: 6 };
  const step = (level - 1) % 10;
  return { count: SLOTS_BY_LEVEL[step], seconds: (level - 1) % LEVELS < 10 ? 0 : 3 + SLOTS_BY_LEVEL[step] * 0.7 };
}

export const randomLook = (random: () => number): Look => slots.map(({ options }) => Math.floor(random() * options.length));

/** Örnek kahraman, ondan farklı başlangıç ve oyundaki yerler */
export function createTask(count: number, seed: number) {
  const random = createRandom(seed);
  const model = randomLook(random);
  const order = slots.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const active = order.slice(0, count).sort((a, b) => a - b);
  const start = model.map((option, i) => {
    const size = slots[i].options.length;
    return active.includes(i) ? (option + 1 + Math.floor(random() * (size - 1))) % size : option;
  });
  return { model, start, active, scene: Math.floor(random() * SCENES.length) };
}

export const isLook = (value: unknown): value is Look =>
  Array.isArray(value) && value.length === slots.length && slots.every(({ options }, i) => options[value[i] as number] !== undefined);
