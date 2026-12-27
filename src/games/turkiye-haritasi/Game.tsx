"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="turkiye-haritasi"
      session={session}
      tall
      resultDelay={300}
      replay={() => session.restart()}
      label="Türkiye haritası ve dört seçenek"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      controls={({ right, phase }) => (
        <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={right === 0 && phase === "asking"}>
          Yeniden
        </button>
      )}
      message={({ right, streak }) => (streak >= 3 ? `Art arda ${streak} doğru!` : `${right} doğru`)}
    />
  );
}
