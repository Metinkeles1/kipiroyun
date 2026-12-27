"use client";

import { useState } from "react";
import { Playing } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { QuizBoard } from "../QuizBoard";
import { Clock } from "./Clock";
import { Session } from "./session";
import { digital, spoken } from "./time";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <QuizBoard
      slug="saat-okuma"
      session={session}
      label="Bir saat sorusu ve dört seçenek"
      start={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      missed={({ options, correct }) => (
        <>
          <Clock time={options[correct]} label="" className="size-9 shrink-0" />
          <span>
            {digital(options[correct])} <span className="font-normal">· {spoken(options[correct])}</span>
          </span>
        </>
      )}
    />
  );
}
