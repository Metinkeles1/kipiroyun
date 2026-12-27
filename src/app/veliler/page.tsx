import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Veliler İçin: Güvenlik ve Gizlilik",
  description: `${site.name} çocuklar için nasıl güvenli? Üyelik, sohbet ve satın alma yok. Hangi bilgilerin nerede saklandığını buradan oku.`,
  path: "/veliler",
});

// Buradaki her cümle sitenin bugünkü hâlini anlatır: analiz veya reklam eklenince önce burası güncellenir.
export default function Page() {
  return (
    <div className="guide mx-auto w-full max-w-[70ch] px-4 pb-12 pt-3 lg:pt-6">
      <h1 className="font-display text-4xl">Veliler İçin: Güvenlik ve Gizlilik</h1>
      <p>{site.name}, çocukların tarayıcıdan açıp oynadığı ücretsiz oyunlardan oluşur. Çocuğunuzun neyle karşılaşacağını burada bulabilirsiniz.</p>

      <h2>Çocuğunuz neyle karşılaşır?</h2>
      <ul>
        <li>Üyelik yoktur. Ad, e-posta, telefon veya yaş sorulmaz.</li>
        <li>Sohbet, yorum ve internetten yabancı biriyle oynama yoktur. İki kişilik oyunlar aynı telefonda oynanır.</li>
        <li>Satın alma yoktur. Araçlar ve arkadaşlar yalnızca oyunda kazanılan yıldızlarla açılır.</li>
        <li>Şu anda reklam yoktur.</li>
        <li>Oyunlarda kan yoktur. Çöp Adam Krallığı’nda çizgi film tarzında savaş, Zombi Yolu’nda komik zombiler bulunur.</li>
        <li>Ses varsayılan olarak kapalıdır.</li>
      </ul>

      <h2>Hangi bilgiler saklanır?</h2>
      <p>
        Yıldızlar, rekorlar, seri, ayarlar ve yarım kalan oyun yalnızca kullandığınız tarayıcıda saklanır; bize
        gönderilmez. Tarayıcının site verilerini silerseniz bunlar da silinir ve geri getirilemez.
      </p>
      <p>
        Site, Cloudflare üzerinden yayınlanır. Cloudflare, sayfayı size ulaştırmak ve siteyi saldırılardan korumak için
        IP adresi ve tarayıcı türü gibi teknik bağlantı bilgilerini işler.
      </p>
      <p>
        Hangi sayfaların kaç kez açıldığını Cloudflare Web Analytics ile ölçeriz. Açılan sayfa, gelinen site, ülke,
        tarayıcı ve cihaz türü ile sayfanın açılış hızı toplu sayılar olarak görünür. Bu ölçüm çerez kullanmaz,
        çocuğunuzun kim olduğunu bize göstermez ve reklam için kullanılmaz. Oyundaki puanlar ölçüme dahil değildir.
      </p>
      <p>Paylaş düğmesi yalnızca siz basınca çalışır. Sonucu nereye göndereceğinizi siz seçersiniz.</p>

      <h2>Bir şey değişirse</h2>
      <p>Siteye reklam veya bilgi işleyen başka bir hizmet eklenirse bu sayfa da güncellenir.</p>

      <h2>Öğretmenler için</h2>
      <p>
        Çarpım Yolu’nda bir tablo seçip bağlantısını sınıfa gönderebilirsiniz. Öğrenci bağlantıya dokununca üye olmadan
        doğrudan o tabloyla oynar.{" "}
        <Link href="/ogretmenler" className="font-bold text-blue underline">Sınıf etkinlikleri ve hazır bağlantılar</Link>
      </p>
    </div>
  );
}
