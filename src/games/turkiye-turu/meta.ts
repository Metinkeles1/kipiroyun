import type { GameMeta } from "../types";

export const turkiyeTuru = {
  slug: "turkiye-turu",
  name: "Türkiye Turu",
  title: "Türkiye Turu: 3D Araba ile İl İl Gezme Oyunu",
  tagline: "Hatıraları topla, 81 ili gez!",
  description: "3 boyutlu Türkiye haritasında araba sür: yolunu seç, Rize’den çay, Gaziantep’ten baklava al, 81 ilin damgasını topla. İndirmeden, ücretsiz oyna.",
  category: "3d",
  tags: ["araba", "egitici"],
  aim: "Listedeki üç hatırayı süre bitmeden topla!",
  levels: 0,
  milestones: [100, 250, 450, 700, 1000, 1400, 2000, 2800, 3800, 5000],
  cover: "/kapaklar/turkiye-turu.svg",
  shareImage: "/paylasim/turkiye-turu.png",
} as const satisfies GameMeta;
