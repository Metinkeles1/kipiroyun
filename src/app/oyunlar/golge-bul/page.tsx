import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { golgeBul as game } from "@/games/golge-bul/meta";
import { shadowRace } from "@/games/race/info";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Üstteki gölgeye bak ve alttaki dört kahramandan sahibine dokun.",
        "Bazen kahraman görünür, sen onun gölgesini bulursun.",
        "Büyüteç çıkarsa içindeki küçük parçanın kime ait olduğunu bul.",
        "Altıncı sorudan sonra süre başlar. Üç yanlışta oyun biter.",
      ]}
      tips={[
        "Önce kahramanın elindeki eşyaya bak, en kolay ondan tanınır.",
        "Gölge ters dönmüşse ayaklarını ara.",
        "Art arda bildikçe her soru daha çok puan verir.",
        "On doğruda bir eksik canın geri gelir.",
      ]}
      questions={[
        ["Gölge eşleştirme ne işe yarar?", "Çocuk şekillerin dış çizgisine dikkat etmeyi ve dönmüş şekli tanımayı dener."],
        ["Kaç yaş için uygun?", "Okuma bilmek gerekmez. İlk beş soruda süre olmadığı için küçük çocuklar da oynayabilir."],
        [
          "İki kişi oynanır mı?",
          <Link key="yaris" href={shadowRace.path} className="font-bold text-blue underline">Evet, iki kişilik Gölge Yarışı’nı aç</Link>,
        ],
        ["Klavyeyle oynanır mı?", "Evet. 1, 2, 3 ve 4 tuşları dört seçeneği seçer."],
      ]}
    />
  );
}
