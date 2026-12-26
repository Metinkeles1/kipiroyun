import Link from "next/link";
import { categories, categoryPath, categorySlugs } from "@/games";
import type { CategorySlug } from "@/games/types";

/** Oyun türleri; çocuk aradığı türe tek dokunuşla gider. */
export function CategoryNav({ current }: { current?: CategorySlug }) {
  return (
    <nav aria-label="Oyun türleri">
      <ul className="flex flex-wrap gap-2.5">
        {categorySlugs
          .filter((slug) => slug !== current)
          .map((slug) => (
            <li key={slug}>
              <Link href={categoryPath(slug)} className="tab px-4!">
                {categories[slug].name}
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}
