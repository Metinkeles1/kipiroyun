import type { GameMeta } from "../types";

export const mahalleKosusu = {
  slug: "mahalle-kosusu",
  name: "Mahalle Koşusu",
  title: "Mahalle Koşusu: Üç Şeritli Koşu Oyunu",
  tagline: "Terlik Nine peşinde! Kaç, zıpla, kay.",
  description:
    "Kıpır Ekibi'nden kahramanını seç, dolmuşlardan kaç, kasaların üstünden zıpla, çamaşırların altından kay. Sonsuz koşu, üyelik yok, ücretsiz.",
  category: "refleks",
  tags: ["3d"],
  aim: "Terlik Nine'ye yakalanma!",
  levels: 0,
  milestones: [200, 500, 1000, 1800, 2800, 4000, 6000, 8500, 12000, 16000],
  cover: "/kapaklar/mahalle-kosusu.svg",
  shareImage: "/paylasim/mahalle-kosusu.png",
} as const satisfies GameMeta;
