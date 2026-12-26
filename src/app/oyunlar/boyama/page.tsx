import { GamePage, gameMetadata } from "@/components/GamePage";
import { boyama as game } from "@/games/boyama/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Alttaki boyalardan birini seç.",
        "Resimde boyamak istediğin yere dokun.",
        "Rengi beğenmezsen başka renk seçip aynı yere yeniden dokun.",
        "Beyaz yer kalmayınca “Bitti!” düğmesine bas ve yıldızlarını al.",
      ]}
      tips={[
        "Küçük parçalara tam denk gelmesen de olur, yakınına dokunman yeter.",
        "Önce gökyüzü ve yer gibi büyük parçaları boya.",
        "Doğru renk diye bir şey yok: mor kedi de olur, yeşil balık da!",
      ]}
      questions={[
        ["Resmimi nasıl kaydederim?", "Bütün parçaları boyayınca “Resmi kaydet” düğmesi çıkar. Resim cihazına iner, istersen yazıcıdan çıkarabilirsin."],
        ["Hangi resimler var?", "Balık, çiçek, ev, araba, kedi, kelebek, dondurma, roket, dinozor, balon, tren ve kale."],
        ["Resimler internete gönderiliyor mu?", "Hayır. Boyadığın resim yalnızca kendi cihazında kalır."],
      ]}
    />
  );
}
