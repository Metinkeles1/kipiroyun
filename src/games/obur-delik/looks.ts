import type { Pick } from "@/lib/picks";

/** `lip` dudağın iki rengi, `inside` ağzın içi, `deep` dibi */
export type Look = Pick & { lip: string; dots: string; inside: string; deep: string };
export const LOOK_KEY = "obur-delik:look";

/** Obur'un renkleri yalnızca görünüştür, hepsi aynı hızda büyür. */
export const looks: readonly Look[] = [
  { id: "mor", name: "Mor Obur", stars: 0, lip: "#8b4dff", dots: "#a979ff", inside: "#ff5f9e", deep: "#2b0f45" },
  { id: "nane", name: "Nane", stars: 0, lip: "#12b8a0", dots: "#5fe3cc", inside: "#ff7a6b", deep: "#0c2f45" },
  { id: "corek", name: "Çörek", stars: 20, lip: "#ff7fb6", dots: "#fff3a0", inside: "#e8a05a", deep: "#4a2412" },
  { id: "karpuz", name: "Karpuz", stars: 50, lip: "#2f9e4d", dots: "#9be87a", inside: "#ff4d5a", deep: "#5a0d1c" },
  { id: "lav", name: "Lav", stars: 90, lip: "#3a2a3f", dots: "#ff7a1a", inside: "#ffc21f", deep: "#a51c0c" },
  { id: "galaksi", name: "Galaksi", stars: 150, lip: "#2a2f7f", dots: "#ffe27a", inside: "#7d5cff", deep: "#070a2c" },
];
