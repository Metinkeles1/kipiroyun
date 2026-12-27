import type { GameMeta } from "../types";

export const hafizaKartlari = {
  slug: "hafiza-kartlari",
  name: "Hafıza Kartları",
  title: "Hafıza Oyunu: Eş Kartları Bul",
  tagline: "Kartları çevir, eşlerini aklında tut.",
  description:
    "Eş kartları bulma oyunu: arkadaşlar, büyük ve küçük harfler, çarpım tablosu. 30 bölüm, tek başına veya iki kişi. Üyelik yok, ücretsiz.",
  category: "zeka",
  tags: ["okul-oncesi", "matematik", "egitici", "iki-kisilik"],
  aim: "Aynı kartları bul!",
  levels: 30,
  chapters: ["Arkadaşlar", "Büyük ve küçük harfler", "Çarpım tablosu"],
  cover: "/kapaklar/hafiza-kartlari.svg",
  shareImage: "/paylasim/hafiza-kartlari.png",
} as const satisfies GameMeta;
