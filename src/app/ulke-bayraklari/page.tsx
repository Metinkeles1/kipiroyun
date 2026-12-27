import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { PrintButton } from "@/components/PrintButton";
import { gamePath } from "@/games";
import { countries } from "@/games/bayrak-bilmece/countries";
import { bayrakBilmece } from "@/games/bayrak-bilmece/meta";
import { flagRace } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";

const path = "/ulke-bayraklari";
const title = "Ülke Bayrakları ve Başkentleri: Resimli Liste";

export const metadata = pageMetadata({
  title,
  description: `${countries.length} ülkenin bayrağı ve başkenti tek sayfada. Alfabetik resimli liste, akılda tutma ipuçları, yazdırma ve ücretsiz bayrak oyunu.`,
  path,
  shareImage: bayrakBilmece.shareImage,
});

const sorted = countries.toSorted((a, b) => a.name.localeCompare(b.name, "tr"));

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, bayrakBilmece.slug)} />
      <JsonLd data={breadcrumbs(["Ülke bayrakları", path])} />
      <h1 className="font-display text-4xl">Ülke Bayrakları ve Başkentleri</h1>
      <p className="mb-4 mt-1 max-w-[65ch] text-ink-soft">
        Çok tanınan {countries.length} ülkenin bayrağı, adı ve başkenti alfabetik sırayla. Listeyi incele, sonra oyunla kendini dene.
      </p>
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href={gamePath(bayrakBilmece)} className="button">
          Bayrak oyununu oyna
        </Link>
        <Link href={flagRace.path} className="button-quiet inline-flex items-center">İki kişi yarış</Link>
        <PrintButton sheet="bayraklar">Listeyi yazdır</PrintButton>
      </div>
      <div data-sheet="bayraklar">
        <ul className="flag-list grid-cols-2 gap-3! list-none! p-0! sm:grid-cols-3 lg:grid-cols-5">
          {sorted.map(({ code, name, capital }, index) => (
            <li key={code} className="rounded-2xl bg-paper p-3 shadow-leaf">
              <img
                src={`/bayraklar/${code}.svg`}
                alt={`${name} bayrağı`}
                width={160}
                height={120}
                loading={index < 6 ? "eager" : "lazy"}
                className="mb-2 aspect-4/3 w-full rounded-lg border border-ink/15"
              />
              <strong className="block leading-tight">{name}</strong>
              <span className="text-ink-soft">{capital}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="max-w-[70ch]">
        <h2>Bayraklar nasıl akılda kalır?</h2>
        <ul>
          <li>Benzerleri birlikte öğren. Danimarka, İsveç, Norveç, Finlandiya ve İzlanda’nın bayrağında yana kaymış bir haç vardır; yalnızca renkler değişir.</li>
          <li>Ay ve yıldızı ara: Türkiye, Azerbaycan, Pakistan, Tunus ve Özbekistan’ın bayrağında ikisi de bulunur.</li>
          <li>Şekli ülkeyle eşle: Kanada’da akçaağaç yaprağı, Japonya’da güneşi anlatan kırmızı daire vardır.</li>
          <li>Çizgilerin yönüne bak: Fransa ve İtalya’da çizgiler dikey, Almanya ve Hollanda’da yataydır.</li>
        </ul>

        <h2>Başkentlerde sık karıştırılanlar</h2>
        <p>En büyük veya en ünlü şehir her zaman başkent değildir.</p>
        <ul>
          <li>Türkiye’nin başkenti İstanbul değil, <strong>Ankara</strong>’dır.</li>
          <li>Avustralya’nın başkenti Sidney değil, <strong>Kanberra</strong>’dır.</li>
          <li>Kanada’nın başkenti Toronto değil, <strong>Ottava</strong>’dır.</li>
          <li>Brezilya’nın başkenti Rio de Janeiro değil, <strong>Brasilia</strong>’dır.</li>
          <li>İsviçre’nin başkenti Zürih değil, <strong>Bern</strong>’dir.</li>
          <li>Güney Afrika’nın üç başkenti vardır: Pretoria, Cape Town ve Bloemfontein. Listede hükümetin bulunduğu Pretoria yazar.</li>
        </ul>

        <h2>Diğer ders sayfaları</h2>
        <GuideNav current={path} />
      </div>
    </div>
  );
}
