import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { bayrakBilmece } from "@/games/bayrak-bilmece/meta";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { TABLES } from "@/games/carpim-yolu/rules";
import { gununKelimesi } from "@/games/gunun-kelimesi/meta";
import { hafizaKartlari } from "@/games/hafiza-kartlari/meta";
import { mangala } from "@/games/mangala/meta";
import { races } from "@/games/race/info";
import type { GameMeta } from "@/games/types";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { breadcrumbs, webPage } from "@/lib/structured";
import { tableName } from "@/lib/tableName";

const path = "/ogretmenler";
const title = "Öğretmenler İçin Eğitici Oyunlar: Sınıfta Kullan";

export const metadata = pageMetadata({
  title,
  description: "Sınıf öğretmenleri için ücretsiz eğitici oyunlar: çarpım tablosu bağlantıları, yazdırılabilir tablo ve 5–10 dakikalık etkinlikler. Üyelik yok.",
  path,
  shareImage: "/paylasim/kategori-egitici.png",
});

const activities: [title: string, minutes: string, game: GameMeta, text: string][] = [
  ["Derse çarpımla başla", "5 dakika", carpimYolu, "Oyunu tahtada açın. Soru gelince sınıf cevabı birlikte söylesin, bir öğrenci kapıya dokunsun."],
  ["Günün kelimesi", "5 dakika", gununKelimesi, "O gün herkese aynı beş harfli kelime gelir. Tahminleri sırayla öğrencilerden alın, renkler üzerine konuşun."],
  ["Bayrak ve başkent", "10 dakika", bayrakBilmece, "Sınıfı iki gruba ayırın. Cevaptan sonra başkent görünür; diğer grup ülkenin yerini haritada göstersin."],
  ["Eşini bul", "10 dakika", hafizaKartlari, "1. sınıfta harf, 3. sınıfta çarpım bölümlerini açın. Kartı açan öğrenci harfi veya işlemi sesli okusun."],
  ["Mangala turnuvası", "Bir ders", mangala, "Öğrenciler ikişer oynar. Mangala takımı yetmediğinde tablet veya telefonda iki kişilik oyun açılabilir."],
];

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-[70ch] px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, "egitici")} />
      <JsonLd data={breadcrumbs(["Öğretmenler için", path])} />
      <h1 className="font-display text-4xl">Öğretmenler İçin Eğitici Oyunlar</h1>
      <p className="mt-1 text-ink-soft">
        {site.name}’daki oyunlar tarayıcıda açılır. Öğrenciler üye olmaz, uygulama indirmez, bilgi vermez.
      </p>

      <h2>Akıllı tahtada iki takım yarışı</h2>
      <p className="mb-3">Tahta ikiye bölünür, iki takım aynı soruları aynı anda çözer. Çarpım, bayrak ve gölge yarışı var. Yarış bitince yanlış yapılan sorular listelenir.</p>
      <div className="flex flex-wrap gap-3">
        {races.map(({ path, name }) => (
          <Link key={path} href={path} className="button">{name}</Link>
        ))}
      </div>

      <h2>Öğrenciye istediğin çarpım tablosunu gönder</h2>
      <p className="mb-3">Bir tabloya basılı tutup bağlantısını kopyalayın ve sınıf grubuna gönderin. Açan öğrenci doğrudan o tabloyla başlar.</p>
      <ul className="flex! list-none! flex-wrap gap-2.5! p-0!">
        {TABLES.map((table) => (
          <li key={table}>
            <a href={`${gamePath(carpimYolu)}?tablo=${table}`} className="tab px-4!">{tableName(table)}</a>
          </li>
        ))}
        <li>
          <a href={`${gamePath(carpimYolu)}?tablo=karisik`} className="tab px-4!">Karışık</a>
        </li>
      </ul>
      <p className="mt-4">
        Kâğıtla çalışmak için <Link href="/carpim-tablosu" className="font-bold text-blue underline">dolu ve boş çarpım tablosunu yazdırabilirsiniz.</Link>
      </p>

      <h2>Sınıf etkinlikleri</h2>
      {activities.map(([name, minutes, game, text]) => (
        <section key={name}>
          <h3>{name} ({minutes})</h3>
          <p>
            {text} <Link href={gamePath(game)} className="font-bold text-blue underline">{game.name} oyununu aç</Link>
          </p>
        </section>
      ))}

      <h2>Sık sorulanlar</h2>
      <h3>Akıllı tahtada çalışır mı?</h3>
      <p>Oyunlar güncel bir tarayıcıda açılır ve dokunarak ya da fareyle oynanır. Tahtanın tarayıcısı eski olabilir; dersten önce bir kez deneyin.</p>
      <h3>Öğrencinin sonucunu görebilir miyim?</h3>
      <p>Hayır. Puanlar yalnızca öğrencinin tarayıcısında durur, bize de size de gönderilmez. Öğrenci isterse sonucunu Paylaş düğmesiyle gönderebilir.</p>
      <h3>Resmî bir kaynak mı?</h3>
      <p>Hayır. {site.name} bağımsız bir oyun sitesidir, Millî Eğitim Bakanlığı ile bağlantısı yoktur. Oyunlar ders kitabının yerine geçmez, tekrar için kullanılır.</p>
      <h3>Reklam veya sohbet var mı?</h3>
      <p>
        Sohbet yoktur, şu anda reklam da yoktur. Ayrıntılar <Link href="/veliler" className="font-bold text-blue underline">güvenlik ve gizlilik sayfasında</Link>.
      </p>

      <h2>Sınıf düzeyine göre</h2>
      <GuideNav current={path} />
    </div>
  );
}
