import type { GameMeta } from "../types";

export const carpimYolu = {
  slug: "carpim-yolu",
  name: "Çarpım Yolu",
  title: "Çarpım Tablosu Oyunu: Çarpım Yolu",
  tagline: "Doğru cevabın kapısından geç, arabanı hızlandır.",
  description:
    "Çarpım tablosunu arabayla öğren: 2’lerden 10’lara tablonu seç, doğru cevabın kapısından geç. 2, 3 ve 4. sınıf için. Üyelik yok, ücretsiz.",
  category: "egitici",
  tags: ["matematik"],
  aim: "Doğru cevabın kapısından geç!",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1500, 2200, 3000],
  cover: "/kapaklar/carpim-yolu.svg",
  shareImage: "/paylasim/carpim-yolu.png",
} as const satisfies GameMeta;
