"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { levelOf } from "@/lib/level";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { Session } from "./session";

const SLUG = "kediyi-yakala";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day))));

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      drag
      label="Petek biçimli bahçede kedi ve çalılar"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      hint={({ planted }) => planted === 0 && levelOf(session.day) === 1 && { move: "tap", text: "Dokun, kedinin önüne çalı dik!" }}
      message={({ outcome, planted }) =>
        outcome === "caught" ? "Yakaladın!" : outcome === "escaped" ? "Kedi kaçtı!" : planted === 0 ? "Çalı dikmek için dokun" : `${planted} çalı`
      }
      controls={({ planted }) => (
        <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={planted === 0}>
          Yeniden
        </button>
      )}
      notice={({ gone }) =>
        gone
          ? { title: "Kedi kaçtı!", text: "Yakınına değil, gideceği yere çalı dik.", action: { label: "Bir daha dene", run: () => session.restart() } }
          : null
      }
    />
  );
}
