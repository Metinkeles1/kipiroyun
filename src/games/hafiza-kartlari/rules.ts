import { dayNumber, describeDay, type DayKey } from "../../lib/day.ts";
import { levelOf } from "../../lib/level.ts";
import { createRandom } from "../../lib/random.ts";

export const LEVELS = 30;
export const THEMES = ["arkadas", "harf", "carpim"] as const;
export type Theme = (typeof THEMES)[number];
/** Aynı pair değerini taşıyan iki kart eştir. text boşsa kartta arkadaş resmi vardır. */
export type Card = { pair: number; text: string };

const PAIRS_BY_LEVEL = [3, 4, 4, 6, 6, 8, 8, 10, 10, 12];
/** Pazardan başlar. */
const PAIRS_BY_WEEKDAY = [12, 6, 6, 8, 8, 10, 10];
const LETTERS = ["Aa", "Bb", "Cc", "Çç", "Dd", "Ee", "Ff", "Gg", "Ğğ", "Hh", "Iı", "İi", "Jj", "Kk", "Ll", "Mm", "Nn", "Rr", "Şş", "Tt", "Üü", "Yy"];
/** Arkadaş resmi sayısı */
export const PICTURES = 16;

export function plan(day: DayKey): { theme: Theme; pairs: number } {
  const level = levelOf(day);
  if (level === null) {
    return { theme: THEMES[dayNumber(day) % THEMES.length], pairs: PAIRS_BY_WEEKDAY[describeDay(day).weekdayIndex] };
  }
  const index = (level - 1) % LEVELS;
  return { theme: THEMES[Math.floor(index / 10)], pairs: PAIRS_BY_LEVEL[index % 10] };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function deal(theme: Theme, pairs: number, seed: number): Card[] {
  const random = createRandom(seed);
  if (theme === "arkadas") {
    const pictures = shuffle(Array.from({ length: PICTURES }, (_, i) => i), random).slice(0, pairs);
    return shuffle(pictures.flatMap((pair) => [{ pair, text: "" }, { pair, text: "" }]), random);
  }
  if (theme === "harf") {
    const letters = shuffle([...LETTERS], random).slice(0, pairs);
    return shuffle(letters.flatMap((both, pair) => [...both].map((text) => ({ pair, text }))), random);
  }
  // Aynı sonuçlu iki soru aynı masaya gelmez.
  const all = Array.from({ length: 64 }, (_, i) => [2 + (i % 8), 2 + Math.floor(i / 8)]);
  const byResult = new Map(shuffle(all, random).map(([a, b]) => [a * b, `${a}×${b}`]));
  const chosen = shuffle([...byResult], random).slice(0, pairs);
  return shuffle(chosen.flatMap(([result, text]) => [{ pair: result, text }, { pair: result, text: String(result) }]), random);
}

/** Kartların en büyük göründüğü sütun sayısı; son sıra dolu kalır. */
export function columnsFor(count: number, width: number, height: number, ratio = 0.8): number {
  let best = { columns: 1, size: 0 };
  for (let columns = 2; columns <= count; columns++) {
    if (count % columns !== 0) continue;
    const size = Math.min(width / columns, (height / (count / columns)) * ratio);
    if (size > best.size) best = { columns, size };
  }
  return best.columns;
}
