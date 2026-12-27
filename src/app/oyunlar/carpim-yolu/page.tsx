import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { carpimYolu as game } from "@/games/carpim-yolu/meta";
import { raceInfo } from "@/games/carpim-yolu/race-info";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Çalışmak istediğin tabloyu seç: 2’lerden 10’lara veya karışık.",
        "Üstteki soruyu oku. Üç kapıdan birinde doğru cevap yazar.",
        "Doğru kapının şeridine dokun, araban oraya geçsin.",
        "Cevabından eminsen aynı şeride bir daha dokun: turbo açılır.",
        "Yanlış kapıdan geçersen bir canın gider ve doğru cevap gösterilir. Üç canın var.",
      ]}
      tips={[
        "Bilemediğin soru birkaç soru sonra yeniden gelir; doğru cevabı aklında tut.",
        "Sıra değişince sonuç değişmez: 7 × 3 ile 3 × 7 aynıdır.",
        "9’larda sonucun rakamlarını topla, 9 eder: 9 × 4 = 36, 3 + 6 = 9.",
        "Art arda bildikçe her soru daha çok puan verir. On doğruda bir can geri gelir.",
      ]}
      questions={[
        ["Hangi sınıflar için?", "Çarpmayı yeni öğrenen 2. sınıflar 2’ler, 5’ler ve 10’larla başlayabilir. 3 ve 4. sınıflar karışık oynayabilir."],
        [
          "Öğrencime belli bir tabloyu nasıl gönderirim?",
          "Tabloyu seçip oyunu başlat, sonra “Tabloyu gönder” düğmesine bas. Bağlantıyı açan çocuk doğrudan o tabloyla başlar.",
        ],
        [
          "İki kişi oynayabilir mi?",
          <Link key="yaris" href={raceInfo.path} className="font-bold text-blue underline">Evet, iki kişilik Çarpım Yarışı’nı aç</Link>,
        ],
        [
          "Tablonun tamamı nerede?",
          <Link key="tablo" href="/carpim-tablosu" className="font-bold text-blue underline">Çarpım tablosunu gör, ipuçlarını oku ve yazdır</Link>,
        ],
        ["Oyun hızlanıyor mu?", "Biraz. Ama her soruda düşünecek en az üç saniye kalır."],
        ["Arabamı değiştirebilir miyim?", "Evet. Yıldız topladıkça garajda yeni araçlar açılır."],
      ]}
    />
  );
}
