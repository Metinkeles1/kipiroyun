import Link from "next/link";
import { RacePage } from "@/components/RacePage";
import { MathRace } from "@/games/carpim-yolu/MathRace";
import { mathRace as race } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Matematik Oyunu: Çarpım Tablosu, Toplama";
const description =
  "İki kişi veya iki takım aynı anda yarışır. Toplama, çıkarma, çarpma, bölme: birini veya birkaçını seç. Akıllı tahtada ücretsiz, üyeliksiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Matematik Oyunu"
      description={description}
      intro="Ekran ikiye bölünür. İki kişi veya iki takım aynı soruları çözer, hedefe önce varan kazanır."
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
