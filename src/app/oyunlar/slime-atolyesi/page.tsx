import { GamePage, gameMetadata } from "@/components/GamePage";
import { slimeAtolyesi as game } from "@/games/slime-atolyesi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Üstteki karta bak: müşteri hangi renkte, hangi kıvamda slime istiyor?",
        "Tutkal şişesini tut, kabın üstüne getir. Parmağını çekene kadar dökülür.",
        "Su slime’ı cıvıklaştırır, nişasta koyulaştırır. Beyaz nokta çerçevenin içine girince kıvam tamamdır.",
        "Boyayı dök, kaşıkla karıştır, sonra süsünü serp.",
        "İstekler yeşil olunca “Teslim et”e bas. Slime’ın kavanozla rafa konur.",
      ]}
      tips={[
        "Slime’ı parmağınla tutup yukarı çek: “uzayan” kıvamda sakız gibi uzar.",
        "Sarı ile mavi yeşil, kırmızı ile sarı turuncu, kırmızı ile mavi mor olur.",
        "Rengi çok koyu olduysa beyaz boya dök, açılır.",
        "Çıkan kabarcıklara dokun, patlasın.",
      ]}
      questions={[
        ["Slime nasıl yapılır?", "Oyunda sıra şöyledir: tutkal, kıvam için su veya nişasta, renk ve süs. Bu bir oyundur; gerçek slime’ı evde yalnızca bir büyükle birlikte yap."],
        ["Pembe slime nasıl olur?", "Az kırmızı boya dök ve kaşıkla karıştır. Fazla koyu olursa beyaz ekle."],
        ["Yeni malzemeler ne zaman açılır?", "Yıldız 4., köpük 6., kalp 8., çiçek 12. bölümde açılır."],
        ["Sipariş olmadan oynayabilir miyim?", "Evet. “Serbest” düğmesine bas, istediğin slime’ı yap ve rafa koy."],
      ]}
    />
  );
}
