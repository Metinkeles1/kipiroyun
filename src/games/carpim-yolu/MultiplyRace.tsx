"use client";

import { tableName } from "@/lib/tableName";
import { RaceBoard, type RaceGame } from "../race/RaceBoard";
import { multiplyDeck, type MultiplyQuestion } from "./race";
import { TABLES, parseTable, type Table } from "./rules";

const game: RaceGame<Table, MultiplyQuestion> = {
  title: "Hangi tablo?",
  options: [null, ...TABLES],
  label: (table) => (table === null ? "Karışık" : tableName(table)),
  param: "tablo",
  parse: (value) => parseTable(value),
  write: (table) => String(table ?? "karisik"),
  deck: multiplyDeck,
  layout: () => "number",
  prompt: ({ a, b, answers, correct }, open) => <p className="race-sum">{`${a} × ${b} = ${open ? answers[correct] : "?"}`}</p>,
  answer: ({ answers }, choice) => answers[choice],
  missed: ({ a, b }) => `${a} × ${b} = ${a * b}`,
};

export const MultiplyRace = () => <RaceBoard game={game} />;
