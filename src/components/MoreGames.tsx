"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gamePath, games } from "@/games";
import { suggestGames } from "@/lib/suggest";
import { useStars } from "@/lib/useStars";

/** Yana kayan oyun kartları; oyuncu ana sayfaya dönmeden başka oyuna geçer. */
export function MoreGames({ slug, limit }: { slug: string; limit?: number }) {
  const { byGame } = useStars();
  const listRef = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(false);

  // Tarayıcı, yana kayan listede görünmeyen resimleri bekletir ve kaydırınca kart boş kalır.
  // Liste ekrana yaklaşınca bütün kapaklar yüklenir.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "400px" },
    );
    observer.observe(listRef.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <ul ref={listRef} className="more-games">
      {suggestGames(games, slug, byGame).slice(0, limit).map((game) => (
        <li key={game.slug}>
          <Link href={gamePath(game)} className="more-game">
            <img src={game.cover} alt="" width={96} height={96} className="aspect-square w-full bg-paper-under" loading={near ? "eager" : "lazy"} />
            <span className="grid grow place-items-center p-1.5">{game.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
