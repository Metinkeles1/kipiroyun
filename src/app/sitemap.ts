import type { MetadataRoute } from "next";
import { categoryPath, categorySlugs, gamePath, games, searchImage } from "@/games";
import { guides } from "@/lib/guides";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [path: string, image?: string][] = [
    ["/", "site"],
    ["/arkadaslar"],
    ["/veliler"],
    ...guides.map(({ path, image }): [string, string] => [path, image]),
    ...games.map((game): [string, string] => [gamePath(game), game.slug]),
    ...categorySlugs.map((slug): [string, string] => [categoryPath(slug), slug]),
  ];
  return pages.map(([path, image]) => ({
    url: new URL(path, site.url).href,
    ...(image && { images: [site.url + searchImage(image)] }),
  }));
}
