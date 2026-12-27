import { REGIONS, inRegion, provinceOf, provinces, type Province } from "./provinces.ts";

export const OPTIONS = 4;
/** name: boyalı ilin adı seçilir. find: dört numaralı ilden adı yazan bulunur. region: boyalı bölge seçilir. */
export type Kind = "name" | "find" | "region";
/** options: plaka; bölge sorusunda REGIONS sırası. */
export type Question = { kind: Kind; options: number[]; correct: number };

/** Önce tanınan iller, sonra bütün Türkiye. */
export const tierFor = (index: number) => (index < 10 ? 0 : index < 25 ? 1 : 2);
/** Son bölümde yanlış seçenekler aynı bölgeden gelir. */
export const HARD_FROM = 40;

export const answerName = ({ kind, options, correct }: Question) => (kind === "region" ? REGIONS[options[correct]] : provinceOf(options[correct]).name);

export function createQuestion(random: () => number, index: number, recent: readonly string[]): Question {
  const kind: Kind = index % 5 === 4 ? "region" : index % 2 === 1 ? "find" : "name";
  const pick = <T>(items: T[]) => items.splice(Math.floor(random() * items.length), 1)[0];
  let options: number[];
  if (kind === "region") {
    const all = REGIONS.map((_, i) => i);
    const answer = pick(all.filter((i) => !recent.includes(`bolge-${i}`)));
    const others = all.filter((i) => i !== answer);
    options = [answer, pick(others), pick(others), pick(others)];
  } else {
    const pool = provinces.filter(({ tier }) => tier <= tierFor(index));
    const answer = pick(pool.filter(({ plate }) => !recent.includes(String(plate))));
    const others = (index < HARD_FROM ? pool : inRegion(answer.region)).filter((province: Province) => province !== answer);
    options = [answer, pick(others), pick(others), pick(others)].map(({ plate }) => plate);
  }
  const answer = options[0];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { kind, options, correct: options.indexOf(answer) };
}
