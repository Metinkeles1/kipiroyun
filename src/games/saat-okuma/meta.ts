import type { GameMeta } from "../types";

export const saatOkuma = {
  slug: "saat-okuma",
  name: "Saat Kaç?",
  title: "Saat Okuma Oyunu: Analog Saat, 1, 2 ve 3. Sınıf",
  tagline: "Kollara bak, saati oku.",
  description:
    "Analog saati oynayarak öğren: önce tam ve yarım saatler, sonra çeyrekler ve beşer dakikalar. 1, 2 ve 3. sınıf için ücretsiz, üyelik yok.",
  category: "egitici",
  tags: ["matematik"],
  aim: "Bu saat kaçı gösteriyor?",
  levels: 0,
  milestones: [50, 100, 200, 350, 500, 750, 1000, 1500, 2200, 3000],
  cover: "/kapaklar/saat-okuma.svg",
  shareImage: "/paylasim/saat-okuma.png",
} as const satisfies GameMeta;
