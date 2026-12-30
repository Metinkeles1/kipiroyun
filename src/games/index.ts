import { bayrakBilmece } from "./bayrak-bilmece/meta";
import { blokYerlestirme } from "./blok-yerlestirme/meta";
import { boyama } from "./boyama/meta";
import { carpimYolu } from "./carpim-yolu/meta";
import { copAdamKralligi } from "./cop-adam-kralligi/meta";
import { dokuzTas } from "./dokuz-tas/meta";
import { dortlu } from "./dortlu/meta";
import { engeldenKac } from "./engelden-kac/meta";
import { golgeBul } from "./golge-bul/meta";
import { gununKelimesi } from "./gunun-kelimesi/meta";
import { gununPisti } from "./gunun-pisti/meta";
import { hafizaKartlari } from "./hafiza-kartlari/meta";
import { kahramanBoyama } from "./kahraman-boyama/meta";
import { kahramaniniYap } from "./kahramanini-yap/meta";
import { karRallisi } from "./kar-rallisi/meta";
import { kediyiYakala } from "./kediyi-yakala/meta";
import { kule } from "./kule/meta";
import { mahalleKosusu } from "./mahalle-kosusu/meta";
import { mangala } from "./mangala/meta";
import { meyveDilimle } from "./meyve-dilimle/meta";
import { oburDelik } from "./obur-delik/meta";
import { otoparktanCik } from "./otoparktan-cik/meta";
import { penalti } from "./penalti/meta";
import { renkSiralama } from "./renk-siralama/meta";
import { ritimTuslari } from "./ritim-tuslari/meta";
import { saatOkuma } from "./saat-okuma/meta";
import { sayiBirlestirme } from "./sayi-birlestirme/meta";
import { slimeAtolyesi } from "./slime-atolyesi/meta";
import { tepeYolu } from "./tepe-yolu/meta";
import { tirtilKacisi } from "./tirtil-kacisi/meta";
import { tuvaletCanavarlari } from "./tuvalet-canavarlari/meta";
import { turkiyeHaritasi } from "./turkiye-haritasi/meta";
import { turkiyeTuru } from "./turkiye-turu/meta";
import { zombiYolu } from "./zombi-yolu/meta";
import type { CategorySlug, GameMeta } from "./types";

