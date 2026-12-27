import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryNav } from "@/components/CategoryNav";
import { DailyCard } from "@/components/DailyCard";
import { Greeting } from "@/components/Greeting";
import { GameList } from "@/components/GameList";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { RacesCard } from "@/components/RaceCard";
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
    <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-8 px-4 pb-12 pt-2 lg:grid-cols-2">
      <JsonLd data={website} />
      <JsonLd data={{ "@context": "https://schema.org", ...publisher }} />
      <JsonLd data={webPage(site.name, "/", "site")} />
      <JsonLd data={gameItems(games)} />
      {/* Sayfa doğrudan oyunlarla açılır; yıldız ve hafta bilgisi listenin altındadır. */}
      <section className="min-w-0 lg:col-span-2">
        <h1 className="mb-2 font-display text-3xl leading-none lg:text-4xl lg:leading-none">Çocuk Oyunları</h1>
        <div className="mb-3">
          <CategoryNav compact />
        </div>
        <GameList games={games} wide>
          <DailyCard games={games.map((game) => ({ name: game.name, cover: game.cover, href: `${gamePath(game)}#gunun` }))} />
          <RacesCard />
        </GameList>
      </section>
      <Greeting />
      <section>
        <h2 className="mb-2 font-display text-2xl leading-none">Bu hafta</h2>
        <WeekStrip slugs={games.map((game) => game.slug)} />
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
