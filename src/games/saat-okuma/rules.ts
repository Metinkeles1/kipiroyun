import { shuffle } from "../race/rules.ts";
import { mistakes, timesOf, type Step } from "./time.ts";

/** read: saate bakıp sayıyla yazılışı seçilir. find: okunuşu yazan saat bulunur. */
export type Question = { kind: "read" | "find"; options: number[]; correct: number };

/** Tam saatlerle başlar; yarım, çeyrek ve beşer dakika sırayla eklenir. */
export const stepFor = (index: number): Step => (index < 6 ? 60 : index < 14 ? 30 : index < 26 ? 15 : 5);

export function createQuestion(random: () => number, index: number, recent: readonly number[]): Question {
  const step = stepFor(index);
  const pool = timesOf(step).filter((time) => !recent.includes(time));
  const answer = pool[Math.floor(random() * pool.length)];
  const options = shuffle(random, [answer, ...shuffle(random, mistakes(answer, step)).slice(0, 3)]);
  return { kind: index % 3 === 2 ? "find" : "read", options, correct: options.indexOf(answer) };
}
