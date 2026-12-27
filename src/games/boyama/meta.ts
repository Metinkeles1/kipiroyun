import type { GameMeta } from "../types";

export const boyama = {
  slug: "boyama",
  name: "Boyama",
  title: "Boyama Oyunu: Resimleri Boya ve Kaydet",
  tagline: "Rengini seç, dokun ve boya.",
  description:
    "Çocuklar için ücretsiz boyama oyunu: balık, kedi, dinozor, roket ve daha fazlası. Dokun, boya, resmini kaydet. Okuma bilmeyenler de oynar.",
  category: "egitici",
  tags: ["okul-oncesi"],
  aim: "Bütün resmi rengârenk boya!",
  levels: 12,
  cover: "/kapaklar/boyama.svg",
  shareImage: "/paylasim/boyama.png",
} as const satisfies GameMeta;
