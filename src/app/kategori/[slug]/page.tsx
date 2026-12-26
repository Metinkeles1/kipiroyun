import type { Metadata } from "next";
import { CategoryNav } from "@/components/CategoryNav";
import { GameList } from "@/components/GameList";
import { categories, categoryPath, categorySlugs, gamesIn } from "@/games";
import type { CategorySlug } from "@/games/types";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return categorySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug as CategorySlug;
  const { title, description } = categories[slug];
  return pageMetadata({ title, description, path: categoryPath(slug) });
}

export default async function Page({ params }: Props) {
  const slug = (await params).slug as CategorySlug;
  const { title, description, about } = categories[slug];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-3 lg:pt-6">
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mb-6 mt-1 text-ink-soft">{description}</p>
      <GameList games={gamesIn(slug)} />
      {about && <p className="mt-8 max-w-[65ch]">{about}</p>}
      <section className="mt-8">
        <h2 className="mb-3 font-display text-2xl leading-none">Başka oyun türleri</h2>
        <CategoryNav current={slug} />
      </section>
    </div>
  );
}
