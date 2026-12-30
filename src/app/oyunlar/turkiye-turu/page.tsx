import { GamePage, gameMetadata } from "@/components/GamePage";
import { turkiyeTuru as game } from "@/games/turkiye-turu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Arabanı seç, “Yola çık!” düğmesine bas. Yukarıda paketin hangi ile gideceği yazar.",
        "Parmağını basılı tut, gitmek istediğin yöne kaydır. Yeşil ok yolu gösterir.",
        "Işık sütununun olduğu meydana varınca paket teslim edilir. Puan ve yeni süre kazanırsın.",
        "Yoldaki her simit 1 puandır. Uzak illere giden paketler daha çok puan verir.",
        "İlk kez uğradığın her il pasaportuna damga vurur ve 5 puan kazandırır.",
      ]}
      tips={[
        "Yoldan git: ağaçlar ve saman balyaları arabayı yavaşlatır, dağların içinden geçilmez.",
        "Köşedeki küçük haritada kırmızı nokta sensin, yeşil nokta gideceğin il.",
        "İstanbul ve Çanakkale’de bir yakadan öbürüne köprüyle geçilir.",
        "Süren çoksa yol üstündeki meydanlardan geç, pasaportuna yeni damgalar ekle.",
        "Van Gölü ve Tuz Gölü’nün çevresinden dolanman gerekir, yolunu ona göre seç.",
      ]}
      questions={[
        ["Bu oyun ne öğretir?", "İllerin adını, haritadaki yerini, komşularını ve en bilinen özelliklerini. Her ilin kendi simgesi vardır: Çanakkale’de Truva atı, Rize’de çay bardağı, Nevşehir’de peribacaları."],
        ["Pasaport silinir mi?", "Hayır. Damgalar bu cihazda saklanır, bir sonraki oyunda kaldığın yerden sürer. Tarayıcı verilerini silersen pasaport da silinir."],
        ["Harita gerçek mi?", "İl sınırları gerçek haritadan alınmıştır. Yollar komşu illerin merkezlerini birleştiren oyun yollarıdır, gerçek kara yolları değildir."],
        ["Yeni arabalar nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla açılır. Gerçek para gerekmez, hepsi aynı hızdadır."],
        ["Klavyeyle oynanır mı?", "Evet. Ok tuşları veya W, A, S, D ile sürersin."],
      ]}
    />
  );
}
