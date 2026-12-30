import type { GameMeta } from "../types";

export const turkiyeTuru = {
  slug: "turkiye-turu",
  name: "Türkiye Turu",
  title: "Türkiye Turu: 3D Araba ile İl İl Gezme Oyunu",
  tagline: "Paketi götür, 81 ili gez!",
  description: "3 boyutlu Türkiye haritasında araba sür: paketi istenen ile götür, Truva atını, peribacalarını gör, 81 ilin damgasını topla. İndirmeden, ücretsiz oyna.",
  category: "3d",
  tags: ["araba", "egitici"],
  aim: "Paketi süre bitmeden doğru ile götür!",
  levels: 0,
  milestones: [40, 100, 180, 280, 400, 550, 750, 1000, 1400, 2000],
  cover: "/kapaklar/turkiye-turu.svg",
  shareImage: "/paylasim/turkiye-turu.png",
} as const satisfies GameMeta;
