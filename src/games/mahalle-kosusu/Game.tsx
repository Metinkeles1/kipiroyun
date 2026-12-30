"use client";

import { useState } from "react";
import { HeroIcon } from "@/components/HeroIcon";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import { StarIcon } from "@/components/Stars";
import type { DayKey } from "@/lib/day";
import { useStored, writeStored } from "@/lib/storage";
import { useStars } from "@/lib/useStars";
import { heroOf } from "../heroes";
import { RUNNER_KEY, findRunner, runners } from "./runners";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="mahalle-kosusu"
      session={session}
      drag
      tall
      resultDelay={1500}
      replay={() => session.start()}
      label="Mahallede koşan kahraman ve peşindeki Terlik Nine"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={({ phase }) => phase === "ready" && <Team onStart={() => session.start()} />}
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Kahraman değiştir
          </button>
        )
      }
      hint={({ phase }) => phase === "running" && { move: "swipe", text: "Kaydırarak kaç ve zıpla!", once: true }}
      message={({ phase, coins }) => (phase === "ready" ? "Kahramanını seç!" : `${coins} altın`)}
    />
  );
}

/** Koşudan önce kahraman seçimi. Kahramanlar bütün oyunlardan toplanan yıldızla açılır; hepsi aynı hızdadır. */
function Team({ onStart }: { onStart: () => void }) {
  const { total } = useStars();
  const chosen = findRunner(useStored(RUNNER_KEY));
  return (
    <section aria-label="Kahraman seçimi" className="board-overlay">
      <ul className="hero-grid">
        {runners.map(({ id, stars }) => {
          const hero = heroOf(id);
          const locked = stars > total;
          return (
            <li key={id}>
              <button type="button" className="hero-card" aria-pressed={id === chosen.id} disabled={locked} onClick={() => writeStored(RUNNER_KEY, id)}>
                <HeroIcon hero={hero} locked={locked} className="min-h-0 w-full grow" />
                {locked ? (
                  <span className="flex items-center gap-1">
                    <StarIcon className="size-4" /> {stars}
                    <span className="sr-only">yıldızla {hero.name} açılır</span>
                  </span>
                ) : (
                  <span>{hero.name}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button w-full shrink-0" onClick={onStart}>
        Koş!
      </button>
    </section>
  );
}
