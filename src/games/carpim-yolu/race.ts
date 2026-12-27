import { DECK_SIZE, createDeck, shuffle, type RaceQuestion } from "../race/rules.ts";
import { TABLES, pickSum, sumText, withAnswers, type Level, type Op, type Sum } from "./rules.ts";

export type MathQuestion = RaceQuestion<number> & Sum;

const SAMPLE = 40;

/** Bir işlemin bütün soruları; toplama ve çıkarmada rastgele kırkı. Karışıkta 1 ile çarpma yoktur, fazla kolaydır. */
function topics(random: () => number, op: Op, { table, limit }: Level): Sum[] {
  if (op === "toplama" || op === "cikarma") {
    const sums = new Map<string, Sum>();
    while (sums.size < SAMPLE) {
      const sum = pickSum(random, op, limit);
      sums.set(sumText(sum), sum);
    }
    return [...sums.values()];
  }
  const numbers = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const pairs = table === null ? TABLES.flatMap((a) => numbers.map((b) => ({ a, b }))) : [1, ...numbers].map((b) => ({ a: table, b }));
  return pairs.map(({ a, b }) => (op === "carpma" ? { a, b, op } : { a: a * b, b: a, op }));
}

/** Seçilen işlemler eşit sayıda ve karışık sırayla gelir. */
export function mathDeck(random: () => number, level: Level): MathQuestion[] {
  const decks = level.ops.map((op) => createDeck(random, topics(random, op, level), (sum) => ({ id: sumText(sum), ...withAnswers(random, sum) })));
  return Array.from({ length: DECK_SIZE }, (_, i) => i).flatMap((i) => shuffle(random, decks.map((deck) => deck[i])));
}
