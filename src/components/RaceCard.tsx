import Link from "next/link";
import { mathRace, races, type RaceInfo } from "@/games/race/info";

const card = "flex h-full overflow-hidden rounded-3xl bg-paper shadow-leaf";

/** Kartın boyunu resim değil yazı belirler. */
const Cover = ({ src }: { src: string }) => (
  <span className="relative w-2/5 shrink-0 sm:w-1/2">
    <img src={src} alt="" width={160} height={240} className="absolute inset-0 size-full object-cover" />
  </span>
);

const Note = () => <span className="font-bold leading-tight text-red">İki kişi, aynı anda</span>;

/** Oyun listesinde iki kart genişliğinde duran tek yarış. */
export function RaceCard({ race }: { race: RaceInfo }) {
  return (
    <li className="col-span-2">
      <Link href={race.path} className={`${card} transition-transform duration-150 hover:-translate-y-1`}>
        <Cover src={race.cover} />
        <span className="flex min-w-0 grow flex-col justify-center p-3">
          <Note />
          <span className="mt-1 font-display text-3xl leading-none">{race.name}</span>
          <span className="mt-1 leading-tight text-ink-soft">{race.tagline}</span>
          <span className="button mt-3 min-h-11! w-full px-3!">Yarış</span>
        </span>
      </Link>
    </li>
  );
}

/** Ana sayfada bütün yarışlar tek kartta durur; oyunları aşağı itmez. */
export function RacesCard() {
  return (
    <li className="col-span-2">
      <section className={card}>
        <Cover src={mathRace.cover} />
        <div className="flex min-w-0 grow flex-col justify-center p-3">
          <Note />
          <h2 className="mt-1 font-display text-3xl leading-none">Yarış Zamanı</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-3">
            {races.map(({ path, short, name }) => (
              <li key={path} className="last:odd:col-span-2">
                <Link href={path} aria-label={name} className="button min-h-11! w-full px-1!">{short}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </li>
  );
}
