import { GamePage, gameMetadata } from "@/components/GamePage";
import { kediyiYakala as game } from "@/games/kediyi-yakala/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Boş bir çime dokun, oraya bir çalı dikilir.",
        "Sen bir çalı dikince kedi bir adım atar.",
        "Kedi her zaman kenara giden en kısa yolu seçer.",
        "Kedinin bütün yollarını kapatırsan onu yakalarsın.",
        "Kedi bahçenin kenarına ulaşırsa kaçar. O zaman bir daha dene.",
      ]}
      tips={[
        "Kedinin hemen yanına değil, gideceği yere çalı dik.",
        "Bahçedeki hazır çalıları birleştir; aradaki boşlukları kapatmak yeter.",
        "Kediyi iki çıkış arasında gidip getirirsen sana zaman kalır.",
      ]}
      questions={[
        ["Her bahçede kedi yakalanabilir mi?", "Evet. Yayınlanmadan önce her bahçenin çözümü bilgisayarla bulunur."],
        ["Üç yıldız nasıl alınır?", "Kediyi az çalıyla yakala. Sınır her bahçede farklıdır ve tahtanın altında yazar."],
        [
          "Bu oyunu kim yaptı?",
          "Oyunun fikri ve kedinin yol bulma yöntemi Ganlv’nin açık kaynaklı “phaser-catch-the-cat” oyunundan uyarlandı. Çizimler ve bölümler bize aittir.",
        ],
      ]}
    />
  );
}
