import type { GameMeta } from "../types";

export const dortlu = {
  slug: "dortlu",
  name: "Dörtlü",
  title: "Dörtlü: Dört Taşı Yan Yana Getir, İki Kişilik Oyun",
  tagline: "Taşlarını bırak, dördünü yan yana getir.",
  description:
    "Dört taşı yan yana, üst üste veya çapraz diz. Bilgisayara karşı veya aynı telefonda iki kişi oyna. Üyelik yok, ücretsiz.",
  category: "iki-kisilik",
  tags: ["strateji", "zeka"],
  aim: "Dört taşını yan yana getir!",
  levels: 12,
  cover: "/kapaklar/dortlu.svg",
  shareImage: "/paylasim/dortlu.png",
} as const satisfies GameMeta;
