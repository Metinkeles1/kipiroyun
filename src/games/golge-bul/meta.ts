import type { GameMeta } from "../types";

export const golgeBul = {
  slug: "golge-bul",
  name: "Gölge Bul",
  title: "Gölge Bul: Gölge Eşleştirme Oyunu",
  tagline: "Gölgeye bak, kahramanı tanı.",
  description:
    "Çocuklar için gölge eşleştirme oyunu: gölgenin sahibini bul, büyüteçteki parçayı tanı, süre bitmeden cevapla. Üyelik yok, ücretsiz.",
  category: "zeka",
  tags: ["egitici", "okul-oncesi"],
  aim: "Bu gölge kimin?",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1400, 1900, 2500],
  cover: "/kapaklar/golge-bul.svg",
  shareImage: "/paylasim/golge-bul.png",
} as const satisfies GameMeta;
