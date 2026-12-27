import { createDeck, mixAnswers, type RaceQuestion } from "../race/rules.ts";
import { STEPS, mistakes, timesOf } from "./time.ts";

/** Düzey, saatlerin adımıdır; sırası STEPS ile aynıdır. */
export const CLOCK_LEVELS = ["tam", "yarim", "ceyrek", "bes"] as const;
export type ClockLevel = (typeof CLOCK_LEVELS)[number];
export type ClockQuestion = RaceQuestion<number> & { kind: "read" | "find"; time: number };

export const clockPool = (level: ClockLevel) => timesOf(STEPS[CLOCK_LEVELS.indexOf(level)]);

export function clockDeck(random: () => number, level: ClockLevel): ClockQuestion[] {
  const step = STEPS[CLOCK_LEVELS.indexOf(level)];
  return createDeck(random, clockPool(level), (time, index) => ({
    id: String(time),
    time,
    kind: index % 2 === 0 ? "read" : "find",
    ...mixAnswers(random, time, mistakes(time, step)),
  }));
}
