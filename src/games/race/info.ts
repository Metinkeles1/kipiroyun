import type { CategorySlug } from "../types";

/** İki kişilik yarışların adı ve adresi. Oyun listesinde değildirler; kendi kartları ve sayfaları vardır. */
export type RaceInfo = {
  /** Aynı soruları soran tek kişilik oyun */
  game: "carpim-yolu" | "bayrak-bilmece" | "golge-bul";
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

export const multiplyRace = race("carpim-yarisi", {
  game: "carpim-yolu",
  path: "/iki-kisilik-carpim-oyunu",
  name: "Çarpım Yarışı",
  tagline: "Çarpım tablosunda kim daha hızlı?",
  short: "Çarpım",
  guide: "İki kişilik çarpım oyunu",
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

export const races = [multiplyRace, flagRace, shadowRace];
