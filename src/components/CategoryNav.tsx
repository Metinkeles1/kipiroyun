import Link from "next/link";
import { categories, categoryPath, categorySlugs } from "@/games";
import type { CategorySlug } from "@/games/types";

/** Oyun türleri; çocuk aradığı türe tek dokunuşla gider. `compact`: telefonda yana kayan tek satır. */
export function CategoryNav({ current, compact = false }: { current?: CategorySlug; compact?: boolean }) {
  return (
    <nav aria-label="Oyun türleri">
      <ul className={compact ? "category-row" : "flex flex-wrap gap-2.5"}>
        {categorySlugs
          .filter((slug) => slug !== current)
          .map((slug) => (
            <li key={slug}>
              <Link href={categoryPath(slug)} className={`tab whitespace-nowrap ${compact ? "px-3!" : "px-4!"}`}>
                {categories[slug].name}
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}
