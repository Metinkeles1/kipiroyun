import { marbles } from "./renk-siralama/marbles";

/** Bütün oyunlarda aynı sekiz renk kullanılır. */
export const palette = marbles.map(({ color, mark }) => ({ color, mark }));
export const paletteColors = palette.map(({ color }) => color);

/** Cevap düğmeleri; yeşil ve kırmızı yalnızca doğru ve yanlış içindir. Üstlerinde beyaz yazı okunur. */
export const keyColors = ["#2f6fe0", "#c4570a", "#8a4fd0", "#0b7f8a"] as const;
export const RIGHT = "#238443";
export const WRONG = "#d8343c";

const SCALE = [0, 2, 4, 7, 9];
/** Art arda bildikçe tizleşen nota */
export const streakNote = (streak: number) => 67 + SCALE[(streak - 1) % 5] + 12 * Math.min(1, Math.floor((streak - 1) / 5));
