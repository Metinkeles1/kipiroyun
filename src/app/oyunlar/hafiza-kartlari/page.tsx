import { GamePage, gameMetadata } from "@/components/GamePage";
import { hafizaKartlari as game } from "@/games/hafiza-kartlari/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Bir karta dokun, çevrilsin. Sonra eşini bulmak için ikinci karta dokun.",
        "İki kart eşse açık kalır. Değilse ikisi de yeniden kapanır.",
        "İlk on bölümde aynı arkadaşları, sonraki on bölümde büyük ve küçük harfleri eşleştir.",
        "Son on bölümde çarpma işlemini sonucuyla eşleştir: 3×4 ile 12.",
        "Bütün eşleri bulunca bölüm biter. Az yanlış yaparsan üç yıldız alırsın.",
      ]}
      tips={[
        "Kartları sırayla aç; yerlerini hatırlamak kolaylaşır.",
        "Önce yeni bir kart çevir. Eşini daha önce gördüysen ikinci kart hazırdır.",
        "Kartların yerini içinden söyle: “kedi sol üstte”.",
      ]}
      questions={[
        ["İki kişi nasıl oynanır?", "“İki kişi oyna” düğmesine bas. Eş bulan bir daha oynar, bulamayan sırayı verir. Çok çift bulan kazanır."],
        ["Kaç yaş için?", "Resimli bölümler okuma bilmeden oynanır. Harf bölümleri 1. sınıfa, çarpım bölümleri 2. sınıf ve üstüne uygundur."],
        ["I ile ı, İ ile i neden ayrı?", "Türkçede bunlar iki ayrı harftir: I’nın küçüğü ı, İ’nin küçüğü i’dir."],
      ]}
    />
  );
}
