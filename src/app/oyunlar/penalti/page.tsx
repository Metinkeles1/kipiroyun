import { GamePage, gameMetadata } from "@/components/GamePage";
import { penalti as game } from "@/games/penalti/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Topunu ve formanı seç, “Maça çık!” düğmesine bas.",
        "Parmağını toptan kaleye doğru kaydır. Halka topun gideceği yeri gösterir; sağa sola gezdirip parmağını kaldırınca vurursun. Halka kırmızıysa top dışarı gider.",
        "Bir çırpıda eğri kaydırırsan top falso alır, hızlı kaydırırsan sert gider. Çok sert vurulan top nişandan şaşabilir.",
        "Her gol 10 puandır. Yıldızlı hedefi vurursan 10 puan daha kazanırsın.",
        "Üç atış kaçırırsan oyun biter.",
      ]}
      tips={[
        "Kaleci bir yana kayınca öbür köşeye vur. Arada seni kandırmak için bir yana atlar gibi yapar.",
        "Acele etme: parmağını kaldırmadan nişanını istediğin kadar değiştirebilirsin.",
        "Falsolu top kaleciyi yanıltır: top önce bir yana açılır, sonra döner.",
        "Barajın üstünden yavaş ve yüksek, yanından falsolu vur.",
        "Üst üste gol attıkça puanın artar.",
        "Altın topla atılan gol, kaybettiğin bir canı geri verir.",
      ]}
      questions={[
        ["Oyunun sonu var mı?", "Yok. Goller arttıkça kaleci hızlanır, top yana kayar, baraj gelir ve hedef gezinir. Her 10 golde gündüz, gün batımı ve gece sırayla değişir."],
        ["Yeni toplar ve formalar nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla açılır. Gerçek para gerekmez, hepsi aynı uçar."],
        ["Klavyeyle oynanır mı?", "Evet. Ok tuşlarıyla nişan alır, boşluk tuşuyla vurursun. Falso yalnızca parmakla veya fareyle verilir."],
        ["Telefonumda oyun açılmıyor, neden?", "Oyun 3 boyutludur ve tarayıcının WebGL özelliğini kullanır. Tarayıcını güncellersen büyük ihtimalle açılır."],
      ]}
    />
  );
}
