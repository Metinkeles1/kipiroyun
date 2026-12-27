import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { ClassRace } from "@/games/carpim-yolu/ClassRace";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";

const path = "/sinif-yarisi";
const title = "Sınıf Yarışı: Akıllı Tahtada Çarpım Tablosu Oyunu";

export const metadata = pageMetadata({
  title,
  description: "Sınıfı iki takıma ayırın, çarpım tablosu yarışını akıllı tahtada açın. İki takım aynı anda oynar. Ücretsiz, üyelik ve reklam yok.",
  path,
  shareImage: carpimYolu.shareImage,
});

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-3xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, carpimYolu.slug)} />
      <JsonLd data={breadcrumbs(["Öğretmenler için", "/ogretmenler"], ["Sınıf yarışı", path])} />
      <h1 className="font-display text-4xl">Sınıf Yarışı: Çarpım Tablosu</h1>
      <p className="mb-4 mt-1 text-ink-soft">
        Sınıf iki takıma ayrılır, tahta ikiye bölünür. İki takım aynı soruları çözer, hedefe önce varan kazanır.
      </p>
      <ClassRace />

      <h2>Nasıl oynanır?</h2>
      <ol>
        <li>Tabloyu ve hedefi seçin. İsterseniz takımlara ad verin.</li>
        <li>Her takımdan bir öğrenci tahtaya gelsin. Yarış, üçten geri sayımla başlar.</li>
        <li>Öğrenci doğru sonuca dokunur. Doğru cevap takımı bir adım ilerletir.</li>
        <li>Yanlışta doğru sonuç gösterilir ve takım kısa süre bekler. Aynı soru birkaç soru sonra geri gelir.</li>
        <li>Yarış bitince yanlış yapılan sorular listelenir. Listeyi sınıfça tekrar edin.</li>
      </ol>

      <h2>Sınıfta kullanma önerileri</h2>
      <ul>
        <li>Her üç soruda bir tahtadaki öğrenciyi değiştirin, herkes oynasın.</li>
        <li>Arkadakiler sonucu söylemesin, parmakla göstersin. Böylece bütün sınıf hesap yapar.</li>
        <li>2. sınıfta 2’ler, 5’ler ve 10’larla başlayın. 3 ve 4. sınıfta karışık seçin.</li>
        <li>Ders başında 10 doğruluk bir yarış birkaç dakika sürer.</li>
      </ul>

      <h2>Sık sorulanlar</h2>
      <h3>İki öğrenci aynı anda dokunabilir mi?</h3>
      <p>
        Tahtanız çoklu dokunmayı destekliyorsa evet. Desteklemiyorsa dokunuşlardan biri algılanmayabilir. O zaman
        klavye kullanın: sol takım A, S, D; sağ takım J, K, L tuşlarına basar.
      </p>
      <h3>Tahtada internet yavaşsa ne olur?</h3>
      <p>Sayfa açıldıktan sonra yarış internet istemez. Sayfayı teneffüste açıp bekletebilirsiniz.</p>
      <h3>Öğrenci adları kaydedilir mi?</h3>
      <p>Hayır. Takım adları ve sonuç hiçbir yere gönderilmez, sayfa kapanınca silinir.</p>
      <h3>Öğrenciler evde nasıl çalışır?</h3>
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
