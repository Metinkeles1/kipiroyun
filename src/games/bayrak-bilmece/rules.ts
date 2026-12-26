import { countries, type Country } from "./countries.ts";

export const HEARTS = 3;
export const OPTIONS = 4;
/** name: bayrak görünür, adı seçilir. flag: ad görünür, bayrağı seçilir. */
export type Question = { kind: "name" | "flag"; options: Country[]; correct: number };

/** Önce tanınan bayraklar, sonra bütün dünya. */
export const tierFor = (index: number) => (index < 8 ? 0 : index < 20 ? 1 : 2);

export function createQuestion(random: () => number, index: number, recent: readonly string[]): Question {
  const pool = countries.filter(({ tier }) => tier <= tierFor(index));
  const fresh = pool.filter(({ code }) => !recent.includes(code));
  const answer = fresh[Math.floor(random() * fresh.length)];
  const others = pool.filter((country) => country !== answer);
  const options = [answer];
  while (options.length < OPTIONS) options.push(others.splice(Math.floor(random() * others.length), 1)[0]);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { kind: index % 3 === 2 ? "flag" : "name", options, correct: options.indexOf(answer) };
}
