"use client";

import dynamic from "next/dynamic";
import { useAfterFirstPaint } from "@/lib/useAfterFirstPaint";
import { BoardLoading } from "./BoardLoading";

/** Her oyunun kodu yalnızca kendi sayfasında iner. */
const loaders = {
  "renk-siralama": dynamic(() => import("@/games/renk-siralama/Game"), { ssr: false, loading: BoardLoading }),
  "engelden-kac": dynamic(() => import("@/games/engelden-kac/Game"), { ssr: false, loading: BoardLoading }),
  mangala: dynamic(() => import("@/games/mangala/Game"), { ssr: false, loading: BoardLoading }),
  "blok-yerlestirme": dynamic(() => import("@/games/blok-yerlestirme/Game"), { ssr: false, loading: BoardLoading }),
  "dokuz-tas": dynamic(() => import("@/games/dokuz-tas/Game"), { ssr: false, loading: BoardLoading }),
  "gunun-kelimesi": dynamic(() => import("@/games/gunun-kelimesi/Game"), { ssr: false, loading: BoardLoading }),
  "gunun-pisti": dynamic(() => import("@/games/gunun-pisti/Game"), { ssr: false, loading: BoardLoading }),
  "otoparktan-cik": dynamic(() => import("@/games/otoparktan-cik/Game"), { ssr: false, loading: BoardLoading }),
  "tepe-yolu": dynamic(() => import("@/games/tepe-yolu/Game"), { ssr: false, loading: BoardLoading }),
  "tirtil-kacisi": dynamic(() => import("@/games/tirtil-kacisi/Game"), { ssr: false, loading: BoardLoading }),
  "cop-adam-kralligi": dynamic(() => import("@/games/cop-adam-kralligi/Game"), { ssr: false, loading: BoardLoading }),
  "sayi-birlestirme": dynamic(() => import("@/games/sayi-birlestirme/Game"), { ssr: false, loading: BoardLoading }),
  "tuvalet-canavarlari": dynamic(() => import("@/games/tuvalet-canavarlari/Game"), { ssr: false, loading: BoardLoading }),
  "zombi-yolu": dynamic(() => import("@/games/zombi-yolu/Game"), { ssr: false, loading: BoardLoading }),
  "ritim-tuslari": dynamic(() => import("@/games/ritim-tuslari/Game"), { ssr: false, loading: BoardLoading }),
  "meyve-dilimle": dynamic(() => import("@/games/meyve-dilimle/Game"), { ssr: false, loading: BoardLoading }),
  "bayrak-bilmece": dynamic(() => import("@/games/bayrak-bilmece/Game"), { ssr: false, loading: BoardLoading }),
  "turkiye-haritasi": dynamic(() => import("@/games/turkiye-haritasi/Game"), { ssr: false, loading: BoardLoading }),
  "saat-okuma": dynamic(() => import("@/games/saat-okuma/Game"), { ssr: false, loading: BoardLoading }),
  boyama: dynamic(() => import("@/games/boyama/Game"), { ssr: false, loading: BoardLoading }),
  "mahalle-kosusu": dynamic(() => import("@/games/mahalle-kosusu/Game"), { ssr: false, loading: BoardLoading }),
  "kahraman-boyama": dynamic(() => import("@/games/kahraman-boyama/Game"), { ssr: false, loading: BoardLoading }),
  "golge-bul": dynamic(() => import("@/games/golge-bul/Game"), { ssr: false, loading: BoardLoading }),
  "kahramanini-yap": dynamic(() => import("@/games/kahramanini-yap/Game"), { ssr: false, loading: BoardLoading }),
  "carpim-yolu": dynamic(() => import("@/games/carpim-yolu/Game"), { ssr: false, loading: BoardLoading }),
  "kar-rallisi": dynamic(() => import("@/games/kar-rallisi/Game"), { ssr: false, loading: BoardLoading }),
  "obur-delik": dynamic(() => import("@/games/obur-delik/Game"), { ssr: false, loading: BoardLoading }),
  "turkiye-turu": dynamic(() => import("@/games/turkiye-turu/Game"), { ssr: false, loading: BoardLoading }),
  kule: dynamic(() => import("@/games/kule/Game"), { ssr: false, loading: BoardLoading }),
  penalti: dynamic(() => import("@/games/penalti/Game"), { ssr: false, loading: BoardLoading }),
  dortlu: dynamic(() => import("@/games/dortlu/Game"), { ssr: false, loading: BoardLoading }),
  "hafiza-kartlari": dynamic(() => import("@/games/hafiza-kartlari/Game"), { ssr: false, loading: BoardLoading }),
  "slime-atolyesi": dynamic(() => import("@/games/slime-atolyesi/Game"), { ssr: false, loading: BoardLoading }),
  "kediyi-yakala": dynamic(() => import("@/games/kediyi-yakala/Game"), { ssr: false, loading: BoardLoading }),
};

export type PlayableSlug = keyof typeof loaders;

export function GameLoader({ slug }: { slug: PlayableSlug }) {
  const Game = loaders[slug];
  return useAfterFirstPaint() ? <Game /> : <BoardLoading />;
}
