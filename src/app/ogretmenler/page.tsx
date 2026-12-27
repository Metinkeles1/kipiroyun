import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { RaceCard } from "@/components/RaceCard";
import { gamePath } from "@/games";
import { bayrakBilmece } from "@/games/bayrak-bilmece/meta";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { OPS, TABLES, writeLevel, type Level } from "@/games/carpim-yolu/rules";
import { gununKelimesi } from "@/games/gunun-kelimesi/meta";
import { hafizaKartlari } from "@/games/hafiza-kartlari/meta";
import { mangala } from "@/games/mangala/meta";
import { saatOkuma } from "@/games/saat-okuma/meta";
import { turkiyeHaritasi } from "@/games/turkiye-haritasi/meta";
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
  description: "Sınıf öğretmenleri için ücretsiz oyunlar: akıllı tahtada takım yarışı, dört işlem, Türkiye haritası ve yazdırılabilir sayfalar. Üyelik yok.",
  path,
  shareImage: "/paylasim/kategori-egitici.png",
});

/** Hazır bağlantılar; öğretmen başka bir karışımı oyunun içinde seçer. */
const mixes: [name: string, level: Level][] = [
  ["20’ye kadar toplama", { ops: ["toplama"], table: null, limit: 20 }],
  ["20’ye kadar toplama ve çıkarma", { ops: ["toplama", "cikarma"], table: null, limit: 20 }],
  ["100’e kadar toplama ve çıkarma", { ops: ["toplama", "cikarma"], table: null, limit: 100 }],
  ["Toplama ve çarpma", { ops: ["toplama", "carpma"], table: null, limit: 100 }],
  ["Çarpma ve bölme", { ops: ["carpma", "bolme"], table: null, limit: 100 }],
  ["Dört işlem karışık", { ops: [...OPS], table: null, limit: 100 }],
];

const activities: [title: string, minutes: string, game: GameMeta, text: string][] = [
  ["Derse çarpımla başla", "5 dakika", carpimYolu, "Oyunu tahtada açın. Soru gelince sınıf cevabı birlikte söylesin, bir öğrenci kapıya dokunsun."],
  ["Günün kelimesi", "5 dakika", gununKelimesi, "O gün herkese aynı beş harfli kelime gelir. Tahminleri sırayla öğrencilerden alın, renkler üzerine konuşun."],
  ["Bayrak ve başkent", "10 dakika", bayrakBilmece, "Sınıfı iki gruba ayırın. Cevaptan sonra başkent görünür; diğer grup ülkenin yerini haritada göstersin."],
  ["İlimiz nerede?", "10 dakika", turkiyeHaritasi, "Haritayı tahtada açın. Boyanan ili bilen öğrenci, oraya komşu bir ili de söylesin."],
  ["Saat kaç?", "5 dakika", saatOkuma, "Kollar dönünce sınıf saati birlikte okusun: üçü çeyrek geçiyor. Bir öğrenci cevaba dokunsun."],
  ["Eşini bul", "10 dakika", hafizaKartlari, "1. sınıfta harf, 3. sınıfta çarpım bölümlerini açın. Kartı açan öğrenci harfi veya işlemi sesli okusun."],
  ["Mangala turnuvası", "Bir ders", mangala, "Öğrenciler ikişer oynar. Mangala takımı yetmediğinde tablet veya telefonda iki kişilik oyun açılabilir."],
];

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-3xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, "egitici")} />
      <JsonLd data={breadcrumbs(["Öğretmenler için", path])} />
      <h1 className="font-display text-4xl">Öğretmenler İçin Eğitici Oyunlar</h1>
      <p className="mt-1 text-ink-soft">
        {site.name}’daki oyunlar tarayıcıda açılır. Öğrenciler üye olmaz, uygulama indirmez, bilgi vermez.
      </p>

      <h2>Akıllı tahtada takım yarışı</h2>
      <p className="mb-3">İki, üç veya dört takım aynı soruları aynı anda çözer. Matematikte işlemleri siz seçersiniz: yalnızca toplama, toplama ve çarpma veya hepsi karışık. Yarış bitince yanlış yapılan sorular listelenir.</p>
      <ul className="auto-rows-fr grid-cols-2 gap-3! list-none! p-0! sm:grid-cols-4">
        {races.map((race) => (
          <RaceCard key={race.path} race={race} />
        ))}
      </ul>

      <p className="mt-4">
        <Link href="/akilli-tahta-oyunlari" className="font-bold text-blue underline">Sınıfına göre akıllı tahta oyunları</Link> yarışları o sınıfa uygun ayarla açar.
      </p>

      <h2>Öğrenciye istediğiniz soruları gönderin</h2>
      <p className="mb-3">Birine basılı tutup bağlantısını kopyalayın ve sınıf grubuna gönderin. Açan öğrenci doğrudan o sorularla başlar. Başka bir karışım için oyunda işlemleri seçip “Soruları gönder”e basın.</p>
      <h3>Toplama, çıkarma, çarpma, bölme</h3>
      <ul className="mb-4 flex! list-none! flex-wrap gap-2.5! p-0!">
        {mixes.map(([name, level]) => (
          <li key={name}>
            <a href={`${gamePath(carpimYolu)}?${writeLevel(level)}`} className="tab px-4!">{name}</a>
          </li>
        ))}
      </ul>
      <h3>Çarpım tablosu</h3>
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
        Kâğıtla çalışmak için <Link href="/calisma-kagidi" className="font-bold text-blue underline">kendi çalışma kâğıdınızı hazırlayın</Link> veya{" "}
        <Link href="/carpim-tablosu" className="font-bold text-blue underline">dolu ve boş çarpım tablosunu</Link>,{" "}
        <Link href="/turkiye-haritasi" className="font-bold text-blue underline">numaralı ve boş Türkiye haritasını</Link> yazdırabilirsiniz.
      </p>

      <h2>Sınıf etkinlikleri</h2>
      {activities.map(([name, minutes, game, text]) => (
        <Link key={name} href={gamePath(game)} className="mb-3 flex items-stretch overflow-hidden rounded-3xl bg-paper shadow-leaf">
          <img src={game.cover} alt="" width={160} height={160} loading="lazy" className="w-28 shrink-0 self-stretch object-cover sm:w-40" />
          <span className="min-w-0 self-center p-3 sm:p-4">
            <strong className="block font-display text-2xl leading-none">{name}</strong>
            <span className="font-bold text-red">{minutes} · {game.name}</span>
            <span className="mt-1 block leading-snug">{text}</span>
          </span>
        </Link>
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
