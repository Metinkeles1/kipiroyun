"use client";

import { useState } from "react";
import { Picker } from "@/components/Picker";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { CRANE_KEY, cranes, type Crane } from "./looks";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="kule"
      session={session}
      drag
      tall
      resultDelay={200}
      replay={() => session.start()}
      label="Üç boyutlu kule: vinçte sallanan eşyalı oda, altında üst üste dizilmiş odalar ve sokak"
      load={async () => {
        const { prepareGame } = await import("./scene");
        return prepareGame(session);
      }}
      overlay={({ phase }) =>
        phase === "ready" && (
          <section aria-label="Vinç seçimi" className="board-overlay stage-menu">
            <Picker title="Vincin" list={cranes} storageKey={CRANE_KEY} icon={(crane) => <CraneIcon crane={crane} />} />
            <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
              Kuleyi yap!
            </button>
          </section>
        )
      }
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Vinci değiştir
          </button>
        )
      }
      hint={({ phase }) => phase === "play" && { move: "tap", text: "Oda ortaya gelince dokun!", once: true }}
      message={({ phase }) => (phase === "ready" ? "Vincini seç!" : "Oda kulenin tam üstündeyken dokun.")}
    />
  );
}

/** Vincin küçük resmi */
function CraneIcon({ crane }: { crane: Crane }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#23285c" strokeWidth="1" strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 1v5M12 9 4.500 14.500M12 9l7.500 5.500" fill="none" strokeWidth="1.400" />
      <rect x="7.500" y="5" width="9" height="5" rx="1.200" fill={crane.body} />
      <path d="M11 5h2v5h-2Z" fill={crane.stripe} strokeWidth=".6" />
      <rect x="3.500" y="14.500" width="17" height="8" rx="1" fill="#ffc95e" />
      <path d="M6 22.500V18h5v4.500M14 17h4v3h-4Z" fill="#fff" />
    </svg>
  );
}
