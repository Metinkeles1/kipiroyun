import { RacePage } from "@/components/RacePage";
import { ShadowRace } from "@/games/golge-bul/ShadowRace";
import { shadowRace as race } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Gölge Bulma Oyunu: Gölge Yarışı";
const description =
  "2 kişilik gölge bulma yarışması: ekran ikiye bölünür, iki çocuk gölgenin sahibini arar. Okuma bilmek gerekmez. Okul öncesi için tablette ve akıllı tahtada ücretsiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Gölge Bulma Oyunu"
      description={description}
      intro="İki çocuk veya akıllı tahtada dört takıma kadar herkes aynı gölgeleri görür, hedefe önce varan kazanır."
      choose="Gölgelerin düz mü, dönük mü duracağını seçin."
      play="Gölgenin sahibine dokunun."
      classTips={[
        "Okuma bilmeyen çocuklar da oynar; sorularda yazı yoktur.",
        "Düz gölgelerle başlayın. Dönük gölgeler daha büyük çocuklar içindir.",
      ]}
      questions={[
        ["Kaç yaş için?", "Düz gölgeler okul öncesi çocuklara, dönük gölgeler ilkokul çocuklarına göre hazırlandı."],
        ["Kahramanlar kim?", "Gölgeler sitemizin kendi kahramanları olan Kıpır Ekibi’ne aittir. On kahraman vardır."],
      ]}
    >
      <ShadowRace />
    </RacePage>
  );
}
