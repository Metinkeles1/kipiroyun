import type { GameMeta } from "../types";

export const kahramaniniYap = {
  slug: "kahramanini-yap",
  name: "Kahramanını Yap",
  title: "Kahramanını Yap: Karakter Yapma Oyunu",
  tagline: "Parçaları seç, kendi kahramanını yap.",
  description:
    "Karakter yapma oyunu: yüzü, gözü, şapkayı, kıyafeti ve kanadı seç, kendi kahramanını yap ve kaydet. 20 hafıza bölümü. Üyelik yok, ücretsiz.",
  category: "egitici",
  tags: ["zeka", "okul-oncesi"],
  aim: "Karttaki kahramanın aynısını yap!",
  levels: 20,
  chapters: ["Aynısını yap", "Aklında tut"],
  cover: "/kapaklar/kahramanini-yap.svg",
  shareImage: "/paylasim/kahramanini-yap.png",
} as const satisfies GameMeta;
