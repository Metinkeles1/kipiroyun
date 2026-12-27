import { heroes, type Hero } from "../heroes.ts";
import { createDeck, mixAnswers, type RaceQuestion } from "../race/rules.ts";

export const SHADOW_LEVELS = ["duz", "donuk"] as const;
export type ShadowLevel = (typeof SHADOW_LEVELS)[number];
export type ShadowQuestion = RaceQuestion<Hero> & { hero: Hero; /** Gölgenin dönüşü, derece */ turn: number };

const TURNS = [-90, 90, 180, 45, -45];

export const shadowDeck = (random: () => number, level: ShadowLevel): ShadowQuestion[] =>
  createDeck(random, heroes, (hero) => ({
    id: hero.id,
    hero,
    turn: level === "duz" ? 0 : TURNS[Math.floor(random() * TURNS.length)],
    ...mixAnswers(random, hero, heroes.filter((other) => other !== hero)),
  }));
