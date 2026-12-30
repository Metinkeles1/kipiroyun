import type { GameMeta } from "../types";

export const oburDelik = {
  slug: "obur-delik",
  name: "Obur Delik",
  title: "Obur Delik: 3D Yutma ve Büyüme Oyunu",
  tagline: "Önce domatesi, sonra binayı yut!",
  description:
    "3 boyutlu delik oyunu: Obur’u mahallede gezdir, domatesten başla, büyüyüp araba ve bina yut. Süre bitmeden mahalleyi bitir. İndirmeden, ücretsiz oyna.",
  category: "3d",
  tags: ["refleks"],
  aim: "Yuttukça büyü, süre bitmeden mahalleyi bitir!",
  levels: 0,
  milestones: [60, 150, 300, 600, 1000, 1800, 3000, 5000, 7500, 11000],
  cover: "/kapaklar/obur-delik.svg",
  shareImage: "/paylasim/obur-delik.png",
} as const satisfies GameMeta;
