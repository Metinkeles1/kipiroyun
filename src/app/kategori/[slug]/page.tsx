import type { Metadata } from "next";
import { CategoryNav } from "@/components/CategoryNav";
import { GameList } from "@/components/GameList";
import { GuideNav } from "@/components/GuideNav";
import { JsonLd } from "@/components/JsonLd";
import { RaceCard } from "@/components/RaceCard";
import { categories, categoryPath, categorySlugs, gamesIn } from "@/games";
import { races } from "@/games/race/info";
import type { CategorySlug } from "@/games/types";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs, gameItems, webPage } from "@/lib/structured";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return categorySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug as CategorySlug;
  const { pageTitle, description } = categories[slug];
  return pageMetadata({ title: pageTitle, description, path: categoryPath(slug), shareImage: `/paylasim/kategori-${slug}.png` });
}

export default async function Page({ params }: Props) {
  const slug = (await params).slug as CategorySlug;
  const { title, description, about } = categories[slug];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <JsonLd data={breadcrumbs([title, categoryPath(slug)])} />
      <JsonLd data={webPage(title, categoryPath(slug), slug)} />
      <JsonLd data={gameItems(gamesIn(slug))} />
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mb-6 mt-1 text-ink-soft">{description}</p>
      <GameList games={gamesIn(slug)}>
        {races.filter((race) => race.categories.includes(slug)).map((race) => (
          <RaceCard key={race.path} race={race} />
        ))}
      </GameList>
      <p className="mt-8 max-w-[65ch]">{about}</p>
      {(slug === "egitici" || slug === "matematik" || slug === "okul-oncesi") && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-2xl leading-none">Dersler ve sınıflar</h2>
          <GuideNav />
        </section>
      )}
      <section className="mt-8">
        <h2 className="mb-3 font-display text-2xl leading-none">Başka oyun türleri</h2>
        <CategoryNav current={slug} />
      </section>
    </div>
  );
}
