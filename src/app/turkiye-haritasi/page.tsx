import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { PrintButton } from "@/components/PrintButton";
import { TurkeyMap } from "@/components/TurkeyMap";
import { gamePath } from "@/games";
import { mapRace } from "@/games/race/info";
import { turkiyeHaritasi } from "@/games/turkiye-haritasi/meta";
import { REGIONS, REGION_COLORS, inRegion, provinces } from "@/games/turkiye-haritasi/provinces";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";

const path = "/turkiye-haritasi";
const title = "Türkiye Haritası: 81 İl, Plaka, Bölge, Boş Harita";

export const metadata = pageMetadata({
  title,
  description: "Plaka numaralı ve bölgelere göre renkli Türkiye haritası, 81 ilin listesi, yazdırılabilir boş (dilsiz) harita ve ücretsiz il bulma oyunu.",
  path,
  shareImage: turkiyeHaritasi.shareImage,
});

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, turkiyeHaritasi.slug)} />
      <JsonLd data={breadcrumbs(["Türkiye haritası", path])} />
      <h1 className="font-display text-4xl">Türkiye Haritası: 81 İl ve 7 Bölge</h1>
      <p className="mb-4 mt-1 max-w-[65ch] text-ink-soft">
        Haritadaki sayılar plaka numarasıdır, renkler bölgeleri gösterir. İllerin adları haritanın altındaki listededir.
      </p>
      <div className="mb-4 flex flex-wrap gap-3">
        <Link href={gamePath(turkiyeHaritasi)} className="button">İl bulma oyununu oyna</Link>
        <Link href={mapRace.path} className="button-quiet inline-flex items-center">İki kişi yarış</Link>
        <PrintButton sheet="dolu">Haritayı yazdır</PrintButton>
        <PrintButton sheet="bos">Boş haritayı yazdır</PrintButton>
      </div>

      <div data-sheet="dolu" className="map-sheet">
        <div className="map-scroll">
          <TurkeyMap label="Plaka numaralı Türkiye haritası" fill={(plate) => REGION_COLORS[provinces[plate - 1].region]}>
            <g fontSize="12" fontWeight="700" textAnchor="middle" fill="#182230">
              {provinces.map(({ plate, x, y }) => (
                <text key={plate} x={x} y={y + 4}>{plate}</text>
              ))}
            </g>
          </TurkeyMap>
        </div>
        <div className="region-lists sm:grid-cols-2">
          {REGIONS.map((region, i) => (
            <section key={region}>
              <h2>
                <span className="mr-2 inline-block size-4 rounded" style={{ background: REGION_COLORS[i] }} />
                {region} ({inRegion(i).length} il)
              </h2>
              <p>
                {inRegion(i).map(({ plate, name }) => `${String(plate).padStart(2, "0")} ${name}`).join(", ")}
              </p>
            </section>
          ))}
        </div>
      </div>
      <div data-sheet="bos" className="map-sheet hidden">
        <p className="map-blank-name">Adı soyadı: ........................................................</p>
        <TurkeyMap label="Boş Türkiye haritası" fill={() => "#ffffff"} />
      </div>

      <div className="max-w-[70ch]">
        <h2>İller haritada nasıl akılda kalır?</h2>
        <ol>
          <li>Kendi ilini bul, sonra komşularını sırayla say. Öğrendiğin yer her gün biraz genişlesin.</li>
          <li>Bölge bölge çalış. Önce 8 ili olan Ege ve Akdeniz’i bitir, 18 ili olan Karadeniz’i sona bırak.</li>
          <li>Kıyıdan içeri git: Karadeniz kıyısını Kırklareli’nden Artvin’e kadar parmağınla izle.</li>
          <li>İli bildiğin bir şeyle eşle: Rize ve çay, Malatya ve kayısı, Nevşehir ve peribacaları gibi.</li>
          <li>Boş haritayı yazdır, bildiklerini yaz. Eksikleri ertesi gün başka renkle tamamla.</li>
        </ol>
      </div>

      <h2>81 il ve nesiyle tanınır?</h2>
      <ul className="grid-cols-1 gap-x-6 gap-y-1! list-none! p-0! sm:grid-cols-2 lg:grid-cols-3">
        {provinces.map(({ plate, name, known }) => (
          <li key={plate}>
            <strong>{String(plate).padStart(2, "0")} {name}:</strong> {known}
          </li>
        ))}
      </ul>

      <div className="max-w-[70ch]">
        <h2>Sık sorulanlar</h2>
        <h3>Türkiye’de kaç il ve kaç bölge var?</h3>
        <p>81 il ve 7 coğrafi bölge vardır. En çok il Karadeniz Bölgesi’ndedir: 18.</p>
        <h3>Plakalar neden tam alfabetik değil?</h3>
        <p>
          İlk 67 plaka, numaralar verildiği dönemdeki il adlarının sırasına göredir. 68 Aksaray’dan 81 Düzce’ye kadar olanlar sonradan il
          olmuştur ve il oldukları sırayla numara almıştır.
        </p>
        <h3>Dilsiz harita nedir?</h3>
        <p>Üzerinde ad ve numara olmayan, yalnızca sınırların göründüğü haritadır. Öğrenci adları kendisi yazar. “Boş haritayı yazdır” düğmesi bunu verir.</p>
        <h3>Bir il iki bölgede olabilir mi?</h3>
        <p>Evet. Bazı illerin toprakları iki bölgeye yayılır. Bu listede her il, genellikle birlikte sayıldığı bölgede yer alır.</p>
        <h3>Harita resmî mi?</h3>
        <p>Hayır. Sınırlar kamuya açık Natural Earth verisinden alınıp sadeleştirildi; öğrenmek içindir.</p>

        <h2>Diğer ders sayfaları</h2>
        <GuideNav current={path} />
      </div>
    </div>
  );
}
