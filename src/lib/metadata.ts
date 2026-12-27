import type { Metadata } from "next";
import { site } from "./site";

type Page = { title: string; description: string; path: string; shareImage?: string };

export function pageMetadata(page: Page): Metadata {
  const image = { url: page.shareImage ?? "/paylasim/site.png", width: 1200, height: 630 };

  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      title: page.title,
      description: page.description,
      url: page.path,
      siteName: site.name,
      locale: "tr_TR",
      type: "website",
      images: [image],
    },
    // Google'ın sonuçta görselin büyük hâlini göstermesine izin verir.
    robots: { index: true, follow: true, "max-image-preview": "large" },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}
