import { createDeck, mixAnswers, type RaceQuestion } from "../race/rules.ts";
import { REGIONS, provinces, type Province } from "./provinces.ts";

/** İl düzeyleri sorulan illerin tanınırlığıdır; bolge yalnızca yedi bölgeyi sorar. */
export const MAP_LEVELS = ["kolay", "orta", "zor", "bolge"] as const;
export type MapLevel = (typeof MAP_LEVELS)[number];
/** name: boyalı ilin adı. find: adı yazan ilin numarası. region: boyalı bölgenin adı. Cevap: plaka veya bölge sırası. */
export type MapQuestion = RaceQuestion<number> & { kind: "name" | "find" | "region"; target: number };

export const mapPool = (level: Exclude<MapLevel, "bolge">): Province[] => provinces.filter(({ tier }) => tier <= MAP_LEVELS.indexOf(level));

export function mapDeck(random: () => number, level: MapLevel): MapQuestion[] {
  if (level === "bolge") {
    const all = REGIONS.map((_, i) => i);
    return createDeck(random, all, (target) => ({ id: `bolge-${target}`, kind: "region", target, ...mixAnswers(random, target, all.filter((i) => i !== target)) }));
  }
  const plates = mapPool(level).map(({ plate }) => plate);
  return createDeck(random, plates, (target, index) => ({
    id: String(target),
    kind: index % 2 === 0 ? "name" : "find",
    target,
    ...mixAnswers(random, target, plates.filter((plate) => plate !== target)),
  }));
}
