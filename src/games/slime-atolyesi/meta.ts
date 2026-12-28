import type { GameMeta } from "../types";

export const slimeAtolyesi = {
  slug: "slime-atolyesi",
  name: "Slime Atölyesi",
  title: "Slime Yapma Oyunu: Kendi Slime’ını Yap",
  tagline: "Karıştır, renklendir, uzat!",
  description:
    "Ücretsiz slime yapma oyunu: tutkalı dök, renkleri karıştır, sim ve süs serp, slime’ı parmağınla çekip uzat. 30 sipariş ve serbest oyun. Üyelik yok.",
  category: "egitici",
  tags: ["okul-oncesi"],
  aim: "Müşterinin istediği slime’ı yap!",
  levels: 30,
  chapters: ["İlk slime’lar", "Renk karıştır", "Slime ustası"],
  cover: "/kapaklar/slime-atolyesi.svg",
  shareImage: "/paylasim/slime-atolyesi.png",
} as const satisfies GameMeta;
