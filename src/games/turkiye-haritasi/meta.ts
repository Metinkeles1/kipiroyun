import type { GameMeta } from "../types";

export const turkiyeHaritasi = {
  slug: "turkiye-haritasi",
  name: "Türkiye Haritası",
  title: "Haritada İl Bulma Oyunu: Türkiye Haritası",
  tagline: "Boyalı il hangisi? 81 ili haritada öğren.",
  description:
    "Haritada bulma oyunu: boyanan ilin adını bul, adı yazan ili haritada göster. 81 il ve 7 bölge oynayarak öğrenilir. Üyelik yok, ücretsiz.",
  category: "egitici",
  tags: ["zeka"],
  aim: "Bu il hangisi?",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1500, 2200, 3000],
  cover: "/kapaklar/turkiye-haritasi.svg",
  shareImage: "/paylasim/turkiye-haritasi.png",
} as const satisfies GameMeta;
