import { heroes } from "../heroes.ts";

export const HEARTS = 3;
export const OPTIONS = 4;
/** shadow: gölge görünür, kahraman seçilir. hero: kahraman görünür, gölge seçilir. piece: büyüteçteki parçanın sahibi seçilir. */
export type Kind = "shadow" | "hero" | "piece";
export type Question = {
  kind: Kind;
  /** heroes sırası */
  options: number[];
  correct: number;
  /** Gölgenin dönüşü, derece */
  turn: number;
  /** Büyütecin ortası; kahraman 100x100 birimdir. */
  spot: readonly [number, number];
  /** Cevap süresi; 0 ise süre yoktur. */
  seconds: number;
};

/** Büyüteçte tek başına tanınabilen yerler, heroes sırasıyla */
export const SPOTS: Record<string, readonly (readonly [number, number])[]> = {
  susam: [[83, 30], [50, 18], [50, 70]],
  demlik: [[50, 38], [80, 62], [50, 20]],
  cekirdek: [[50, 16], [25, 74], [32, 26]],
  pati: [[20, 33], [84, 34], [34, 18]],
  nine: [[83, 26], [50, 14], [50, 40]],
  ruzgar: [[17, 20], [50, 21], [52, 66]],
  vida: [[80, 16], [50, 69], [50, 38]],
  kaptan: [[50, 16], [61, 42], [28, 82]],
  patlak: [[50, 14], [50, 42], [50, 76]],
  alev: [[18, 54], [50, 12], [50, 72]],
};

/** İlk sorular süresizdir; süre 12 saniyeden 4 saniyeye iner. */
export const secondsFor = (index: number) => (index < 5 ? 0 : Math.max(4, 12 - (index - 5) * 0.25));

export function createQuestion(random: () => number, index: number, recent: readonly number[]): Question {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const all = heroes.map((_, i) => i);
  const answer = pick(all.filter((i) => !recent.includes(i)));
  const others = all.filter((i) => i !== answer);
  const options = [answer];
  while (options.length < OPTIONS) options.push(others.splice(Math.floor(random() * others.length), 1)[0]);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const kind: Kind = index < 3 ? "shadow" : (["shadow", "hero", "piece"] as const)[index % 3];
  const turn = kind === "piece" || index < 9 ? 0 : pick([-90, 90, 180, 45, -45]);
  return { kind, options, correct: options.indexOf(answer), turn, spot: pick(SPOTS[heroes[answer].id]), seconds: secondsFor(index) };
}
