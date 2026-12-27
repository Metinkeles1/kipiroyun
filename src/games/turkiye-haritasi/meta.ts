import type { GameMeta } from "../types";

export const turkiyeHaritasi = {
  slug: "turkiye-haritasi",
  name: "Türkiye Haritası",
  title: "Türkiye Haritası Oyunu: 81 İli Bul",
  tagline: "Boyalı il hangisi? 81 ili haritada öğren.",
  description:
    "Haritada boyanan ilin adını bul, adı yazan ili haritada göster. 81 il, 7 bölge ve plakalar oynayarak öğrenilir. Üyelik yok, ücretsiz.",
  category: "egitici",
  tags: ["zeka"],
  aim: "Bu il hangisi?",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1500, 2200, 3000],
  cover: "/kapaklar/turkiye-haritasi.svg",
  shareImage: "/paylasim/turkiye-haritasi.png",
} as const satisfies GameMeta;
