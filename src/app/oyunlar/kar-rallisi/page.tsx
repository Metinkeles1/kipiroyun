import { GamePage, gameMetadata } from "@/components/GamePage";
import { karRallisi as game } from "@/games/kar-rallisi/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Arabanı seç, “Yarışa başla!” düğmesine bas. Araba kendi gaz verir.",
        "Parmağını ekranda tut: sağda tutarsan sağa, solda tutarsan sola döner. Kenara yaklaştıkça daha sert döner.",
        "Süre bitmeden kontrol noktasına yetiş. Her kontrol noktası 20 puan ve yeni süre verir.",
        "Kardan adam 5, rampadan uçuş 10 puandır. Yan yan kaydıkça da puan toplarsın.",
        "Süre bitince araba durur ve oyun biter.",
      ]}
      tips={[
        "Viraja girmeden önce dönmeye başla: karda araba biraz geç döner.",
        "Donmuş gölde direksiyonu az çevir, yoksa araba uzun süre kayar.",
        "Yoldan çıkma. Derin karda hızın yarıya iner, ağaca çarparsan neredeyse durursun.",
        "Kırmızı ok levhaları sert virajı önceden haber verir.",
        "Süren azsa kardan adam için yoldan sapma; önce kontrol noktasına yetiş.",
      ]}
      questions={[
        ["Oyunun sonu var mı?", "Yolun sonu yok. Araba hızlandıkça virajlar sertleşir, kontrol noktalarının verdiği süre azalır. Her üç kontrol noktasında sabah, gün batımı ve gece sırayla değişir."],
        ["Yeni arabalar nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla yeni boyalar açılır. Gerçek para gerekmez, hepsi aynı hızdadır."],
        ["Klavyeyle oynanır mı?", "Evet. Sağ ve sol ok tuşlarıyla ya da A ve D tuşlarıyla dönersin."],
        ["Telefonumda oyun açılmıyor, neden?", "Oyun 3 boyutludur ve tarayıcının WebGL özelliğini kullanır. Tarayıcını güncellersen büyük ihtimalle açılır."],
      ]}
    />
  );
}
