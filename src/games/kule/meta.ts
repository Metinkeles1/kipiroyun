import type { GameMeta } from "../types";

export const kule = {
  slug: "kule",
  name: "Kule",
  title: "Kule: 3D Kule Yapma Oyunu",
  tagline: "Odaları üst üste diz, göğe çık!",
  description: "3 boyutlu kule yapma oyunu: vinçte sallanan odayı tam zamanında bırak, yatak odasını, mutfağı ve garajı üst üste diz. İndirmeden, ücretsiz oyna.",
  category: "3d",
  tags: ["refleks"],
  aim: "Odayı tam zamanında bırak, en yüksek kuleyi yap!",
  levels: 0,
  milestones: [30, 60, 120, 200, 300, 450, 650, 900, 1250, 1700],
  cover: "/kapaklar/kule.svg",
  shareImage: "/paylasim/kule.png",
} as const satisfies GameMeta;
