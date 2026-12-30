import { provinces } from "../turkiye-haritasi/provinces.ts";
import { cities } from "./map.ts";

/** Arabanın en yüksek hızı (birim/saniye) */
export const SPEED = 11;
export const START_SECONDS = 30;
export const MAX_SECONDS = 60;
/** Merkeze bu kadar yaklaşınca paket teslim edilir. */
export const ARRIVE = 2.1;
export const SIMIT_POINTS = 1;
export const STAMP_POINTS = 5;

/** Teslimin puanı: uzak il daha çok kazandırır. */
export const deliveryPoints = (length: number) => 10 + Math.floor(length / 8);
/** Yeni paketle gelen süre; oyun ilerledikçe pay azalır. */
export const deliverySeconds = (length: number, done: number) => Math.round(2 + (length / SPEED) * Math.max(0.6, 1.35 - done * 0.03));

/** Önce tanınan ve yakın iller, sonra bütün Türkiye */
export function chooseTarget(random: () => number, from: number, done: number, recent: readonly number[]) {
  const tier = done < 5 ? 0 : done < 12 ? 1 : 2;
  const start = cities[from - 1];
  const options = provinces
    .filter((province) => province.plate !== from && province.tier <= tier && !recent.includes(province.plate))
    .map(({ plate }) => ({ plate, far: Math.hypot(cities[plate - 1].x - start.x, cities[plate - 1].z - start.z) }))
    .sort((a, b) => a.far - b.far);
  const reach = 45 + done * 6;
  const near = options.filter(({ far }) => far > 14 && far < reach);
  const pool = near.length > 2 ? near : options.slice(0, 4);
  return pool[Math.floor(random() * pool.length)].plate;
}

/** “Trabzon’a”, “Rize’ye”: ilin adına yönelme eki getirir. */
export function toward(name: string) {
  const last = [...name.toLocaleLowerCase("tr")].filter((letter) => "aâeıioöuü".includes(letter)).at(-1)!;
  return `${name}’${"aâeıioöuü".includes(name.at(-1)!) ? "y" : ""}${"aâıou".includes(last) ? "a" : "e"}`;
}
