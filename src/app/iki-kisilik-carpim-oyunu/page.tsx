import Link from "next/link";
import { RacePage } from "@/components/RacePage";
import { MathRace } from "@/games/carpim-yolu/MathRace";
import { mathRace as race } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Matematik Oyunu, Çarpım Tablosu Yarışması";
const description =
  "2 kişilik matematik yarışması: toplama, çıkarma, çarpma, bölme. Birini veya birkaçını seç, iki takım aynı anda yarışsın. Akıllı tahtada ücretsiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Matematik Oyunu"
      description={description}
      intro="Çarpım tablosu ve dört işlem yarışması. İki kişi veya akıllı tahtada dört takıma kadar herkes aynı soruları çözer, hedefe önce varan kazanır."
      choose="İşlemi seçin: yalnızca toplama, toplama ve çarpma birlikte veya dört işlem karışık. Çarpma ve bölmede tabloyu, toplama ve çıkarmada en büyük sayıyı belirleyin."
      play="Doğru sonuca dokunun."
      classTips={[
        "Arkadakiler sonucu söylemesin, parmakla göstersin. Böylece bütün sınıf hesap yapar.",
        "1. sınıfta 20’ye kadar toplama ve çıkarma, 2. sınıfta 100’e kadar toplama ile 2’ler, 5’ler ve 10’lar uygundur.",
        "3 ve 4. sınıfta çarpma ve bölmeyi birlikte açın veya dört işlemi karıştırın.",
      ]}
      questions={[
        ["İki işlemi birlikte seçebilir miyim?", "Evet. İstediğiniz kadar işleme dokunun; örneğin toplama ve çarpma. Seçilen işlemlerden eşit sayıda soru gelir."],
        [
          "Yalnızca seçtiğim soruları nasıl gönderirim?",
          <>
            İşlemi ve tabloyu seçip “Bu ayarın bağlantısını kopyala”ya basın. Tek kişilik oyunun bağlantıları{" "}
            <Link key="ogretmenler" href="/ogretmenler" className="font-bold text-blue underline">öğretmenler sayfasındadır</Link>.
          </>,
        ],
      ]}
    >
      <MathRace />
    </RacePage>
  );
}
