import { createDeck, mixAnswers, type RaceQuestion } from "../race/rules.ts";
import { countries, type Country } from "./countries.ts";

/** Düzey, sorulan ülkelerin tanınırlığıdır. */
export const FLAG_LEVELS = ["kolay", "orta", "zor"] as const;
export type FlagLevel = (typeof FLAG_LEVELS)[number];
/** name: bayrak görünür, adı seçilir. flag: ad görünür, bayrağı seçilir. */
export type FlagQuestion = RaceQuestion<Country> & { kind: "name" | "flag"; country: Country };

export const flagPool = (level: FlagLevel) => countries.filter(({ tier }) => tier <= FLAG_LEVELS.indexOf(level));

export function flagDeck(random: () => number, level: FlagLevel): FlagQuestion[] {
  const pool = flagPool(level);
  return createDeck(random, pool, (country, index) => ({
    id: country.code,
    country,
    kind: index % 2 === 0 ? "name" : "flag",
    ...mixAnswers(random, country, pool.filter((other) => other !== country)),
  }));
}
