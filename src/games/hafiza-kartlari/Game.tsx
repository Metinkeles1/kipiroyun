"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "hafiza-kartlari";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      resultDelay={1700}
      label="Ters duran hafıza kartları"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      message={({ mode, scores: [red, blue], turn, left, misses, over }) => {
        if (mode === "solo") return over ? "Bitti!" : `${left} çift kaldı · ${misses} yanlış`;
        return `Kırmızı ${red} – ${blue} Mavi${over ? "" : ` · Sıra ${turn === 0 ? "kırmızıda" : "mavide"}`}`;
      }}
      controls={({ mode, started }) => (
        <>
          <button type="button" className="button-quiet" onClick={() => session.restart(mode === "solo" ? "friend" : "solo")}>
            {mode === "solo" ? "İki kişi oyna" : "Tek oyna"}
          </button>
          <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={!started}>
            Yeniden
          </button>
        </>
      )}
      notice={({ mode, over, scores: [red, blue] }) =>
        mode === "friend" && over
          ? {
              title: red === blue ? "Berabere" : red > blue ? "Kırmızı kazandı" : "Mavi kazandı",
              text: `Kırmızı ${red}, mavi ${blue} çift buldu. Rövanşa var mısınız?`,
              action: { label: "Yeniden oyna", run: () => session.restart() },
            }
          : null
      }
    />
  );
}
