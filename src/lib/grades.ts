import { bayrakBilmece } from "@/games/bayrak-bilmece/meta";
import { boyama } from "@/games/boyama/meta";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { dokuzTas } from "@/games/dokuz-tas/meta";
import { dortlu } from "@/games/dortlu/meta";
import { gununKelimesi } from "@/games/gunun-kelimesi/meta";
import { hafizaKartlari } from "@/games/hafiza-kartlari/meta";
import { kediyiYakala } from "@/games/kediyi-yakala/meta";
import { mangala } from "@/games/mangala/meta";
import { otoparktanCik } from "@/games/otoparktan-cik/meta";
import { renkSiralama } from "@/games/renk-siralama/meta";
import { saatOkuma } from "@/games/saat-okuma/meta";
import { sayiBirlestirme } from "@/games/sayi-birlestirme/meta";
import { tirtilKacisi } from "@/games/tirtil-kacisi/meta";
import { turkiyeHaritasi } from "@/games/turkiye-haritasi/meta";
import type { GameMeta } from "@/games/types";

export type Grade = {
  slug: string;
  name: string;
  description: string;
  intro: string;
  /** Oyun ve bu sınıfta neye yaradığı */
  picks: [game: GameMeta, why: string][];
  plan: string[];
  /** public/arama ve public/paylasim içindeki görselin adı */
  image: string;
};

export const grades: Grade[] = [
  {
    slug: "1-sinif",
    name: "1. Sınıf",
    description: "1. sınıf matematik oyunları ve eğitici oyunlar: 20’ye kadar toplama çıkarma, saat okuma, harf eşleme ve boyama. İndirmeden, üye olmadan.",
    intro:
      "1. sınıfta çocuk harfleri yeni tanır, uzun yazıları okumakta zorlanır. Bu yüzden kuralı bir bakışta anlaşılan, süre baskısı olmayan oyunları seçtik.",
    picks: [
      [hafizaKartlari, "11–20. bölümlerde büyük harfi küçük harfiyle eşler: A ile a, Ğ ile ğ, I ile ı, İ ile i. İlk 10 bölüm yalnızca resimlidir."],
      [carpimYolu, "+ ve − düğmesini açıp 10’a veya 20’ye kadar toplama ve çıkarma çalışır."],
      [saatOkuma, "Tam ve yarım saatlerle başlar; kısa kolun saati gösterdiğini öğrenir."],
      [boyama, "Renk seçip resme dokunur. Kaybetmek yoktur, bitince resmini kaydedebilir."],
      [renkSiralama, "Aynı renkleri bir araya toplar; hamle yapmadan önce düşünmeye alışır. Hamlesini geri alabilir."],
      [tirtilKacisi, "Hangi tırtılın önü açık? Bakıp sırayı bulur, tek dokunuşla oynar."],
    ],
    plan: ["Hafıza Kartları’nda bir harf bölümü bitirsin.", "Bulduğu her çifti sesli okusun.", "Boyama ile bitirsin."],
    image: "okul-oncesi",
  },
  {
    slug: "2-sinif",
    name: "2. Sınıf",
    description: "2. sınıf matematik oyunları ve eğitici oyunlar: 2’ler, 5’ler ve 10’lar çarpım tablosu, saat okuma, sayılar ve dikkat. Üyelik yok.",
    intro:
      "2. sınıfta çarpma işlemiyle tanışılır. Çarpma, aynı sayıyı tekrar tekrar toplamaktır: 4 × 2, dört tane 2 demektir. Kolay tablolarla başlamak çocuğa güven verir.",
    picks: [
      [carpimYolu, "2’ler, 5’ler ve 10’lar ile başlayın. Bilemediği soru birkaç soru sonra yeniden gelir."],
      [sayiBirlestirme, "Aynı sayıları birleştirir, sayının iki katını tekrar tekrar görür: 2, 4, 8, 16, 32."],
      [saatOkuma, "Tam ve yarımdan sonra çeyrek geçiyor ve çeyrek var gelir."],
      [dortlu, "Dört taşı yan yana getirir, aynı anda rakibinin hamlesini de izler."],
      [kediyiYakala, "Kedinin nereye gideceğini tahmin eder ve önünü keser."],
    ],
    plan: ["Çarpım tablosu sayfasından 2’leri birlikte okuyun.", "Çarpım Yolu’nda 2’ler ile bir tur oynasın.", "Yanlış yaptığı soruları kâğıda yazıp bir kez daha çözsün."],
    image: "matematik",
  },
  {
    slug: "3-sinif",
    name: "3. Sınıf",
    description: "3. sınıf matematik oyunları ve eğitici oyunlar: çarpım tablosunun tamamı, saat okuma, ülke bayrakları ve mangala. Üyelik yok.",
    intro:
      "3. sınıfta çarpım tablosunun akıcı bilinmesi bölmeyi ve problemleri kolaylaştırır. En çok takılınan sorular genellikle 6, 7 ve 8’lerdedir; kısa ve sık tekrar en iyi sonucu verir.",
    picks: [
      [carpimYolu, "Tek tek 3’ten 9’a kadar çalışsın, sonra karışık oynasın."],
      [saatOkuma, "İlerledikçe beşer dakikalık saatleri okur: dokuzu yirmi geçiyor."],
      [hafizaKartlari, "21–30. bölümlerde işlemi sonucuyla eşler: 6×7 ile 42."],
      [mangala, "Taş sayar, son taşın nereye düşeceğini önceden hesaplar. Kurallar Türk mangalasıdır."],
      [bayrakBilmece, "Ülkeyi bayrağından tanır, cevaptan sonra başkentini öğrenir."],
      [otoparktanCik, "Kırmızı arabayı çıkarmak için hamleleri sırayla planlar."],
    ],
    plan: ["Zorlandığı bir tabloyu seçsin.", "Çarpım Yolu’nda o tabloyla iki tur oynasın.", "Boş çarpım tablosunda yalnızca o satırı doldursun."],
    image: "matematik",
  },
  {
    slug: "4-sinif",
    name: "4. Sınıf",
    description: "4. sınıf matematik oyunları ve eğitici oyunlar: karışık çarpım tablosu, Türkiye haritası, kelime, başkentler ve mangala. Üyelik yok.",
    intro:
      "4. sınıfta çarpım tablosu uzun çarpma ve bölmede her an gerekir. Burada amaç yeni bir tablo öğrenmek değil, hepsini hızlı ve karışık hatırlamaktır.",
    picks: [
      [carpimYolu, "Karışık seçeneğiyle bütün tablolar arka arkaya gelir."],
      [gununKelimesi, "Beş harfli Türkçe kelimeyi ipuçlarından bulur. Sınıfta herkes aynı gün aynı kelimeyi arar."],
      [turkiyeHaritasi, "81 ili ve 7 bölgeyi haritada bulur, ilin nesiyle tanındığını öğrenir."],
      [bayrakBilmece, "53 ülkenin bayrağını ayırt eder, başkentlerini görür."],
      [dokuzTas, "Hem kendi üçlüsünü kurar hem rakibininkini engeller. Aynı telefonda iki kişi oynanır."],
      [mangala, "Her hamlede sayar ve karşılaştırır; bilgisayara karşı da oynayabilir."],
    ],
    plan: ["Çarpım Yolu’nda karışık bir tur oynasın.", "Günün Kelimesi’ni çözsün.", "Kalan sürede bir arkadaşıyla dokuz taş veya mangala oynasın."],
    image: "egitici",
  },
];

export const gradePath = (grade: Grade) => `/sinif/${grade.slug}`;
