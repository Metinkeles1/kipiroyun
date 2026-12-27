import Link from "next/link";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { mathRace } from "@/games/race/info";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, webPage } from "@/lib/structured";
import { Worksheet } from "./Worksheet";

const path = "/calisma-kagidi";
const title = "Matematik Çalışma Kağıdı Hazırla: Yazdır veya PDF";

export const metadata = pageMetadata({
  title,
  description: "Toplama, çıkarma, çarpma, bölme ve saat okuma çalışma kağıdını kendin hazırla. Cevap anahtarıyla yazdır veya PDF kaydet. Ücretsiz, üyelik yok.",
  path,
  shareImage: "/paylasim/kategori-matematik.png",
});

export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-3xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={webPage(title, path, "matematik")} />
      <JsonLd data={breadcrumbs(["Çalışma kâğıdı hazırla", path])} />
      <h1 className="font-display text-4xl">Matematik Çalışma Kâğıdı Hazırla</h1>
      <p className="mb-4 mt-1 text-ink-soft">Konuyu seçin, kâğıt aşağıda hemen oluşur. Her seferinde başka sorular gelir.</p>
      <Worksheet />

      <h2>Hangi sınıfa ne verilir?</h2>
      <ul>
        <li><strong>1. sınıf:</strong> 10’a ve 20’ye kadar toplama ve çıkarma, tam ve yarım saatler.</li>
        <li><strong>2. sınıf:</strong> 100’e kadar toplama ve çıkarma (alt alta), 2’ler, 5’ler ve 10’lar, çeyrek saatler.</li>
        <li><strong>3. sınıf:</strong> karışık çarpma, çarpma ve bölme birlikte, 1000’e kadar toplama ve çıkarma, beşer dakikalı saatler.</li>
        <li><strong>4. sınıf:</strong> dört işlem karışık, kısa ısınma çalışması olarak.</li>
      </ul>

      <h2>Sık sorulanlar</h2>
      <h3>PDF olarak nasıl kaydederim?</h3>
      <p>“Yazdır”a basın. Açılan pencerede yazıcı yerine “PDF olarak kaydet”i seçin.</p>
      <h3>Her öğrenciye ayrı kâğıt verebilir miyim?</h3>
      <p>Evet. Bir kâğıdı yazdırın, “Soruları değiştir”e basın, yenisini yazdırın. Her kâğıdın cevap anahtarı kendi sorularına göredir.</p>
      <h3>Aynı kâğıtta soru yinelenir mi?</h3>
      <p>Seçtiğiniz konuda yeterli soru varsa yinelenmez. Tek bir çarpım tablosunda yalnızca 10 soru vardır; 20 soruluk kâğıtta her biri iki kez gelir.</p>
      <h3>Aynı soruları tahtada oynatabilir miyim?</h3>
      <p>
        Evet. <Link href={mathRace.path} className="font-bold text-blue underline">Matematik Yarışı</Link> aynı işlem seçimiyle iki, üç veya dört takımı yarıştırır.
      </p>

      <h2>Diğer ders sayfaları</h2>
      <GuideNav current={path} />
    </div>
  );
}
