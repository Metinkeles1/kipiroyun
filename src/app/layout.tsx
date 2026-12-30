import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Buddy } from "@/components/Buddy";
import { HomeLink } from "@/components/HomeLink";
import { Clouds, Hills } from "@/components/Scenery";
import { categories, categoryPath, categorySlugs } from "@/games";
import { buddies } from "@/lib/buddies";
import { guides } from "@/lib/guides";
import { site } from "@/lib/site";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#bfe7ff" },
    { media: "(prefers-color-scheme: dark)", color: "#141a44" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={fontVariables}>
      <body className="flex min-h-svh flex-col font-sans text-ink antialiased">
        <Clouds />
        <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-1 lg:pt-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1 font-display text-2xl">
            <Buddy buddy={buddies[0]} className="-my-1 size-10" />
            {site.name}
          </Link>
          <HomeLink />
        </header>
        <main className="relative grow">{children}</main>
        <Hills />
        <footer className="bg-grass text-grass-ink">
          <nav aria-label="Bütün sayfalar" className="mx-auto flex w-full max-w-5xl flex-wrap gap-x-5 px-4 pb-6">
            {categorySlugs.map((slug) => (
              <Link key={slug} href={categoryPath(slug)} className="inline-flex min-h-11 items-center font-bold underline">
                {categories[slug].title}
              </Link>
            ))}
            {guides.map(({ path, name }) => (
              <Link key={path} href={path} className="inline-flex min-h-11 items-center font-bold underline">
                {name}
              </Link>
            ))}
            <Link href="/arkadaslar" className="inline-flex min-h-11 items-center font-bold underline">
              Arkadaşlarım
            </Link>
            <Link href="/veliler" className="inline-flex min-h-11 items-center font-bold underline">
              Veliler ve gizlilik
            </Link>
            <a href="/lisanslar.txt" className="inline-flex min-h-11 items-center font-bold underline">
              Açık kaynak lisansları
            </a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
