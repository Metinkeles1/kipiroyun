import type { Look } from "./body";

const SKINS = ["#ffd0a6", "#e6ae7f", "#a9683f"] as const;
const HAIRS = ["#2a1a22", "#5a3218", "#c9772b", "#8a4a1f"] as const;

/** Hazır kişi: verilen rengi giyer, `kind` değişince teni ve saçı değişir. */
export function dressed(kind: number, shirt: string, shorts: string, trim = "#ffffff"): Look {
  return {
    skin: SKINS[kind % SKINS.length], hair: HAIRS[(kind * 3 + Math.floor(kind / 3)) % HAIRS.length], style: (["short", "long", "curly"] as const)[Math.floor(kind * 1.7) % 3],
    shirt, trim, shorts, socks: shirt, shoes: ["#ff4d6a", "#23285c", "#ffd33d"][kind % 3],
  };
}
