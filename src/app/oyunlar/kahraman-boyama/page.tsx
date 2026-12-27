import { GamePage, gameMetadata } from "@/components/GamePage";
import { kahramanBoyama as game } from "@/games/kahraman-boyama/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Alttaki boyalardan birini seç.",
        "Kahramanın boyamak istediğin yerine dokun.",
        "Rengi beğenmezsen başka renk seçip aynı yere yeniden dokun.",
        "Boyanmamış yer kalmayınca “Bitti!” düğmesine bas ve yıldızlarını al.",
      ]}
      tips={[
        "Küçük parçaların yakınına dokunman da yeter.",
        "Kahramana aynı renkten şapka ve ayakkabı ver, takım gibi görünsün.",
        "Gökyüzünü koyu boyarsan kahraman daha çok öne çıkar.",
      ]}
      questions={[
        ["Hangi kahramanlar var?", "Simitçi Susam, çaydanlık Demlik, karpuz kasklı Çekirdek, ninja kedi Pati, Terlik Nine, uçurtmacı Rüzgâr, robot Vida, korsan ahtapot Kaptan Sekiz, Patlak Mısır ve itfaiyeci ejderha Alev."],
        ["Bu kahramanlar bir oyundan mı?", "Hayır. Kıpır Ekibi’ni biz çizdik; başka bir oyunun karakteri değildir."],
        ["Resmimi nasıl kaydederim?", "Bütün parçaları boyayınca “Resmi kaydet” düğmesi çıkar. Resim cihazına iner, istersen yazıcıdan çıkarabilirsin."],
      ]}
    />
  );
}
