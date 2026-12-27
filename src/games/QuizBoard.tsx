"use client";

import type { ReactNode } from "react";
import { SessionBoard } from "@/components/SessionBoard";
import { practicedNotice } from "./practiced";
import type { QuizQuestion, QuizSession } from "./quiz";

type Props<Q extends QuizQuestion, Id extends string | number> = {
  slug: string;
  label: string;
  session: QuizSession<Q, Id>;
  start: () => Promise<(parent: HTMLElement) => () => void>;
  /** Yanlış listesindeki satır */
  missed: (question: Q) => ReactNode;
};

/** Dört seçenekli bilmecelerin ortak tahtası */
export function QuizBoard<Q extends QuizQuestion, Id extends string | number>({ slug, label, session, start, missed }: Props<Q, Id>) {
  return (
    <SessionBoard
      slug={slug}
      session={session}
      tall
      resultDelay={300}
      replay={() => session.restart()}
      label={label}
      load={start}
      controls={({ right, phase, left }) => (
        <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={right === 0 && phase === "asking" && left === 0}>
          Yeniden
        </button>
      )}
      message={({ right, streak, left }) => (left > 0 ? `Yanlışlarım: ${left} kaldı` : streak >= 3 ? `Art arda ${streak} doğru!` : `${right} doğru`)}
      review={() => ({ items: session.missed.map(missed), practice: () => session.practice() })}
      notice={({ phase }) => (phase === "practiced" ? practicedNotice(() => session.restart()) : null)}
    />
  );
}
