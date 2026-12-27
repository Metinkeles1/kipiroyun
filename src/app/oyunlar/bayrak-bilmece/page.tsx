import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { bayrakBilmece as game } from "@/games/bayrak-bilmece/meta";
import { flagRace } from "@/games/race/info";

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
        "Süre çubuğu yalnızca ek puan içindir; bitince can gitmez. Renklere ve şekillere iyi bak.",
        "Kuzey ülkelerinin çoğunun bayrağında yana kaymış bir haç vardır: Danimarka, İsveç, Norveç, Finlandiya, İzlanda.",
        "Art arda bildikçe her soru daha çok puan verir.",
      ]}
      questions={[
        ["Kaç bayrak var?", "53 ülkenin bayrağı var. Önce en tanınanlar gelir, ilerledikçe yenileri eklenir."],
        [
          "Bayrakları oynamadan önce görebilir miyim?",
          <Link key="liste" href="/ulke-bayraklari" className="font-bold text-blue underline">53 ülkenin bayrağı ve başkenti listede</Link>,
        ],
        [
          "İki kişi oynanır mı?",
          <Link key="yaris" href={flagRace.path} className="font-bold text-blue underline">Evet, iki kişilik Bayrak Yarışı’nı aç</Link>,
        ],
        ["Bayraklar nereden alındı?", "Açık kaynaklı flag-icons setinden. Lisansı sayfanın altındaki bağlantıda yazar."],
        ["Başkentler de soruluyor mu?", "Sorulmaz ama her cevaptan sonra gösterilir; böylece oynarken öğrenirsin."],
      ]}
    />
  );
}
