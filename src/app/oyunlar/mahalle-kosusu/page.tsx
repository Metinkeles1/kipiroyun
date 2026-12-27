import { GamePage, gameMetadata } from "@/components/GamePage";
import { mahalleKosusu as game } from "@/games/mahalle-kosusu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Kahramanını seç ve “Koş!” düğmesine bas.",
        "Parmağını sağa veya sola kaydır, kahraman şerit değiştirsin.",
        "Yukarı kaydır, kasaların üstünden zıpla. Aşağı kaydır, çamaşırların altından kay.",
        "Çarparsan Terlik Nine yaklaşır. O yakındayken bir daha çarparsan seni yakalar.",
        "Altın topla: her altın 5 puandır.",
      ]}
      tips={[
        "Altınlar açık şeridi gösterir, onları izle.",
        "Uçurtmayı yakalarsan altı saniye gökyüzünde uçarsın, hiçbir şeye çarpmazsın.",
        "Mıknatıs bütün şeritlerdeki altını çeker, kalkan bir çarpmayı siler.",
        "Zıplarken aşağı kaydırırsan hemen yere iner ve kayarsın.",
      ]}
      questions={[
        ["Yolun sonu var mı?", "Yok. Mahalle, pazar yeri, sahil, karlı yokuş ve gece çarşısı sırayla gelir; hız yavaş yavaş artar."],
        ["Yeni kahramanlar nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla açılır. Gerçek para gerekmez, hepsi aynı hızda koşar."],
        ["Bu kahramanlar bir oyundan mı?", "Hayır. Kıpır Ekibi’ni ve mahalleyi biz çizdik; başka bir oyunun karakteri değildir."],
        ["Klavyeyle oynanır mı?", "Evet. Ok tuşlarıyla şerit değiştirir, zıplar ve kayarsın."],
      ]}
    />
  );
}
