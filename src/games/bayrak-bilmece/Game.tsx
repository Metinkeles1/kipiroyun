"use client";

import { useState } from "react";
import { Playing } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { QuizBoard } from "../QuizBoard";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <QuizBoard
      slug="bayrak-bilmece"
      session={session}
      label="Bir bayrak sorusu ve dört seçenek"
      start={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      missed={({ options, correct }) => (
        <>
          <img src={`/bayraklar/${options[correct].code}.svg`} alt="" className="h-6 rounded border border-black/20" />
          {options[correct].name}
        </>
      )}
    />
  );
}
