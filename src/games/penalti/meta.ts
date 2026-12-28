import type { GameMeta } from "../types";

export const penalti = {
  slug: "penalti",
  name: "Penaltı",
  title: "Penaltı Oyunu: 3D Penaltı Atışı",
  tagline: "Kaydır, falso ver, golü at!",
  description:
    "3 boyutlu penaltı oyunu: topu parmağınla kaydır, falso ver, barajı aş, kaleciyi geç. Telefonda indirmeden, üye olmadan, ücretsiz oyna.",
  category: "3d",
  tags: ["refleks"],
  aim: "Üç kez kaçırmadan gol at!",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 700, 1000, 1400, 1900, 2500],
  cover: "/kapaklar/penalti.svg",
  shareImage: "/paylasim/penalti.png",
} as const satisfies GameMeta;
