export const HEARTS = 3;
export const LANES = 3;
export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** null karışık sorudur. */
export type Table = (typeof TABLES)[number] | null;
export type Question = { a: number; b: number; answers: number[]; correct: number };
type Pair = Pick<Question, "a" | "b">;

/** Bağlantıdaki ?tablo=7 gibi değer; tanınmazsa undefined. */
export const parseTable = (value: string | null): Table | undefined =>
  value === "karisik" ? null : TABLES.find((table) => String(table) === value);

/** Kapının arabaya ulaşma süresi. Çocuk hesap yapabilsin diye hiçbir zaman çok kısalmaz. */
export const secondsFor = (solved: number) => Math.max(3.4, 7.5 - solved * 0.07);

function pick(random: () => number, table: Table, solved: number): Pair {
  // Karışık soruda kolay tablolar önce gelir.
  const highest = Math.min(10, 4 + Math.floor(solved / 5));
  const a = table ?? 2 + Math.floor(random() * (highest - 1));
  return { a, b: 1 + Math.floor(random() * 10) };
}

/** Yanlış cevaplar rastgele değildir: komşu çarpımlar ve sık yapılan hatalardır. */
export function withAnswers(random: () => number, { a, b }: Pair): Question {
  const right = a * b;
  const near = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, right + 10, right - 10, right + 1, right + 2, a + b];
  const wrong = [...new Set(near)].filter((value) => value > 0 && value !== right);
  const answers = [right];
  while (answers.length < LANES) answers.push(wrong.splice(Math.floor(random() * Math.min(5, wrong.length)), 1)[0]);
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { a, b, answers, correct: answers.indexOf(right) };
}

/** Aynı soru art arda gelmez. */
export function createQuestion(random: () => number, table: Table, solved: number, last: Pair | null): Question {
  let pair = pick(random, table, solved);
  while (last && pair.a === last.a && pair.b === last.b) pair = pick(random, table, solved);
  return withAnswers(random, pair);
}
