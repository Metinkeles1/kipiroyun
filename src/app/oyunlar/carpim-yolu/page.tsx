import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { carpimYolu as game } from "@/games/carpim-yolu/meta";
import { mathRace } from "@/games/race/info";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Çalışmak istediğin tabloyu seç: 2’lerden 10’lara veya karışık.",
        "Üstteki +, −, ×, ÷ düğmeleriyle işlemi değiştir. Birkaçını birlikte de açabilirsin.",
        "Üstteki soruyu oku. Üç kapıdan birinde doğru cevap yazar.",
        "Arabayı parmağınla doğru kapının şeridine çek veya o şeride dokun.",
        "Cevabından eminsen arabana dokun: turbo açılır.",
        "Yanlış kapıdan geçersen bir canın gider ve doğru cevap gösterilir. Üç canın var.",
      ]}
      tips={[
        "Bilemediğin soru birkaç soru sonra yeniden gelir; doğru cevabı aklında tut.",
        "Sıra değişince sonuç değişmez: 7 × 3 ile 3 × 7 aynıdır.",
        "9’larda sonucun rakamlarını topla, 9 eder: 9 × 4 = 36, 3 + 6 = 9.",
        "Art arda bildikçe her soru daha çok puan verir. On doğruda bir can geri gelir.",
      ]}
      questions={[
        ["Yalnızca toplama çalışılır mı?", "Evet. + açık, × kapalı kalsın; sonra sayıların 10’a, 20’ye, 100’e veya 1000’e kadar olacağını seç."],
        ["Hangi sınıflar için?", "1. sınıflar 10’a ve 20’ye kadar toplama ve çıkarmayla oynayabilir. Çarpmayı yeni öğrenen 2. sınıflar 2’ler, 5’ler ve 10’larla başlayabilir. 3 ve 4. sınıflar karışık oynayabilir."],
        [
          "Öğrencime belli soruları nasıl gönderirim?",
          "İşlemi ve tabloyu seçip oyunu başlat, sonra “Soruları gönder” düğmesine bas. Bağlantıyı açan çocuk doğrudan o sorularla başlar.",
        ],
        [
          "İki kişi oynayabilir mi?",
          <Link key="yaris" href={mathRace.path} className="font-bold text-blue underline">Evet, iki kişilik Matematik Yarışı’nı aç</Link>,
        ],
        [
          "Tablonun tamamı nerede?",
          <Link key="tablo" href="/carpim-tablosu" className="font-bold text-blue underline">Çarpım tablosunu gör, ipuçlarını oku ve yazdır</Link>,
        ],
        ["Oyun hızlanıyor mu?", "Evet. Bildikçe araban hızlanır, yanlışta yavaşlar; böylece hız bilgine göre kalır. Turboyla bilirsen daha çabuk hızlanırsın."],
        ["Arabamı değiştirebilir miyim?", "Evet. Yıldız topladıkça garajda yeni araçlar açılır."],
      ]}
    />
  );
}
