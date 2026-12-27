import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { PrintButton } from "@/components/PrintButton";
import { gamePath } from "@/games";
import { carpimYolu } from "@/games/carpim-yolu/meta";
import { mathRace } from "@/games/race/info";
import { hafizaKartlari } from "@/games/hafiza-kartlari/meta";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";
import { tableName } from "@/lib/tableName";

const path = "/carpim-tablosu";
const title = "Çarpım Tablosu: 1’den 10’a, Yazdır ve Oyna";

export const metadata = pageMetadata({
  title,
  description: "1’den 10’a çarpım tablosu, her tablo için kolay ezberleme ipucu, yazdırılabilir dolu ve boş tablo, ücretsiz çarpım oyunu.",
  path,
  shareImage: carpimYolu.shareImage,
});

const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Birden ona her tablonun ipucu */
const tips = [
  "Bir sayı 1 ile çarpılınca değişmez.",
  "Sayının kendisiyle toplamıdır: 2 × 7, 7 + 7 demektir. Sonuçlar hep çifttir.",
  "Önce iki katını bul, sonra sayıyı bir kez daha ekle: 3 × 6 için 12 + 6 = 18.",
  "İki katının iki katıdır: 4 × 7 için 14, sonra 28.",
  "Sonuç 0 veya 5 ile biter. Saatin dakikaları gibi beşer beşer sayılır.",
  "5 katına bir tane daha ekle: 6 × 8 için 40 + 8 = 48.",
  "5 katı ile 2 katını topla: 7 × 8 için 40 + 16 = 56. “5, 6, 7, 8” sırası da bunu hatırlatır: 56 = 7 × 8.",
  "Üç kez ikiye katla: 8 × 6 için 12, 24, 48.",
  "10 katından sayıyı çıkar: 9 × 7 için 70 − 7 = 63. Sonucun rakamları toplanınca 9 eder.",
  "Sayının sonuna 0 koy: 10 × 8 = 80.",
];

function Grid({ blank = false }: { blank?: boolean }) {
  return (
    <table className="times-table">
      <caption>{blank ? "Boş çarpım tablosu" : "Çarpım tablosu"}</caption>
      <thead>
        <tr>
          <th scope="col">×</th>
          {numbers.map((b) => (
            <th key={b} scope="col">{b}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {numbers.map((a) => (
          <tr key={a}>
            <th scope="row">{a}</th>
            {numbers.map((b) => (
              <td key={b} data-square={a === b || undefined}>{blank ? "" : a * b}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, carpimYolu.slug)} />
      <JsonLd data={breadcrumbs(["Çarpım tablosu", path])} />
      <h1 className="font-display text-4xl">Çarpım Tablosu</h1>
      <p className="mb-4 mt-1 max-w-[65ch] text-ink-soft">
        Satır ile sütunun buluştuğu kare, çarpımın sonucudur. Tabloyu yazdırabilir, istediğin sayıyı oyunla çalışabilirsin.
      </p>
      <div data-sheet="dolu" className="max-w-2xl">
        <Grid />
      </div>
      <div data-sheet="bos" className="hidden">
        <Grid blank />
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={gamePath(carpimYolu)} className="button">
          Çarpım oyununu oyna
        </Link>
        <Link href={mathRace.path} className="button-quiet inline-flex items-center">İki kişi yarış</Link>
        <PrintButton sheet="dolu">Tabloyu yazdır</PrintButton>
        <PrintButton sheet="bos">Boş tabloyu yazdır</PrintButton>
      </div>

      <h2>Sayı sayı çarpım tablosu</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {numbers.map((a) => (
          <section key={a} id={`${a}`} className="flex flex-col rounded-3xl bg-paper p-4 shadow-leaf">
            <h3 className="mt-0! font-display text-2xl leading-none">{tableName(a)} Çarpım Tablosu</h3>
            <ul className="my-3 grid-flow-col grid-cols-2 grid-rows-5 gap-1! list-none! p-0! text-lg tabular-nums">
              {numbers.map((b) => (
                <li key={b}>
                  {a} × {b} = <strong>{a * b}</strong>
                </li>
              ))}
            </ul>
            <p className="text-ink-soft">{tips[a - 1]}</p>
            {a > 1 && (
              <a href={`${gamePath(carpimYolu)}?tablo=${a}`} className="text-link mt-auto">
                {tableName(a)} tablosunu oyunla çalış
              </a>
            )}
          </section>
        ))}
      </div>

      <div className="max-w-[70ch]">
        <h2>Çarpım tablosu nasıl kolay ezberlenir?</h2>
        <ol>
          <li>Önce kolay olanları bitir: 1, 2, 5 ve 10. Tablonun yarısından fazlası böylece bilinir.</li>
          <li>Sıra değişince sonuç değişmez. 3 × 8’i biliyorsan 8 × 3’ü de biliyorsun; ezberlenecek soru sayısı neredeyse yarıya iner.</li>
          <li>Aynı sayıların çarpımını öğren: 6 × 6 = 36, 7 × 7 = 49, 8 × 8 = 64. Yanındaki sorular bunlardan bulunur.</li>
          <li>Geriye kalan zor soruları küçük kartlara yaz: 6 × 7, 6 × 8, 7 × 8 gibi.</li>
          <li>Uzun ve seyrek yerine kısa ve sık çalış. Günde 10 dakika yeter.</li>
        </ol>

        <h2>Sık sorulanlar</h2>
        <h3>Hangi tablodan başlamalı?</h3>
        <p>2, 5 ve 10 ile başla, sonra 3 ve 4’e geç. 6, 7, 8 ve 9’u en sona bırak; o zamana kadar bunların çoğunu ters sırasından bilirsin.</p>
        <h3>Çocuğum ezberliyor ama karışık sorunca şaşırıyor. Ne yapmalı?</h3>
        <p>
          Tabloyu hep baştan sona saymak buna yol açar. Soruları karışık sorun.{" "}
          <a href={`${gamePath(carpimYolu)}?tablo=karisik`} className="font-bold text-blue underline">Çarpım Yolu’nun karışık seçeneği</a>{" "}
          bunu yapar ve bilinmeyen soruyu birkaç soru sonra yeniden sorar.
        </p>
        <h3>Sınıfta nasıl kullanılır?</h3>
        <p>
          Akıllı tahtada iki, üç veya dört takımla <Link href={mathRace.path} className="font-bold text-blue underline">matematik yarışı</Link> yapabilirsiniz.
          Boş tabloyu yazdırıp dağıtabilir, istediğiniz tablonun oyun bağlantısını gönderebilirsiniz. Eşleme çalışması için{" "}
          <Link href={gamePath(hafizaKartlari)} className="font-bold text-blue underline">Hafıza Kartları</Link>’nın 21–30. bölümleri de uygundur.
        </p>

        <h2>Diğer ders sayfaları</h2>
        <GuideNav current={path} />
      </div>
    </div>
  );
}
