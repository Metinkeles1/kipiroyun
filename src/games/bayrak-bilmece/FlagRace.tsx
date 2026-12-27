"use client";

import { RaceBoard, type RaceGame } from "../race/RaceBoard";
import type { Country } from "./countries";
import { FLAG_LEVELS, flagDeck, flagPool, type FlagLevel, type FlagQuestion } from "./race";

const names: Record<FlagLevel, string> = { kolay: "Kolay", orta: "Orta", zor: "Zor" };
const source = ({ code }: Country) => `/bayraklar/${code}.svg`;
/** Yüklenen bayraklar bellekte tutulur; yarış sırasında yeniden istenmez. */
const loaded = new Map<string, HTMLImageElement>();

const game: RaceGame<FlagLevel, FlagQuestion> = {
  title: "Hangi düzey?",
  options: FLAG_LEVELS,
  label: (level) => names[level],
  param: "duzey",
  parse: (value) => FLAG_LEVELS.find((level) => level === value),
  write: (level) => level,
  deck: flagDeck,
  prepare: (level) =>
    Promise.allSettled(
      flagPool(level).map((country) => {
        const image = loaded.get(country.code) ?? new Image();
        if (!image.src) image.src = source(country);
        loaded.set(country.code, image);
        return image.decode();
      }),
    ),
  layout: ({ kind }) => (kind === "name" ? "word" : "picture"),
  prompt: ({ kind, country }, open) =>
    kind === "name" ? (
      <img src={source(country)} alt={open ? `${country.name} bayrağı` : "Sorulan bayrak"} className="race-picture aspect-4/3 rounded-xl border-4 border-white object-cover" />
    ) : (
      <p className="race-word">{country.name}</p>
    ),
  answer: ({ kind, answers }, choice) =>
    kind === "name" ? answers[choice].name : <img src={source(answers[choice])} alt={`${choice + 1}. bayrak`} className="aspect-4/3 rounded-lg border border-black/20 object-cover" />,
  missed: ({ country }) => (
    <>
      <img src={source(country)} alt="" className="h-8 rounded border border-black/20" />
      <span>
        {country.name} <span className="font-normal">· {country.capital}</span>
      </span>
    </>
  ),
};

export const FlagRace = () => <RaceBoard game={game} />;
