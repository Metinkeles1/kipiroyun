import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarLeaf } from "@/components/CalendarLeaf";
import { CategoryNav } from "@/components/CategoryNav";
import { Greeting } from "@/components/Greeting";
import { GameList } from "@/components/GameList";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { WeekStrip } from "@/components/WeekStrip";
import { categories, categoryPath, gamePath, games } from "@/games";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { gameItems, publisher, webPage, website } from "@/lib/structured";

export const metadata = {
  ...pageMetadata({ title: site.name, description: site.description, path: "/" }),
  title: { absolute: `${site.name}: Çocuklar İçin Ücretsiz Oyunlar` },
};

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-bold text-ink underline">
      {children}
    </Link>
  );
}

export default function Page() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-8 px-4 pb-12 pt-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:pt-4">
      <JsonLd data={website} />
      <JsonLd data={{ "@context": "https://schema.org", ...publisher }} />
      <JsonLd data={webPage(site.name, "/", "site")} />
      <JsonLd data={gameItems(games)} />
      {/* Büyük ekranda takvim, karşılama ve hafta üstte tek banttır; oyunlar altta tam genişliği kullanır. */}
      <div className="max-lg:order-1 lg:row-span-2">
        <CalendarLeaf games={games.map((game) => ({ name: game.name, tagline: game.tagline, href: `${gamePath(game)}#gunun` }))} />
      </div>
      <Greeting />
      <section className="max-lg:order-1">
        <h2 className="mb-3 font-display text-3xl lg:mb-2 lg:text-2xl lg:leading-none">Bu hafta</h2>
        <WeekStrip slugs={games.map((game) => game.slug)} />
      </section>

      <section className="lg:col-span-2">
        <h1 className="mb-3 font-display text-3xl lg:text-4xl">Çocuk Oyunları</h1>
        <div className="mb-4">
          <CategoryNav />
        </div>
        <GameList games={games} wide />
      </section>
      <section className="grid max-w-[65ch] gap-3 text-ink-soft">
        <h2 className="font-display text-3xl leading-none text-ink">İndirmeden, üye olmadan oyna</h2>
        <p>
          {site.name}, telefonda, tablette ve bilgisayarda tarayıcıdan açılan {games.length} ücretsiz oyundan oluşur.
          Bölümleri bitir, yıldız topla, yeni arkadaşlar kazan. Günün oyunları her gece 00:00’da yenilenir.
        </p>
        <p>
          Ders çalışırken <TextLink href={categoryPath("egitici")}>{categories.egitici.title.toLocaleLowerCase("tr")}</TextLink>,
          daha küçük kardeşin için <TextLink href={categoryPath("okul-oncesi")}>{categories["okul-oncesi"].title.toLocaleLowerCase("tr")}</TextLink>,
          arkadaşınla <TextLink href={categoryPath("iki-kisilik")}>{categories["iki-kisilik"].title.toLocaleLowerCase("tr")}</TextLink>,
          tek başına <TextLink href={categoryPath("bulmaca")}>{categories.bulmaca.title.toLocaleLowerCase("tr")}</TextLink> ve{" "}
          <TextLink href={categoryPath("araba")}>{categories.araba.title.toLocaleLowerCase("tr")}</TextLink> seni bekliyor.
        </p>
        <p>
          Anne, baba veya öğretmen misin? <TextLink href="/veliler">Güvenlik ve gizlilik bilgilerini oku.</TextLink>
        </p>
      </section>
      <section>
        <h2 className="mb-3 font-display text-3xl leading-none">Dersler ve sınıflar</h2>
        <GuideNav />
      </section>
    </div>
  );
}
