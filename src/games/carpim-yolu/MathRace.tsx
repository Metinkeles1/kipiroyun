"use client";

import type { CSSProperties } from "react";
import { RaceBoard, type RaceGame } from "../race/RaceBoard";
import { LevelFields } from "./LevelFields";
import { mathDeck, type MathQuestion } from "./race";
import { multiplyLevel, parseLevel, solve, sumText, writeLevel, type Level } from "./rules";

const solvedText = (sum: MathQuestion) => `${sumText(sum)} = ${solve(sum)}`;

const game: RaceGame<Level, MathQuestion> = {
  initial: multiplyLevel(null),
  fields: (level, onChange) => <LevelFields level={level} onChange={onChange} />,
  read: parseLevel,
  write: writeLevel,
  deck: mathDeck,
  layout: () => "number",
  // Uzun işlem küçülür; cevap görününce yazının boyu değişmez.
  prompt: (sum, open) => (
    <p className="race-sum" style={{ "--letters": solvedText(sum).length } as CSSProperties}>
      {open ? solvedText(sum) : `${sumText(sum)} = ?`}
    </p>
  ),
  answer: ({ answers }, choice) => answers[choice],
  missed: solvedText,
};

export const MathRace = () => <RaceBoard game={game} />;
