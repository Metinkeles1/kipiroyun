import Link from "next/link";
import { RacePage } from "@/components/RacePage";
import { MultiplyRace } from "@/games/carpim-yolu/MultiplyRace";
import { multiplyRace as race } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Çarpım Tablosu Oyunu: Yarış";
const description =
  "Ekran ikiye bölünür, iki kişi veya iki takım aynı anda çarpım tablosu yarışı yapar. Akıllı tahtada, tablette ve bilgisayarda ücretsiz, üyeliksiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Çarpım Tablosu Oyunu"
      description={description}
      intro="Ekran ikiye bölünür. İki kişi veya iki takım aynı soruları çözer, hedefe önce varan kazanır."
      choose="Çalışacağınız tabloyu seçin."
      play="Doğru sonuca dokunun."
      classTips={[
        "Arkadakiler sonucu söylemesin, parmakla göstersin. Böylece bütün sınıf hesap yapar.",
        "2. sınıfta 2’ler, 5’ler ve 10’larla başlayın. 3 ve 4. sınıfta karışık seçin.",
      ]}
      questions={[
        [
          "Belli bir tabloyu nasıl gönderirim?",
          <>
            Tabloyu seçip “Bu ayarın bağlantısını kopyala”ya basın. Tek kişilik oyunun bağlantıları{" "}
            <Link key="ogretmenler" href="/ogretmenler" className="font-bold text-blue underline">öğretmenler sayfasındadır</Link>.
          </>,
        ],
      ]}
    >
      <MultiplyRace />
    </RacePage>
  );
}
