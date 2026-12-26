import type { GameMeta } from "../types";

export const bayrakBilmece = {
  slug: "bayrak-bilmece",
  name: "Bayrak Bilmece",
  title: "Bayrak Bilmece: Ülke Bayrakları Oyunu",
  tagline: "Bayrağı gör, ülkesini bul.",
  description:
    "53 ülkenin bayrağını ve başkentini oynayarak öğren. Bayrağa bak, ülkeyi bul; art arda bildikçe çok puan al. Üyelik yok, ücretsiz.",
  category: "egitici",
  tags: ["zeka"],
  aim: "Bu bayrak hangi ülkenin?",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1500, 2200, 3000],
  cover: "/kapaklar/bayrak-bilmece.svg",
  shareImage: "/paylasim/bayrak-bilmece.png",
} as const satisfies GameMeta;
