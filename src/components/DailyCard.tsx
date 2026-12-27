"use client";

import Link from "next/link";
import { dailyScript, type DailyGame } from "@/lib/dateScript";
import { dayNumber, describeDay } from "@/lib/day";
import { useToday } from "@/lib/useToday";

// Boş yerler, betiğin yazdığı metni React silmesin diye tek boşlukla başlar.
const EMPTY = " ";

/** Oyun listesinin ilk kartı: her gün sıradaki oyun. Telefonda yatay, geniş ekranda dört kart büyüklüğündedir. */
export function DailyCard({ games }: { games: DailyGame[] }) {
  const today = useToday();
  const date = today ? describeDay(today) : null;
  const game = today ? games[dayNumber(today) % games.length] : null;

  return (
    <li className="col-span-2 sm:row-span-2">
      <Link
        data-fill="link"
        suppressHydrationWarning
        href={game?.href ?? games[0].href}
        className="flex h-full overflow-hidden rounded-3xl bg-paper shadow-leaf transition-transform duration-150 hover:-translate-y-1 sm:flex-col"
      >
        <img
          data-fill="cover"
          suppressHydrationWarning
          src={game?.cover}
          alt=""
          width={480}
          height={480}
          className="aspect-square w-2/5 shrink-0 self-stretch object-cover sm:w-full sm:min-h-0 sm:shrink sm:grow"
        />
        <span className="flex min-w-0 grow flex-col justify-center p-3 sm:grow-0 sm:p-4">
          <span className="flex flex-wrap items-baseline gap-x-2 font-bold leading-tight">
            <span className="text-red">Günün oyunu</span>
            <span data-fill="date" suppressHydrationWarning className="min-h-5 text-ink-soft">
              {date ? `${date.day} ${date.month} ${date.weekday}` : EMPTY}
            </span>
          </span>
          <span data-fill="name" suppressHydrationWarning className="mt-1 block min-h-7 font-display text-3xl leading-none sm:text-4xl">
            {game?.name ?? EMPTY}
          </span>
          <span className="button mt-3 min-h-11! w-full">Oyna</span>
        </span>
      </Link>
      {!today && <script dangerouslySetInnerHTML={{ __html: dailyScript(games) }} />}
    </li>
  );
}
