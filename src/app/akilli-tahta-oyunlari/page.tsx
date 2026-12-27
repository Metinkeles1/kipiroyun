import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { gamePath } from "@/games";
import { writeLevel, type Level } from "@/games/carpim-yolu/rules";
import { dortlu } from "@/games/dortlu/meta";
import { gununKelimesi } from "@/games/gunun-kelimesi/meta";
import { hafizaKartlari } from "@/games/hafiza-kartlari/meta";
import { boyama } from "@/games/boyama/meta";
import { mangala } from "@/games/mangala/meta";
import { clockRace, flagRace, mapRace, mathRace, shadowRace, type RaceInfo } from "@/games/race/info";
import type { GameMeta } from "@/games/types";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";

const path = "/akilli-tahta-oyunlari";
const title = "Akıllı Tahta Oyunları: 1, 2, 3, 4. Sınıf ve Okul Öncesi";

export const metadata = pageMetadata({
  title,
  description: "Akıllı tahtada bütün sınıfla oynanan ücretsiz oyunlar: matematik, saat, harita ve bayrak yarışması. Sınıfına göre hazır ayarla açılır, üyelik yok.",
  path,
  shareImage: mathRace.shareImage,
});

type Item = { href: string; cover: string; name: string; text: string };
const math = (name: string, level: Partial<Level> & Pick<Level, "ops">, text: string): Item => ({
  href: `${mathRace.path}?${writeLevel({ table: null, limit: 100, ...level })}`,
  cover: mathRace.cover,
  name,
  text,
});
const race = ({ path, cover }: RaceInfo, level: string, name: string, text: string): Item => ({ href: `${path}?duzey=${level}`, cover, name, text });
const single = (game: GameMeta, text: string): Item => ({ href: gamePath(game), cover: game.cover, name: game.name, text });

