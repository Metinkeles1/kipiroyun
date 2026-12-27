import Link from "next/link";
import { RacePage } from "@/components/RacePage";
import { FlagRace } from "@/games/bayrak-bilmece/FlagRace";
import { countries } from "@/games/bayrak-bilmece/countries";
import { flagRace as race } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Bayrak Oyunu: Ülke Bilme Yarışması";
const description =
  "2 kişilik bayrak bilme yarışması: ekran ikiye bölünür, iki takım ülke bayraklarını tanır. Üç düzey var. Akıllı tahtada, tablette ve bilgisayarda ücretsiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Bayrak Oyunu"
      description={description}
      intro="İki kişi veya akıllı tahtada dört takıma kadar herkes aynı bayrakları görür, hedefe önce varan kazanır."
      choose="Düzeyi seçin: kolayda çok tanınan ülkeler, zorda listedeki bütün ülkeler vardır."
      play="Bayrağın ülkesine dokunun; bazı sorularda ülkenin adı yazar, bayrağını bulursunuz."
      classTips={[
        "Cevabı bulan takım ülkenin yerini haritada göstersin.",
        "Kolayla başlayın. Sınıf bayrakları tanıdıkça orta ve zora geçin.",
      ]}
      questions={[
        ["Kaç bayrak var?", `Zor düzeyde ${countries.length} ülkenin bayrağı sorulur. Bir ülke, bütün ülkeler sorulmadan yeni soru olarak yinelenmez.`],
        [
          "Yarıştan önce bayraklara çalışabilir miyiz?",
          <Link key="liste" href="/ulke-bayraklari" className="font-bold text-blue underline">Evet, bayraklar ve başkentler listede</Link>,
        ],
      ]}
    >
      <FlagRace />
    </RacePage>
  );
}
