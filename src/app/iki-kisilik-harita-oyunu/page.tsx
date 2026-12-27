import Link from "next/link";
import { RacePage } from "@/components/RacePage";
import { mapRace as race } from "@/games/race/info";
import { MapRace } from "@/games/turkiye-haritasi/MapRace";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Türkiye Haritası Oyunu: İl Yarışı";
const description =
  "Ekran ikiye bölünür, iki kişi veya iki takım Türkiye haritasında illeri ve bölgeleri bulma yarışı yapar. Akıllı tahtada ve tablette ücretsiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Türkiye Haritası Oyunu"
      description={description}
      intro="Ekran ikiye bölünür. İki kişi veya iki takım aynı haritayı görür, hedefe önce varan kazanır."
      choose="Kolay illeri, 81 ili veya yalnızca 7 bölgeyi seçin."
      play="Boyalı ilin adına dokunun; bazı sorularda ilin adı yazar, haritadaki numarasını bulursunuz."
      classTips={[
        "Önce 7 bölgeyle ısının, sonra illere geçin.",
        "Cevabı bulan takım ilin bir komşusunu da söylesin.",
        "Kendi ilinizi ve komşularını yarıştan önce haritada gösterin.",
      ]}
      questions={[
        [
          "Yarıştan önce illere çalışabilir miyiz?",
          <Link key="harita" href="/turkiye-haritasi" className="font-bold text-blue underline">Evet, numaralı ve boş Türkiye haritasını aç, istersen yazdır</Link>,
        ],
        ["Kolayda hangi iller var?", "İstanbul, Ankara, İzmir, Antalya, Van gibi çok tanınan 20 il vardır. Sonraki düzeyde 44, en sonda 81 il sorulur."],
      ]}
    >
      <MapRace />
    </RacePage>
  );
}