/** Ana sayfa, kategoriler ve site haritası bu listeden oluşur. Takvim yaprağı her gün sıradakini gösterir. */
export const games: GameMeta[] = [
  turkiyeTuru,
  kule,
  oburDelik,
  karRallisi,
  penalti,
  slimeAtolyesi,
  mahalleKosusu,
  saatOkuma,
  turkiyeHaritasi,
  kahramaniniYap,
  kahramanBoyama,
  golgeBul,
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

export const categories: Record<
  CategorySlug,
  { name: string; title: string; /** Arama sonucunda görünen başlık */ pageTitle: string; description: string; about: string }
> = {
  egitici: {
    name: "Eğitici",
    title: "Eğitici Oyunlar",
    pageTitle: "Eğitici Oyunlar: Okul Öncesi ve İlkokul",
    description: "Çocuklar için ücretsiz eğitici oyunlar: çarpım tablosu, dört işlem, saat okuma, Türkiye haritası, bayraklar ve boyama. Üyelik yok.",
    about:
      "Okul öncesi için Boyama, Kahraman Boyama ve Hafıza Kartları’nın resimli bölümleri okuma bilmeden oynanır. 1. sınıfta büyük ve küçük harf kartları ve saat okuma, 2, 3 ve 4. sınıfta Çarpım Yolu, 4. sınıfta Türkiye Haritası iyi bir başlangıçtır. Öğretmen ve veliler, Çarpım Yolu’nda seçtikleri işlemi ve tabloyu bağlantıyla gönderebilir; çocuk üye olmadan doğrudan o soruları oynar. Matematik, Saat, Harita ve Bayrak Yarışı akıllı tahtada iki, üç veya dört takımla oynanır.",
  },
  "3d": {
    name: "3 Boyutlu",
    title: "3 Boyutlu Oyunlar",
    pageTitle: "3D Oyunlar: İndirmeden Ücretsiz Oyna",
    description: "Telefonda ve bilgisayarda indirmeden oynanan ücretsiz 3 boyutlu oyunlar: Türkiye turu, kule yapma, her şeyi yutan delik, karlı ralli, penaltı atışı, mahallede koşu. Üyelik yok.",
    about:
      "Bu oyunlar tarayıcıda açılır, indirme gerekmez. Türkiye Turu’nda arabayla 81 ili gezersin. Kule’de eşyalı odaları üst üste dizip göğe çıkarsın. Obur Delik’te domatesle başlar, büyüyünce arabaları ve evleri yutarsın. Kar Rallisi’nde buzda kayarak kontrol noktalarına yetişirsin. Penaltı’da topu parmağınla kaydırır, falso verip kaleciyi geçersin. Mahalle Koşusu’nda sokaklarda koşar, engellerden kaçarsın. Telefonun yavaşsa Türkiye Turu, Kule, Obur Delik, Kar Rallisi ve Penaltı görüntüyü kendiliğinden hafifletir.",
  },
  "okul-oncesi": {
    name: "Okul Öncesi",
    title: "Okul Öncesi Oyunlar",
    pageTitle: "Okul Öncesi Oyunlar: Okuma Bilmeden Oyna",
    description: "Okul öncesi çocuklar için ücretsiz oyunlar: boyama, gölge eşleştirme, eş kartları bulma ve müzik. İndirmeden, üye olmadan.",
    about:
      "Bu oyunlar dokunarak oynanır, okuma bilmek gerekmez. Boyama veya Kahraman Boyama ile başlayabilirsiniz: çocuk rengini seçer, resme dokunur, kaybetmek yoktur. Hafıza Kartları’nın ilk 10 bölümünde yalnızca resimler vardır ve ilk bölüm üç çift kartla başlar. Renk Sıralama’da her rengin kendi işareti de bulunur. İlk oyunlarda yanında olmanız kuralları anlamasını kolaylaştırır.",
  },
  matematik: {
    name: "Matematik",
    title: "Matematik Oyunları",
    pageTitle: "Matematik Oyunları: 1, 2, 3 ve 4. Sınıf",
    description: "İlkokul çocukları için ücretsiz matematik oyunları: toplama, çıkarma, çarpma, bölme, saat okuma, sayı birleştirme, mangala.",
    about:
      "Çarpım Yolu’nda 2’lerden 10’lara kadar istediğin tabloyu, istersen toplama, çıkarma ve bölmeyi de seçersin; bilemediğin soru birkaç soru sonra yeniden gelir. Hafıza Kartları’nın son 10 bölümünde işlemi sonucuyla eşlersin. Sayı Birleştirme’de sayılar ikiye katlanarak büyür, Mangala’da taşları sayıp hamleni önceden hesaplarsın. Öğretmenler Çarpım Yolu’nun bağlantısını seçtikleri sorularla sınıfa gönderebilir, Matematik Yarışı’nı akıllı tahtada iki, üç veya dört takımla açabilir.",
  },
  "iki-kisilik": {
    name: "İki Kişilik",
    title: "İki Kişilik Oyunlar",
    pageTitle: "İki Kişilik Oyunlar: Aynı Telefonda Oyna",
    description: "Aynı ekranda oynanan ücretsiz iki kişilik oyunlar: Dörtlü, Mangala, Dokuz Taş, Hafıza Kartları; matematik, saat, harita ve bayrak yarışları.",
    about:
      "Oyunu aç, “İki kişi oyna” düğmesine bas ve telefonu aranıza koy. Sıra sende mi, arkadaşında mı ekranda yazar. Matematik, Saat, Harita, Bayrak ve Gölge Yarışı’nda sıra beklenmez, ikiniz aynı anda oynarsınız. İnternetten yabancı biriyle oynanmaz, sohbet yoktur. Arkadaşın yoksa Dörtlü, Mangala ve Dokuz Taş’ta bilgisayara karşı oynayabilirsin.",
  },
  zeka: {
    name: "Zekâ",
    title: "Zekâ Oyunları",
    pageTitle: "Zekâ Oyunları: Ücretsiz ve Üyeliksiz",
    description: "Hafızayı, dikkati ve plan yapmayı çalıştıran ücretsiz zekâ oyunları. Her gün yeni bölüm, üyelik yok.",
    about:
      "Hafızan için eş kartları bul, gölgesinden kahramanı tanı, dikkatin için bayrakları ayırt et, illeri haritada bul, birkaç hamle sonrasını düşünmek için kedinin yolunu kapat. Bölümlü oyunlar kolay başlar, ilerledikçe zorlaşır.",
  },
  bulmaca: {
    name: "Bulmaca",
    title: "Bulmaca Oyunları",
    pageTitle: "Bulmaca Oyunları: Ücretsiz, İndirmeden Oyna",
    description: "Renk sıralama, blok yerleştirme, sayı birleştirme ve kaçış bulmacaları. Telefonda üye olmadan, indirmeden, ücretsiz oyna.",
    about:
      "Renk Sıralama, Tırtıl Kaçışı ve Kediyi Yakala’da bölümler kolaydan zora gider, her gece yeni bir günlük bulmaca gelir. Blok Yerleştirme ve Sayı Birleştirme’de bölüm yoktur; yer kalana kadar oynar, kendi rekorunu kırarsın. Süre baskısı olmadığı için hamleni rahatça düşünebilirsin.",
  },
  strateji: {
    name: "Strateji",
    title: "Strateji Oyunları",
    pageTitle: "Strateji Oyunları: Mangala, Dokuz Taş, Savaş",
    description: "Ücretsiz strateji oyunları: ordu kurup kale yıkma savaşı, bilgisayara karşı veya iki kişilik masa oyunları.",
    about:
      "Mangala, Dokuz Taş ve Dörtlü’yü bilgisayara karşı ya da aynı telefonda arkadaşınla oynarsın; ilk bölümler yeni başlayanlara göredir. Çöp Adam Krallığı’nda kristal toplar, asker seçer ve 60 bölüm boyunca kaleni savunursun. Bu oyunlarda kan yoktur; yenilen asker yıldız saçarak kaybolur.",
  },
  kelime: {
    name: "Kelime",
    title: "Kelime Oyunları",
    pageTitle: "Kelime Oyunları: Her Gün Yeni Türkçe Kelime",
    description: "Beş harfli gizli Türkçe kelimeyi altı tahminde bul. Her gün herkese aynı yeni kelime. Üye olmadan, ücretsiz oyna.",
    about:
      "Günün Kelimesi’nde her tahminden sonra harflerin doğru yerde olup olmadığını renklerden anlarsın. Türkçe harflerin hepsi klavyededir. Günlük kelimeden sonra 30 bölümle devam edebilir, sonucunu kelimeyi söylemeden paylaşabilirsin.",
  },
  refleks: {
    name: "Refleks",
    title: "Refleks Oyunları",
    pageTitle: "Refleks Oyunları: Tek Dokunuşla Oyna",
    description: "Terlik Nine’den kaç, zıpla, meyve dilimle, canavarlara pompayla vur. Tek dokunuşla oynanan ücretsiz refleks oyunları. İndirmeden, üye olmadan.",
    about:
      "Bu oyunlarda bölüm yoktur: oyun giderek hızlanır, sen de kendi rekorunu geçmeye çalışırsın. Bir tur birkaç dakika sürer, tek parmak yeter. Aştığın her skor hedefi yıldız kazandırır.",
  },
  araba: {
    name: "Araba",
    title: "Araba Oyunları",
    pageTitle: "Araba Oyunları: İndirmeden Ücretsiz Oyna",
    description: "Telefonda indirmeden oynanan ücretsiz araba oyunları: 3 boyutlu karlı ralli, her gün yeni pist, yeni otopark.",
    about:
      "Karda kaymak istersen Kar Rallisi’ni, yarışmak istersen Günün Pisti’ni, tepeleri devrilmeden aşmak istersen Tepe Yolu’nu, düşünmek istersen Otoparktan Çık’ı aç. Zombi Yolu’nda topladığın altınla arabanı güçlendirip her denemede daha uzağa gidersin. Tepe Yolu ve Günün Pisti’nde yeni araçlar gerçek parayla değil, oyunlarda topladığın yıldızlarla açılır.",
  },
  muzik: {
    name: "Müzik",
    title: "Müzik Oyunları",
    pageTitle: "Müzik Oyunları: Piyano ve Ritim",
    description: "Telefonda indirmeden oynanan ücretsiz müzik ve ritim oyunları: tuşlara dokun, ezgiyi kendin çal.",
    about:
      "Ritim Tuşları’nda düşen tuşlara sırayla dokundukça bilinen bir ezgi çalarsın; nota bilmen gerekmez. Şarkıyı kendin seçersin, her turda hız biraz artar. Sesi açarak oynaman önerilir.",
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

/** Arama sonucundaki yazısız kare görsel. scripts/build-search-images.mts üretir. */
export const searchImage = (slug: string) => `/arama/${slug}.png`;
