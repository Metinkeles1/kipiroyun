import { GamePage, gameMetadata } from "@/components/GamePage";
import { kahramaniniYap as game } from "@/games/kahramanini-yap/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Köşedeki karta bak: kahramanı ona benzeteceksin.",
        "Alttan değiştireceğin yeri seç: yüz, göz, baş, kıyafet, eşya veya sırt.",
        "Doğru parçaya dokun. Hepsi aynı olunca bölüm biter.",
        "11. bölümden sonra kart kapanır, kahramanı aklında tutarsın.",
        "“Kendin yap” düğmesiyle istediğin kahramanı yapıp resmini kaydet.",
      ]}
      tips={[
        "Az hamle üç yıldız getirir; önce karta iyice bak.",
        "Kart kapanınca unuttuysan karta dokun, bir hamleye kısa süre yeniden açılır.",
        "“Karıştır” düğmesi sana komik ve yeni kahramanlar gösterir.",
      ]}
      questions={[
        ["Kaç farklı kahraman yapılır?", "Altı yerin her birinde altı seçenek vardır; toplam 46.656 farklı kahraman çıkar."],
        ["Kahramanım silinir mi?", "“Kendin yap” bölümündeki son kahramanın bu tarayıcıda saklanır. Resmini kaydedersen cihazında da kalır."],
        ["Resmim internete gönderiliyor mu?", "Hayır. Resim yalnızca kendi cihazına iner."],
      ]}
    />
  );
}
