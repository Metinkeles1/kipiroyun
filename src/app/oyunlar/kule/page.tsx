import { GamePage, gameMetadata } from "@/components/GamePage";
import { kule as game } from "@/games/kule/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Vincini seç, “Kuleyi yap!” düğmesine bas. Vincin ucunda bir oda sallanır.",
        "Oda kulenin tam üstüne gelince ekrana dokun, oda düşer.",
        "Konan her kat 5 puandır. Tam ortaya koyarsan tam isabet olur ve en az 10 puan kazanırsın.",
        "Ortası boşlukta kalan oda devrilir ve bir can götürür. Üç canın vardır.",
        "Odalar hep aynı yana kayarsa kule eğilir. Ağırlık kenarı aşınca üst katlar yıkılır ve bir can gider.",
        "Art arda dört tam isabet bir can geri verir.",
      ]}
      tips={[
        "Oda tam ortadayken değil, ortaya gelmesine çok az kala dokun.",
        "İlk katlarda odanın altındaki ışıklı şeride bak: yeşile dönünce bırak.",
        "Kule sağa eğilirse yeni odayı biraz sola, sola eğilirse biraz sağa koy; yeşil ok yerini gösterir. O sırada vinç yavaşlar. Kuleyi düzeltince 15 puan daha kazanırsın.",
        "Acele etme. Oda sen dokunana kadar sallanır, doğru anı bekleyebilirsin.",
        "Art arda tam isabetlerin puanı büyür: 10, 12, 14 diye 20’ye kadar çıkar.",
      ]}
      questions={[
        ["Kule neden yıkılıyor?", "Üstteki odaların ağırlığı alttaki odanın kenarını aşınca kule o yana devrilir. Yıkılmadan önce eğilir ve ekranda uyarı çıkar. Yıkılırsa kalan katların üstünden devam edersin."],
        ["Kulenin sonu var mı?", "Yok. Vinç her katta biraz daha hızlı sallanır. Yükseldikçe gündüz, gün batımı, gece ve sabah sırayla gelir."],
        ["Hangi odalar var?", "Yatak odası, oturma odası, mutfak, kafe, market, garaj, bahçe ve kitaplık. Aynı oda arka arkaya gelmez."],
        ["Yeni vinçler nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla yeni renkler açılır. Gerçek para gerekmez, hepsi aynı hızda sallanır."],
        ["Klavyeyle oynanır mı?", "Evet. Boşluk, Enter veya aşağı ok tuşu odayı bırakır."],
      ]}
    />
  );
}