/** Bağlantılar yarışı o sınıfa uygun ayarla açar. */
const classes: { id: string; name: string; items: Item[] }[] = [
  {
    id: "okul-oncesi",
    name: "Okul öncesi",
    items: [
      race(shadowRace, "duz", "Gölge yarışı", "İki çocuk gölgenin sahibine dokunur. Okuma gerekmez."),
      single(hafizaKartlari, "İlk 10 bölüm resimlidir. Her çocuk sırayla iki kart açsın."),
      single(boyama, "Resmi birlikte seçin, her çocuk bir parçayı boyasın."),
    ],
  },
  {
    id: "1-sinif",
    name: "1. sınıf",
    items: [
      math("20’ye kadar toplama", { ops: ["toplama"], limit: 20 }, "İki takım aynı toplamaları çözer."),
      math("20’ye kadar toplama ve çıkarma", { ops: ["toplama", "cikarma"], limit: 20 }, "İki işlem karışık gelir."),
      race(clockRace, "yarim", "Tam ve yarım saatler", "Kısa kol saati, uzun kol dakikayı gösterir."),
    ],
  },
  {
    id: "2-sinif",
    name: "2. sınıf",
    items: [
      math("100’e kadar toplama ve çıkarma", { ops: ["toplama", "cikarma"] }, "Hesabı kâğıtta yapıp dokunabilirler."),
      math("5’ler çarpım tablosu", { ops: ["carpma"], table: 5 }, "2’ler ve 10’lar için tabloyu yarıştan önce değiştirin."),
      race(clockRace, "ceyrek", "Çeyrek geçiyor, çeyrek var", "Cevabı bulan öğrenci saati sesli okusun."),
    ],
  },
  {
    id: "3-sinif",
    name: "3. sınıf",
    items: [
      math("Karışık çarpım tablosu", { ops: ["carpma"] }, "Bütün tablolar karışık gelir."),
      math("Çarpma ve bölme", { ops: ["carpma", "bolme"] }, "6 × 7 ile 42 ÷ 6 yan yana çalışılır."),
      race(clockRace, "bes", "Beşer dakikalı saatler", "Dokuzu yirmi geçiyor, ona yirmi beş var."),
      race(flagRace, "kolay", "Bayrak yarışması", "Cevabı bulan takım ülkenin yerini haritada göstersin."),
    ],
  },
  {
    id: "4-sinif",
    name: "4. sınıf",
    items: [
      math("Dört işlem karışık", { ops: ["toplama", "cikarma", "carpma", "bolme"] }, "Ders başında 10 doğruluk bir yarış yeter."),
      race(mapRace, "bolge", "7 bölge yarışması", "İllere geçmeden önce bölgelerle ısının."),
      race(mapRace, "kolay", "İl bulma yarışması", "Tanınan 20 ille başlar; yarıştan önce 81 ili de seçebilirsiniz."),
      single(gununKelimesi, "Günün beş harfli kelimesini sınıfça bulun. Tahminleri sırayla alın."),
    ],
  },
  {
    id: "her-sinif",
    name: "Her sınıf",
    items: [
      single(dortlu, "İki takım sırayla taş bırakır, dördü yan yana getiren kazanır."),
      single(mangala, "Türk zekâ oyunu. İki takım aynı tahtada oynar."),
    ],
  },
];

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, mathRace.image)} />
      <JsonLd data={breadcrumbs(["Akıllı tahta oyunları", path])} />
      <h1 className="font-display text-4xl">Akıllı Tahta Oyunları</h1>
      <p className="mb-4 mt-1 max-w-[65ch] text-ink-soft">
        Sınıfınızı seçin, oyuna dokunun. Yarışlar o sınıfa uygun ayarla açılır; isterseniz başlamadan değiştirirsiniz.
      </p>
      <nav aria-label="Sınıflar" className="flex flex-wrap gap-2.5">
        {classes.map(({ id, name }) => (
          <a key={id} href={`#${id}`} className="tab px-4!">{name}</a>
        ))}
      </nav>

      {classes.map(({ id, name, items }) => (
        <section key={id}>
          <h2 id={id} className="scroll-mt-4">{name}</h2>
          <ul className="list-none! gap-3! p-0! sm:grid-cols-2">
            {items.map(({ href, cover, name, text }) => (
              <li key={name}>
                <a href={href} className="flex h-full items-stretch overflow-hidden rounded-3xl bg-paper shadow-leaf">
                  <img src={cover} alt="" width={120} height={120} loading="lazy" className="w-28 shrink-0 self-stretch object-cover" />
                  <span className="min-w-0 self-center p-3">
                    <strong className="block font-display text-2xl leading-none">{name}</strong>
                    <span className="mt-1 block leading-snug">{text}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="max-w-[70ch]">
        <h2>Tahtada ilk kez açmadan önce</h2>
        <ol>
          <li>Oyunu teneffüste bir kez açın. Sayfa açılmıyorsa tahtadaki başka bir tarayıcıyı deneyin.</li>
          <li>Klavye varsa F11 tuşu, tek kişilik oyunlarda da oyunun üstündeki düğme tam ekran yapar.</li>
          <li>Takım sayısı kadar öğrenci aynı anda dokunup denesin. Tahta hepsini algılamıyorsa sıra ile oynatın veya klavyeyi kullanın.</li>
          <li>Ses kapalı başlar. İsterseniz hoparlör simgesinden açın.</li>
        </ol>
        <h2>30 kişilik sınıfta nasıl oynanır?</h2>
        <p>
          Sınıfı iki, üç veya dört takıma bölün; yarıştan önce takım sayısını seçin. Tahtaya her takımdan bir öğrenci gelsin, her üç soruda bir değişsin. Yerindekiler cevabı söylemesin, kâğıda
          yazsın. Yarış bitince ekranda yanlış yapılan sorular listelenir; onları birlikte çözün.
        </p>
        <h2>Sık sorulanlar</h2>
        <h3>Uygulama indirmek gerekir mi?</h3>
        <p>Hayır. Oyunlar tarayıcıda açılır. Üyelik, okul kodu veya öğrenci adı istenmez.</p>
        <h3>İnternet kesilirse ne olur?</h3>
        <p>Geri sayım başladıktan sonra yarış internet istemez. Yeni bir oyun açmak için bağlantı gerekir.</p>
        <h3>Öğrenciler evde aynı soruları çözebilir mi?</h3>
        <p>
          Evet. <Link href="/ogretmenler" className="font-bold text-blue underline">Öğretmenler sayfasındaki</Link> bağlantıyı sınıf grubuna gönderin.
        </p>

        <h2>Diğer ders sayfaları</h2>
        <GuideNav current={path} />
      </div>
    </div>
  );
}
