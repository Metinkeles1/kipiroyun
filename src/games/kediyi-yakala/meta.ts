import type { GameMeta } from "../types";

export const kediyiYakala = {
  slug: "kediyi-yakala",
  name: "Kediyi Yakala",
  title: "Kediyi Yakala: Kedi Kapatma Bulmacası",
  tagline: "Çalıları dik, kedinin yolunu kapat.",
  description:
    "Yaramaz kedi bahçeden kaçmak istiyor. Her turda bir çalı dik, yolunu kapat. 30 bölüm ve her gün yeni bahçe. Üyelik yok, ücretsiz.",
  category: "zeka",
  tags: ["bulmaca"],
  aim: "Kedi kaçmadan yolunu kapat!",
  levels: 30,
  cover: "/kapaklar/kediyi-yakala.svg",
  shareImage: "/paylasim/kediyi-yakala.png",
} as const satisfies GameMeta;
