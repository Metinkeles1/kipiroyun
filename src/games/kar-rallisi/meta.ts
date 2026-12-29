import type { GameMeta } from "../types";

export const karRallisi = {
  slug: "kar-rallisi",
  name: "Kar Rallisi",
  title: "Kar Rallisi: 3D Araba Yarışı Oyunu",
  tagline: "Buzda kay, süre bitmeden yetiş!",
  description:
    "3 boyutlu karlı ralli oyunu: donmuş gölde kay, rampadan uç, kardan adamları devir, süre bitmeden kontrol noktasına yetiş. İndirmeden, ücretsiz oyna.",
  category: "3d",
  tags: ["araba", "refleks"],
  aim: "Süre bitmeden kontrol noktasına yetiş!",
  levels: 0,
  milestones: [100, 200, 350, 500, 700, 950, 1250, 1600, 2000, 2500],
  cover: "/kapaklar/kar-rallisi.svg",
  shareImage: "/paylasim/kar-rallisi.png",
} as const satisfies GameMeta;
