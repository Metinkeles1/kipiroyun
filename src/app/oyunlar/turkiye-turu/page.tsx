import { GamePage, gameMetadata } from "@/components/GamePage";
import { turkiyeTuru as game } from "@/games/turkiye-turu/meta";

export const metadata = gameMetadata(game);

export default function Page() {
  return (
    <GamePage
      game={game}
      rules={[
        "Arabanı seç, “Yola çık!” düğmesine bas. Yukarıdaki üç kart, toplayacağın hatıraları gösterir.",
        "Küçük haritada renkli iğneler hatıraların yeridir, yeşil ok sensin. Hangisine önce gideceğini sen seç.",
        "Meydanda parmağını gideceğin yola doğru kaydır. Tabelalar her yolun hangi ile çıktığını yazar.",
        "Hatıra arabanın arkasına takılır, yeni süre gelir. Üçü tamamlanınca yeni liste başlar.",
        "Yola koyunlar çıkarsa kornaya bas. On iki simit toplayınca turbo çalışır.",
      ]}
      tips={[
        "Yola çıkmadan haritaya bak: üç ili en kısa yoldan dolaşan sırayı bul.",
        "Parmağını basılı tutarsan araba meydanlarda durmadan o yöne giden yolu seçer.",
        "Yanlış yola girdiysen parmağını geriye kaydır, araba yolun ortasında döner.",
        "“Nerede?” yazan kart bilmecedir: ipucu gelmeden o ili bulursan 15 puan fazla alırsın.",
        "Turbo açıkken koyunlar kendiliğinden kaçışır. İlk kez uğradığın her il 5 puandır.",
      ]}
      questions={[
        ["Bu oyun ne öğretir?", "İllerin adını, haritadaki yerini, komşularını ve en bilinen özelliklerini. Her ilin kendi simgesi vardır: Çanakkale’de Truva atı, Rize’de çay bardağı, Nevşehir’de peribacaları."],
        ["Pasaport silinir mi?", "Hayır. Damgalar bu cihazda saklanır, bir sonraki oyunda kaldığın yerden sürer. Tarayıcı verilerini silersen pasaport da silinir."],
        ["Harita gerçek mi?", "İl sınırları gerçek haritadan alınmıştır. Yollar komşu illerin merkezlerini birleştiren oyun yollarıdır, gerçek kara yolları değildir."],
        ["Yeni arabalar nasıl açılır?", "Sitedeki bütün oyunlardan topladığın yıldızlarla açılır. Gerçek para gerekmez, hepsi aynı hızdadır."],
        ["Klavyeyle oynanır mı?", "Evet. Ok tuşları veya W, A, S, D ile yolunu seçersin, boşluk tuşu korna çalar."],
      ]}
    />
  );
}
