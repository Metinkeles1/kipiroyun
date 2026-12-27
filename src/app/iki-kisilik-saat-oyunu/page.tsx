import { RacePage } from "@/components/RacePage";
import { clockRace as race } from "@/games/race/info";
import { ClockRace } from "@/games/saat-okuma/ClockRace";
import { pageMetadata } from "@/lib/metadata";

const title = "İki Kişilik Saat Okuma Oyunu: Saat Yarışması";
const description =
  "2 kişilik saat okuma yarışması: ekran ikiye bölünür, iki takım analog saati okur. Tam, yarım, çeyrek ve beşer dakika. Akıllı tahtada ücretsiz.";

export const metadata = pageMetadata({ title, description, path: race.path, shareImage: race.shareImage });

export default function Page() {
  return (
    <RacePage
      race={race}
      title={title}
      heading="İki Kişilik Saat Okuma Oyunu"
      description={description}
      intro="İki kişi veya akıllı tahtada dört takıma kadar herkes aynı saatleri okur, hedefe önce varan kazanır."
      choose="Saatleri seçin: tam, yarım, çeyrek veya beşer dakika."
      play="Saatin kaçı gösterdiğine dokunun; bazı sorularda okunuşu yazar, saati bulursunuz."
      classTips={[
        "1. sınıfta tam ve yarım saatler, 2. sınıfta çeyrekler, 3. sınıfta beşer dakikalar uygundur.",
        "Cevabı bulan öğrenci saati sesli okusun: “üçü çeyrek geçiyor”.",
        "Yarıştan önce kısa kolun saati, uzun kolun dakikayı gösterdiğini hatırlatın.",
      ]}
      questions={[
        ["Her düzeyde yalnızca o saatler mi gelir?", "Hayır. Yarım saatlerde tam saatler, çeyreklerde yarımlar da gelir. Böylece önceki konu unutulmaz."],
        ["Kollar neden iki renk?", "Çocuk saat kolunu dakika koluyla karıştırmasın diye. Kısa kırmızı kol saati, uzun mavi kol dakikayı gösterir."],
      ]}
    >
      <ClockRace />
    </RacePage>
  );
}
