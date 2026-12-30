import { provinces } from "../turkiye-haritasi/provinces.ts";
import { trip } from "./map.ts";
import { riddles } from "./souvenirs.ts";

/** Arabanın hızı (birim/saniye) */
export const SPEED = 9.5;
export const TURBO = 1.6;
export const TURBO_SECONDS = 4;
/** Bu kadar simit turboyu çalıştırır. */
export const TURBO_SIMITS = 12;
export const START_SECONDS = 40;
export const MAX_SECONDS = 75;
export const LIST = 3;
export const SIMIT_POINTS = 1;
export const STAMP_POINTS = 5;
export const ITEM_POINTS = 10;
export const LIST_POINTS = 25;
/** Bilmeceyi ipucu açılmadan bulmanın ek puanı */
export const RIDDLE_POINTS = 15;
export const RIDDLE_SECONDS = 18;
export const SHEEP_POINTS = 3;
/** Korna bu kadar ilerideki sürüyü kaçırır. */
export const HORN_REACH = 11;
/** Sürüye çarpan araba bu kadar bekler. */
export const CRASH_SECONDS = 1.2;
/** Meydanda parmağın yönü bir yola en çok bu kadar uzak olabilir (radyan). */
export const TURN_LIMIT = 1.25;
/** Bundan geriye doğru çekilen araba yolda geri döner. */
export const BACK_LIMIT = 2.1;

/** Üç hatırayı en kısa yoldan toplamanın uzunluğu */
export function bestTour(from: number, plates: readonly number[]): number {
  if (!plates.length) return 0;
  return Math.min(...plates.map((plate, i) => trip(from, plate) + bestTour(plate, plates.filter((_, n) => n !== i))));
}

/** Her hatırayla gelen süre; listeler ilerledikçe pay azalır. */
export const itemSeconds = (tour: number, round: number) => Math.round(((tour / SPEED) * Math.max(0.6, 1.85 - round * 0.08)) / LIST) + 1;

/** Önce tanınan ve yakın iller, sonra bütün Türkiye. İller birbirinden ayrı yönlere düşer. */
export function chooseList(random: () => number, from: number, round: number, recent: readonly number[]) {
  const tier = round < 3 ? 0 : round < 6 ? 1 : 2;
  const pick = (list: number[]) => list[Math.floor(random() * list.length)];
  const chosen: number[] = [];
  let reach = 48 + round * 7;
  while (chosen.length < LIST) {
    const options = provinces
      .filter(({ plate, tier: rank }) => rank <= tier && plate !== from && !recent.includes(plate) && !chosen.includes(plate))
      .map(({ plate }) => plate)
      .filter((plate) => trip(from, plate) < reach && trip(from, plate) > 14 && chosen.every((other) => trip(other, plate) > 14 && trip(other, plate) < reach * 1.3));
    if (options.length) chosen.push(pick(options));
    else reach += 10;
  }
  return chosen;
}

/** Üçüncü listeden sonra hatıralardan birinin ili söylenmez. */
export const riddleIn = (plates: readonly number[], round: number) => (round < 2 ? 0 : (plates.find((plate) => riddles.includes(plate)) ?? 0));
