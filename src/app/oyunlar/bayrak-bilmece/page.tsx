import { GamePage, gameMetadata } from "@/components/GamePage";
import { bayrakBilmece as game } from "@/games/bayrak-bilmece/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Bayrağa bak ve dört ülkeden doğru olana dokun.",
        "Bazı sorularda ülkenin adı yazar; o zaman doğru bayrağı bul.",
        "Cevaptan sonra ülkenin başkenti de görünür.",
        "Yanlış cevap bir can götürür. Üç canın var, on doğruda bir can geri gelir.",
      ]}
      tips={[
        "Süre yok, acele etme. Renklere ve şekillere iyi bak.",
        "Kuzey ülkelerinin çoğunun bayrağında yana kaymış bir haç vardır: Danimarka, İsveç, Norveç, Finlandiya, İzlanda.",
        "Art arda bildikçe her soru daha çok puan verir.",
      ]}
      questions={[
        ["Kaç bayrak var?", "53 ülkenin bayrağı var. Önce en tanınanlar gelir, ilerledikçe yenileri eklenir."],
        ["Bayraklar nereden alındı?", "Açık kaynaklı flag-icons setinden. Lisansı sayfanın altındaki bağlantıda yazar."],
        ["Başkentler de soruluyor mu?", "Sorulmaz ama her cevaptan sonra gösterilir; böylece oynarken öğrenirsin."],
      ]}
    />
  );
}
