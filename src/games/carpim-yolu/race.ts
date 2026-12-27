import { createDeck, type RaceQuestion } from "../race/rules.ts";
import { TABLES, withAnswers, type Table } from "./rules.ts";

export type MultiplyQuestion = RaceQuestion<number> & { a: number; b: number };

/** Karışıkta 1 ile çarpma yoktur, fazla kolaydır. */
export function multiplyDeck(random: () => number, table: Table): MultiplyQuestion[] {
  const numbers = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const pairs = table === null ? TABLES.flatMap((a) => numbers.map((b) => ({ a, b }))) : [1, ...numbers].map((b) => ({ a: table, b }));
  return createDeck(random, pairs, (pair) => ({ id: `${pair.a}×${pair.b}`, ...withAnswers(random, pair) }));
}
