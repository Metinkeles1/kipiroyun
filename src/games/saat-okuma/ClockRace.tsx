"use client";

import { RaceBoard, levelChoice, type RaceGame } from "../race/RaceBoard";
import { Clock } from "./Clock";
import { clockDeck, type ClockLevel, type ClockQuestion } from "./race";
import { digital, spoken } from "./time";

const game: RaceGame<ClockLevel, ClockQuestion> = {
  ...levelChoice<ClockLevel>("Hangi saatler?", { tam: "Tam saatler", yarim: "Yarım saatler", ceyrek: "Çeyrekler", bes: "Beşer dakika" }),
  deck: clockDeck,
  layout: ({ kind }) => (kind === "read" ? "number" : "picture"),
  prompt: ({ kind, time }, open) =>
    kind === "read" ? (
      <div className="race-clock">
        <Clock time={time} label={open ? `Saat ${digital(time)}` : "Sorulan saat"} />
        <p>{open ? spoken(time) : "Saat kaç?"}</p>
      </div>
    ) : (
      <p className="race-word">{open ? digital(time) : spoken(time)}</p>
    ),
  answer: ({ kind, answers }, choice) => (kind === "read" ? <span className="text-[0.8em]">{digital(answers[choice])}</span> : <Clock time={answers[choice]} label={`${choice + 1}. saat`} />),
  missed: ({ time }) => (
    <>
      <Clock time={time} label="" className="size-10" />
      <span>
        {digital(time)} <span className="font-normal">· {spoken(time)}</span>
      </span>
    </>
  ),
};

export const ClockRace = () => <RaceBoard game={game} />;
