import { bayrakBilmece } from "./bayrak-bilmece/meta";
import { blokYerlestirme } from "./blok-yerlestirme/meta";
import { boyama } from "./boyama/meta";
import { carpimYolu } from "./carpim-yolu/meta";
import { copAdamKralligi } from "./cop-adam-kralligi/meta";
import { dokuzTas } from "./dokuz-tas/meta";
import { dortlu } from "./dortlu/meta";
import { engeldenKac } from "./engelden-kac/meta";
import { gununKelimesi } from "./gunun-kelimesi/meta";
import { gununPisti } from "./gunun-pisti/meta";
import { hafizaKartlari } from "./hafiza-kartlari/meta";
import { kediyiYakala } from "./kediyi-yakala/meta";
import { mangala } from "./mangala/meta";
import { meyveDilimle } from "./meyve-dilimle/meta";
import { otoparktanCik } from "./otoparktan-cik/meta";
import { renkSiralama } from "./renk-siralama/meta";
import { ritimTuslari } from "./ritim-tuslari/meta";
import { sayiBirlestirme } from "./sayi-birlestirme/meta";
import { tepeYolu } from "./tepe-yolu/meta";
import { tirtilKacisi } from "./tirtil-kacisi/meta";
import { tuvaletCanavarlari } from "./tuvalet-canavarlari/meta";
import { zombiYolu } from "./zombi-yolu/meta";
import type { CategorySlug, GameMeta } from "./types";

/** Ana sayfa, kategoriler ve site haritası bu listeden oluşur. Takvim yaprağı her gün sıradakini gösterir. */
export const games: GameMeta[] = [
  carpimYolu,
  kediyiYakala,
  renkSiralama,
  boyama,
  zombiYolu,
  hafizaKartlari,
  tuvaletCanavarlari,
  dortlu,
  bayrakBilmece,
  ritimTuslari,
  meyveDilimle,
  copAdamKralligi,
  tirtilKacisi,
  gununPisti,
  mangala,
  otoparktanCik,
  gununKelimesi,
  tepeYolu,
  blokYerlestirme,
  engeldenKac,
  dokuzTas,
  sayiBirlestirme,
];

export const categories: Record<CategorySlug, { name: string; title: string; description: string; about?: string }> = {
  egitici: {
    name: "Eğitici",
    title: "Eğitici Oyunlar",
    description: "Çocuklar için ücretsiz eğitici oyunlar: çarpım tablosu, bayraklar, harfler, kelimeler ve boyama. Üyelik yok.",
    about:
      "Okul öncesi için Boyama ve Hafıza Kartları’nın resimli bölümleri okuma bilmeden oynanır. 1. sınıfta büyük ve küçük harf kartları, 2, 3 ve 4. sınıfta Çarpım Yolu iyi bir başlangıçtır. Öğretmen ve veliler, Çarpım Yolu’nda seçtikleri tabloyu bağlantıyla gönderebilir; çocuk üye olmadan doğrudan o tabloyu oynar.",
  },
  "iki-kisilik": {
    name: "İki Kişilik",
    title: "İki Kişilik Oyunlar",
    description: "Aynı telefonda sırayla oynanan ücretsiz iki kişilik oyunlar: Dörtlü, Mangala, Dokuz Taş ve Hafıza Kartları.",
    about:
      "Oyunu aç, “İki kişi oyna” düğmesine bas ve telefonu aranıza koy. Sıra sende mi, arkadaşında mı ekranda yazar. İnternetten yabancı biriyle oynanmaz, sohbet yoktur. Arkadaşın yoksa Dörtlü, Mangala ve Dokuz Taş’ta bilgisayara karşı oynayabilirsin.",
  },
  zeka: {
    name: "Zekâ",
    title: "Zekâ Oyunları",
    description: "Hafızayı, dikkati ve plan yapmayı çalıştıran ücretsiz zekâ oyunları. Her gün yeni bölüm, üyelik yok.",
    about:
      "Hafızan için eş kartları bul, dikkatin için bayrakları ayırt et, birkaç hamle sonrasını düşünmek için kedinin yolunu kapat. Bölümlü oyunlar kolay başlar, ilerledikçe zorlaşır.",
  },
  bulmaca: {
    name: "Bulmaca",
    title: "Bulmaca Oyunları",
    description: "Telefonda üye olmadan oynanan, her gün yenilenen ücretsiz bulmaca oyunları.",
  },
  strateji: {
    name: "Strateji",
    title: "Strateji Oyunları",
    description: "Ücretsiz strateji oyunları: ordu kurup kale yıkma savaşı, bilgisayara karşı veya iki kişilik masa oyunları.",
  },
  kelime: {
    name: "Kelime",
    title: "Kelime Oyunları",
    description: "Her gün yeni bir Türkçe kelimeyle oynanan ücretsiz kelime oyunları.",
  },
  refleks: {
    name: "Refleks",
    title: "Refleks Oyunları",
    description: "Tek dokunuşla oynanan, her gün yeni parkurlu ücretsiz refleks oyunları.",
  },
  araba: {
    name: "Araba",
    title: "Araba Oyunları",
    description: "Telefonda indirmeden oynanan ücretsiz araba oyunları: her gün yeni pist, yeni otopark, yeni yol.",
  },
  muzik: {
    name: "Müzik",
    title: "Müzik Oyunları",
    description: "Telefonda indirmeden oynanan ücretsiz müzik ve ritim oyunları: tuşlara dokun, ezgiyi kendin çal.",
  },
};

/** Kendi türü veya etiketi bu kategori olan oyunlar; kendi türündekiler öndedir. */
export const gamesIn = (slug: CategorySlug) => [
  ...games.filter((game) => game.category === slug),
  ...games.filter((game) => game.category !== slug && game.tags?.includes(slug)),
];

export const categorySlugs = (Object.keys(categories) as CategorySlug[]).filter((slug) =>
  gamesIn(slug).length > 0,
);

export const gamePath = (game: GameMeta) => `/oyunlar/${game.slug}`;
export const categoryPath = (slug: CategorySlug) => `/kategori/${slug}`;
