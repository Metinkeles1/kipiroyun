import Link from "next/link";
import { raceInfo } from "@/games/carpim-yolu/race-info";

/** Oyun listesinde iki kart genişliğinde duran çarpım yarışı. */
export function RaceCard() {
  return (
    <li className="col-span-2">
      <Link
        href={raceInfo.path}
        className="flex h-full overflow-hidden rounded-3xl bg-paper shadow-leaf transition-transform duration-150 hover:-translate-y-1"
      >
        {/* Kartın boyunu resim değil yazı belirler. */}
        <span className="relative w-2/5 shrink-0 sm:w-1/2">
          <img src={raceInfo.cover} alt="" width={160} height={240} className="absolute inset-0 size-full object-cover" />
        </span>
        <span className="flex min-w-0 grow flex-col justify-center p-3">
          <span className="font-bold leading-tight text-red">İki kişi, aynı anda</span>
          <span className="mt-1 font-display text-3xl leading-none">{raceInfo.name}</span>
          <span className="mt-1 leading-tight text-ink-soft">Çarpım tablosunda kim daha hızlı?</span>
          <span className="button mt-3 min-h-11! w-full px-3!">Yarış</span>
        </span>
      </Link>
    </li>
  );
}
