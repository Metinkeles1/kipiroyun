import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { mapRace } from "@/games/race/info";
import { turkiyeHaritasi as game } from "@/games/turkiye-haritasi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Haritada boyalı ile bak, adını dört seçenekten bul.",
        "Bazı sorularda ilin adı yazar; haritadaki doğru numaraya dokun.",
        "Bazen bir bölge boyanır. Hangi bölge olduğunu seç.",
        "Cevaptan sonra ilin nesiyle tanındığı yazar.",
        "Yanlış cevap bir can götürür. Üç canın var, on doğruda bir can geri gelir.",
      ]}
      tips={[
        "Önce kendi ilini bul, sonra komşularını öğren.",
        "Kıyıları ipucu olarak kullan: üstte Karadeniz, solda Ege, altta Akdeniz vardır.",
        "Konya yüzölçümü en büyük ildir, haritanın ortasında hemen göze çarpar.",
        "Van’ı doğuda, Edirne’yi kuzeybatı köşesinde ara.",
      ]}
      questions={[
        ["Kaç il soruluyor?", "81 ilin hepsi. Önce İstanbul, Ankara, İzmir gibi tanınan iller gelir, ilerledikçe diğerleri eklenir."],
        [
          "Haritayı yazdırabilir miyim?",
          <Link key="harita" href="/turkiye-haritasi" className="font-bold text-blue underline">Evet, numaralı ve boş harita burada</Link>,
        ],
        [
          "İki kişi oynanır mı?",
          <Link key="yaris" href={mapRace.path} className="font-bold text-blue underline">Evet, iki kişilik Harita Yarışı’nı aç</Link>,
        ],
        ["Hangi sınıflar için?", "Bölgeleri ve illeri öğrenen 4. sınıf ve üstü için uygundur. Küçükler tanınan illerle başlayabilir."],
        ["Harita ne kadar doğru?", "İl sınırları açık bir coğrafya veri setinden alınıp ekran için sadeleştirildi. Resmî harita yerine geçmez."],
      ]}
    />
  );
}
