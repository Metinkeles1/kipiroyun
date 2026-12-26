import { gamePath } from "@/games";
import type { GameMeta } from "@/games/types";
import { site } from "./site";

const context = "https://schema.org";
const home = `${site.url}/`;

/** Oyunların ve sitenin yayıncısı. */
export const publisher = { "@type": "Organization", "@id": `${home}#yayinci`, name: site.name, url: home, logo: `${site.url}/simge-512.png` };

/** Google, arama sonucundaki site adını buradan okur. */
export const website = {
  "@context": context,
  "@type": "WebSite",
  name: site.name,
  alternateName: ["Kıpıroyun", "kipiroyun.com"],
  url: home,
  description: site.description,
  inLanguage: "tr",
  publisher: { "@id": publisher["@id"] },
};

/** Ana sayfadan bu sayfaya giden yol. */
export const breadcrumbs = (...trail: [name: string, path: string][]) => ({
  "@context": context,
  "@type": "BreadcrumbList",
  itemListElement: [[site.name, "/"], ...trail].map(([name, path], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: site.url + path,
  })),
});

export const gameItems = (games: GameMeta[]) => ({
  "@context": context,
  "@type": "ItemList",
  itemListElement: games.map((game, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: game.name,
    url: site.url + gamePath(game),
  })),
});
