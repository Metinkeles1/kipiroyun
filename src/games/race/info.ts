import type { CategorySlug } from "../types";

/** İki kişilik yarışların adı ve adresi. Oyun listesinde değildirler; kendi kartları ve sayfaları vardır. */
export type RaceInfo = {
  /** Aynı soruları soran tek kişilik oyun */
  game: "carpim-yolu" | "bayrak-bilmece" | "golge-bul" | "turkiye-haritasi" | "saat-okuma";
  path: string;
  name: string;
  tagline: string;
  /** Ana sayfadaki ortak kartta yazan kısa ad */
  short: string;
  /** Ders sayfaları listesindeki ad */
  guide: string;
  /** public/arama içindeki görselin adı */
  image: string;
  cover: string;
  shareImage: string;
  categories: CategorySlug[];
};

const race = (image: string, info: Omit<RaceInfo, "image" | "cover" | "shareImage">): RaceInfo => ({
  ...info,
  image,
  cover: `/kapaklar/${image}.svg`,
  shareImage: `/paylasim/${image}.png`,
});

export const mathRace = race("carpim-yarisi", {
  game: "carpim-yolu",
  path: "/iki-kisilik-carpim-oyunu",
  name: "Matematik Yarışı",
  tagline: "Toplama, çıkarma, çarpma, bölme: işlemi sen seç!",
  short: "İşlem",
  guide: "İki kişilik matematik oyunu",
  categories: ["egitici", "matematik", "iki-kisilik"],
});

export const flagRace = race("bayrak-yarisi", {
  game: "bayrak-bilmece",
  path: "/iki-kisilik-bayrak-oyunu",
  name: "Bayrak Yarışı",
  tagline: "Bayrakları önce kim tanıyacak?",
  short: "Bayrak",
  guide: "İki kişilik bayrak oyunu",
  categories: ["egitici", "zeka", "iki-kisilik"],
});

export const shadowRace = race("golge-yarisi", {
  game: "golge-bul",
  path: "/iki-kisilik-golge-oyunu",
  name: "Gölge Yarışı",
  tagline: "Gölgenin sahibini önce kim bulacak?",
  short: "Gölge",
  guide: "İki kişilik gölge oyunu",
  categories: ["okul-oncesi", "zeka", "iki-kisilik"],
});

export const mapRace = race("harita-yarisi", {
  game: "turkiye-haritasi",
  path: "/iki-kisilik-harita-oyunu",
  name: "Harita Yarışı",
  tagline: "81 ili haritada önce kim bulacak?",
  short: "Harita",
  guide: "İki kişilik harita oyunu",
  categories: ["egitici", "zeka", "iki-kisilik"],
});

export const clockRace = race("saat-yarisi", {
  game: "saat-okuma",
  path: "/iki-kisilik-saat-oyunu",
  name: "Saat Yarışı",
  tagline: "Saatin kaç olduğunu önce kim okuyacak?",
  short: "Saat",
  guide: "İki kişilik saat oyunu",
  categories: ["egitici", "matematik", "iki-kisilik"],
});

export const races = [mathRace, clockRace, mapRace, flagRace, shadowRace];
