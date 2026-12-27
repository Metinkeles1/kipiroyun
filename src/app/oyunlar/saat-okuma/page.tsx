import Link from "next/link";
import { GamePage, gameMetadata } from "@/components/GamePage";
import { clockRace } from "@/games/race/info";
import { saatOkuma as game } from "@/games/saat-okuma/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Kısa kırmızı kola bak: saati gösterir.",
        "Uzun mavi kola bak: dakikayı gösterir.",
        "Dört seçenekten doğru saate dokun. Bazen okunuşu yazar, sen saati bulursun.",
        "Önce tam saatler gelir. Sonra yarım saatler, çeyrekler ve beşer dakikalar eklenir.",
        "Yanlış cevap bir can götürür. Üç canın var, on doğruda bir can geri gelir.",
      ]}
      tips={[
        "Önce kısa kolu oku, sonra uzun kola geç.",
        "Uzun kolda her sayı beş dakikadır: 1 beş, 2 on, 3 on beş dakika demektir.",
        "Uzun kol 6’nın üstündeyse saat buçuktur, kısa kol da iki sayının tam ortasında durur.",
        "Uzun kol sağ yarıdaysa “geçiyor”, sol yarıdaysa “var” denir.",
      ]}
      questions={[
        ["Hangi sınıflar için?", "1. sınıf tam ve yarım saatlerle başlayabilir. 2. sınıf çeyreklerle, 3. sınıf beşer dakikalarla devam edebilir."],
        ["Çeyrek geçe ile çeyrek kala farkı nedir?", "3:15’te üçü çeyrek geçiyor denir: üçten sonra 15 dakika geçmiştir. 3:45’te dörde çeyrek var denir: dörde 15 dakika kalmıştır."],
        ["12:30 nasıl okunur?", "On iki buçuk denir. Günlük konuşmada “yarım” da denir, ikisi aynı saattir."],
        ["13, 14 gibi saatler var mı?", "Hayır. Oyun kollu saati öğretir, bu yüzden saatler 1 ile 12 arasındadır. Öğleden sonra için 12 eklenir: 3:00, 15:00 olur."],
        [
          "İki kişi oynanır mı?",
          <Link key="yaris" href={clockRace.path} className="font-bold text-blue underline">Evet, iki kişilik Saat Yarışı’nı aç</Link>,
        ],
      ]}
    />
  );
}
