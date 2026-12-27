import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { categoryPath, gamePath, searchImage } from "@/games";
import { ClassRace } from "@/games/carpim-yolu/ClassRace";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { raceInfo } from "@/games/carpim-yolu/race-info";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { breadcrumbs, publisher, webPage } from "@/lib/structured";

const { path } = raceInfo;
const title = "İki Kişilik Çarpım Tablosu Oyunu: Yarış";
const description =
  "Ekran ikiye bölünür, iki kişi veya iki takım aynı anda çarpım tablosu yarışı yapar. Akıllı tahtada, tablette ve bilgisayarda ücretsiz, üyeliksiz.";

export const metadata = pageMetadata({
  title,
  description,
  path,
  shareImage: raceInfo.shareImage,
});

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-3xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, raceInfo.image)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: raceInfo.name,
          description,
          url: site.url + path,
          image: [site.url + searchImage(raceInfo.image), site.url + raceInfo.shareImage],
          inLanguage: "tr",
          genre: "Matematik",
          gamePlatform: "Web tarayıcısı",
          isAccessibleForFree: true,
          publisher,
        }}
      />
      <JsonLd data={breadcrumbs(["Matematik Oyunları", categoryPath("matematik")], [raceInfo.name, path])} />
      <h1 className="font-display text-4xl">İki Kişilik Çarpım Tablosu Oyunu</h1>
      <p className="mb-4 mt-1 text-ink-soft">
        Ekran ikiye bölünür. İki kişi veya iki takım aynı soruları çözer, hedefe önce varan kazanır.
      </p>
      <ClassRace />

      <h2>Nasıl oynanır?</h2>
      <ol>
        <li>Tabloyu ve hedefi seçin. İsterseniz takımlara ad verin.</li>
        <li>Evde iki kişi yan yana oturur; sınıfta her takımdan bir öğrenci tahtaya gelir. Yarış, üçten geri sayımla başlar.</li>
        <li>Doğru sonuca dokunun. Her doğru cevap bilyenizi bir adım ilerletir.</li>
        <li>Yanlışta doğru sonuç gösterilir ve o taraf kısa süre bekler. Aynı soru birkaç soru sonra geri gelir.</li>
        <li>Yarış bitince yanlış yapılan sorular listelenir. Listeyi birlikte tekrar edin.</li>
      </ol>

      <h2>Akıllı tahtada sınıf yarışı</h2>
      <ul>
        <li>Her üç soruda bir tahtadaki öğrenciyi değiştirin, herkes oynasın.</li>
        <li>Arkadakiler sonucu söylemesin, parmakla göstersin. Böylece bütün sınıf hesap yapar.</li>
        <li>2. sınıfta 2’ler, 5’ler ve 10’larla başlayın. 3 ve 4. sınıfta karışık seçin.</li>
        <li>Ders başında 10 doğruluk bir yarış birkaç dakika sürer.</li>
      </ul>

      <h2>Sık sorulanlar</h2>
      <h3>Hangi cihazda oynanır?</h3>
      <p>Akıllı tahta, tablet ve bilgisayar en rahatıdır. Telefonda da açılır; iki kişi ekranın iki yanından dokunur.</p>
      <h3>İki kişi aynı anda dokunabilir mi?</h3>
      <p>
        Cihazınız çoklu dokunmayı destekliyorsa evet. Desteklemiyorsa dokunuşlardan biri algılanmayabilir. O zaman
        klavye kullanın: sol takım A, S, D; sağ takım J, K, L tuşlarına basar.
      </p>
      <h3>Tahtada internet yavaşsa ne olur?</h3>
      <p>Sayfa açıldıktan sonra yarış internet istemez. Sayfayı teneffüste açıp bekletebilirsiniz.</p>
      <h3>Yazdığımız adlar kaydedilir mi?</h3>
      <p>Hayır. Takım adları ve sonuç hiçbir yere gönderilmez, sayfa kapanınca silinir.</p>
      <h3>Tek başına çalışmak için ne var?</h3>
      <p>
        <Link href={gamePath(carpimYolu)} className="font-bold text-blue underline">Çarpım Yolu</Link> aynı soruları tek kişilik
        araba oyunuyla sorar. İstediğiniz tablonun bağlantısını{" "}
        <Link href="/ogretmenler" className="font-bold text-blue underline">öğretmenler sayfasından</Link> gönderebilirsiniz.
      </p>

      <h2>Diğer ders sayfaları</h2>
      <GuideNav current={path} />
    </div>
  );
}
