"use client";

import { useState } from "react";
import { Picker } from "@/components/Picker";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { LOOK_KEY, looks, type Look } from "./looks";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="obur-delik"
      session={session}
      drag
      tall
      resultDelay={300}
      replay={() => session.start()}
      label="Üç boyutlu mahalle: gezen gözlü bir delik, yiyecekler, arabalar ve evler"
      load={async () => {
        const { prepareGame } = await import("./scene");
        return prepareGame(session);
      }}
      overlay={({ phase }) =>
        phase === "ready" && (
          <section aria-label="Obur seçimi" className="board-overlay stage-menu">
            <Picker title="Obur’un" list={looks} storageKey={LOOK_KEY} icon={(look) => <HoleIcon look={look} />} />
            <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
              Yutmaya başla!
            </button>
          </section>
        )
      }
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Obur’u değiştir
          </button>
        )
      }
      hint={({ phase }) => phase === "play" && { move: "side", text: "Basılı tut, istediğin yöne kaydır!", once: true }}
      message={({ phase }) => (phase === "ready" ? "Obur’unu seç!" : "Önce küçükleri yut, sonra büyükleri!")}
    />
  );
}

/** Obur'un küçük resmi */
function HoleIcon({ look }: { look: Look }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#23285c" strokeWidth="1" strokeLinejoin="round">
      <ellipse cx="12" cy="15" rx="10" ry="6.500" fill={look.lip} />
      <ellipse cx="12" cy="15" rx="7.800" ry="4.600" fill={look.inside} />
      <path d="M5.400 17.400a7.800 4.600 0 0 0 13.200 0 8 5 0 0 0-13.200 0Z" fill={look.deep} stroke="none" />
      <g fill={look.dots} stroke="none">
        <circle cx="3.300" cy="15" r=".8" />
        <circle cx="20.700" cy="15" r=".8" />
        <circle cx="7" cy="19.700" r=".8" />
        <circle cx="17" cy="19.700" r=".8" />
      </g>
      <circle cx="8.700" cy="7.500" r="3.200" fill="#fff" />
      <circle cx="15.300" cy="7.500" r="3.200" fill="#fff" />
      <circle cx="9.200" cy="8" r="1.500" fill="#23285c" stroke="none" />
      <circle cx="14.800" cy="8" r="1.500" fill="#23285c" stroke="none" />
    </svg>
  );
}
