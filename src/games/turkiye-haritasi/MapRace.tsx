"use client";

import { TurkeyMap } from "@/components/TurkeyMap";
import { RaceBoard, levelChoice, type RaceGame } from "../race/RaceBoard";
import { REGIONS, provinceOf } from "./provinces";
import type { MapLevel, MapQuestion } from "./race";
import { mapDeck } from "./race";
import { MAP_HEIGHT, MAP_WIDTH } from "./shapes";

const LAND = "#f3efe2";
const TARGET = "#ff8a1f";
const MARKED = "#ffd166";
const RIGHT = "#2fa84f";
/** Dar ekranda boyalı ilin çevresi ayrıca büyütülür. */
const ZOOM = 300;

const clamp = (value: number, most: number) => Math.max(0, Math.min(most, value));

function Prompt({ question: { kind, target, answers }, open }: { question: MapQuestion; open: boolean }) {
  const color = open ? RIGHT : TARGET;
  if (kind === "region") {
    return (
      <div className="race-map">
        <p>{open ? REGIONS[target] : "Bu hangi bölge?"}</p>
        <TurkeyMap label="Boyalı bölge" fill={(plate) => (provinceOf(plate).region === target ? color : LAND)} />
      </div>
    );
  }
  const { name, x, y, known } = provinceOf(target);
  if (kind === "find") {
    return (
      <div className="race-map">
        <p>{open ? `${name}: ${known}` : `${name} hangisi?`}</p>
        <TurkeyMap label="Üç ili numaralı harita" fill={(plate) => (open && plate === target ? RIGHT : answers.includes(plate) ? MARKED : LAND)}>
          {answers.map((plate, i) => {
            const at = provinceOf(plate);
            return (
              <g key={plate} className="map-pin" style={{ transformOrigin: `${at.x}px ${at.y}px` }}>
                <circle cx={at.x} cy={at.y} r="25" fill={open && plate === target ? RIGHT : "#23285c"} stroke="#fff" strokeWidth="4" />
                <text x={at.x} y={at.y + 12} fontSize="34" fontWeight="800" textAnchor="middle" fill="#fff">{i + 1}</text>
              </g>
            );
          })}
        </TurkeyMap>
      </div>
    );
  }
  const fill = (plate: number) => (plate === target ? color : LAND);
  return (
    <div className="race-map">
      <p>{open ? `${name}: ${known}` : "Boyalı il hangisi?"}</p>
      <TurkeyMap label="Boyalı il" fill={fill}>
        <circle cx={x} cy={y} r="46" fill="none" stroke="#fff" strokeWidth="11" />
        <circle cx={x} cy={y} r="46" fill="none" stroke="#d8343c" strokeWidth="6" />
      </TurkeyMap>
      <TurkeyMap className="map-zoom" fill={fill} view={[clamp(x - ZOOM / 2, MAP_WIDTH - ZOOM), clamp(y - ZOOM / 2, MAP_HEIGHT - ZOOM), ZOOM, ZOOM]} />
    </div>
  );
}

const game: RaceGame<MapLevel, MapQuestion> = {
  ...levelChoice<MapLevel>("Ne sorulsun?", { kolay: "Kolay iller", orta: "Daha çok il", zor: "81 il", bolge: "7 bölge" }),
  deck: mapDeck,
  layout: ({ kind }) => (kind === "find" ? "number" : "word"),
  prompt: (question, open) => <Prompt question={question} open={open} />,
  answer: ({ kind, answers }, choice) => (kind === "find" ? choice + 1 : kind === "region" ? REGIONS[answers[choice]] : provinceOf(answers[choice]).name),
  missed: ({ kind, target }) =>
    kind === "region" ? (
      `${REGIONS[target]} Bölgesi`
    ) : (
      <span>
        {provinceOf(target).name} <span className="font-normal">· {REGIONS[provinceOf(target).region]}</span>
      </span>
    ),
};

export const MapRace = () => <RaceBoard game={game} />;
