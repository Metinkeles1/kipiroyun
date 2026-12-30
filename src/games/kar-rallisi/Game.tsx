"use client";

import { useState } from "react";
import { Picker } from "@/components/Picker";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { PAINT_KEY, paints, type Paint } from "./looks";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="kar-rallisi"
      session={session}
      drag
      tall
      resultDelay={300}
      replay={() => session.start()}
      label="Üç boyutlu karlı yol: ralli arabası, çamlar ve donmuş göl"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={({ phase }) =>
        phase === "ready" && (
          <section aria-label="Araba seçimi" className="board-overlay stage-menu">
            <Picker title="Araban" list={paints} storageKey={PAINT_KEY} icon={(paint) => <CarIcon paint={paint} />} />
            <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
              Yarışa başla!
            </button>
          </section>
        )
      }
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Araba değiştir
          </button>
        )
      }
      hint={({ phase }) => phase === "drive" && { move: "side", text: "Basılı tut, sağa sola kaydır!", once: true }}
      message={({ phase }) => (phase === "ready" ? "Arabanı seç!" : "Parmağını sağa sola kaydır.")}
    />
  );
}

/** Arabanın arkadan küçük resmi */
function CarIcon({ paint }: { paint: Paint }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#23285c" strokeWidth="1" strokeLinejoin="round">
      <path d="M4 17v3h3.500v-3M16.500 17v3H20v-3" fill="#23285c" />
      <path d="M6.500 5h11l2 5.500H4.500Z" fill="#8fb8e8" />
      <path d="M6.500 5h11l.4 1.300H6.100Z" fill={paint.stripe} />
      <rect x="3" y="10" width="18" height="8" rx="2" fill={paint.body} />
      <path d="M10 10h1.300v8H10ZM12.700 10H14v8h-1.300Z" fill={paint.stripe} stroke="none" />
      <path d="M3.800 12h3.700v2H3.800ZM16.500 12h3.700v2h-3.700Z" fill="#ff5a4d" strokeWidth=".7" />
    </svg>
  );
}
