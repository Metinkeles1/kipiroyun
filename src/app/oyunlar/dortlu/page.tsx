import { GamePage, gameMetadata } from "@/components/GamePage";
import { dortlu as game } from "@/games/dortlu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Sırayla oynanır. Bir sütuna dokun, taşın en alttaki boş yere düşsün.",
        "Kırmızı yıldızlı taşlar senin, mavi halkalı taşlar rakibinindir.",
        "Dört taşını yan yana, üst üste veya çapraz dizen kazanır.",
        "Tahta dolar ve kimse dörtlü yapamazsa oyun berabere biter.",
      ]}
      tips={[
        "Ortadaki sütun en değerli yerdir; en çok dörtlü oradan geçer.",
        "Her hamleden önce rakibinin üç taşı yan yana mı diye bak.",
        "Aynı anda iki yerden dörtlü kurabilirsen rakibin yalnızca birini kapatabilir.",
        "Taşını koyunca üstünde açılan yere de bak: orası rakibine yarayabilir.",
      ]}
      questions={[
        ["İki kişi nasıl oynanır?", "“İki kişi oyna” düğmesine bas. Aynı telefonda sırayla oynarsınız: biri kırmızı, diğeri mavi."],
        ["Bilgisayar ne kadar zor?", "İlk bölümlerde çok kolaydır, 12. bölüme doğru zorlaşır. Günün oyununda zorluk haftanın gününe göre değişir."],
        ["İlk başlayan kazanır mı?", "Başlamak avantajdır ama yetmez. Orta sütunu ve çaprazları iyi kullanan kazanır."],
      ]}
    />
  );
}
