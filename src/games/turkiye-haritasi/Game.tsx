"use client";

import { useState } from "react";
import { Playing } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { QuizBoard } from "../QuizBoard";
import { REGIONS, provinceOf } from "./provinces";
import { answerName } from "./rules";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <QuizBoard
      slug="turkiye-haritasi"
      session={session}
      label="Türkiye haritası ve dört seçenek"
      start={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      missed={(question) => (
        <span>
          {answerName(question)}
          {question.kind !== "region" && <span className="font-normal"> · {REGIONS[provinceOf(question.options[question.correct]).region]}</span>}
        </span>
      )}
    />
  );
}
