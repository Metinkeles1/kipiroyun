"use client";

import { HeroIcon } from "@/components/HeroIcon";
import { RaceBoard, type RaceGame } from "../race/RaceBoard";
import { SHADOW_LEVELS, shadowDeck, type ShadowLevel, type ShadowQuestion } from "./race";

const names: Record<ShadowLevel, string> = { duz: "Düz", donuk: "Dönük" };

const game: RaceGame<ShadowLevel, ShadowQuestion> = {
  title: "Gölgeler nasıl dursun?",
  options: SHADOW_LEVELS,
  label: (level) => names[level],
  param: "duzey",
  parse: (value) => SHADOW_LEVELS.find((level) => level === value),
  write: (level) => level,
  deck: shadowDeck,
  layout: () => "picture",
  // Cevaptan sonra gölge aydınlanır ve sahibi görünür. Çapraz duran gölge kutuya sığsın diye küçülür.
  prompt: ({ hero, turn }, open) => (
    <div role="img" aria-label={open ? hero.name : "Sorulan gölge"} className="race-picture aspect-square rounded-2xl bg-white p-[1vh]">
      <div className={`size-full ${open ? "" : "brightness-0"}`} style={{ transform: `rotate(${turn}deg) scale(${turn % 90 === 0 ? 1 : 0.75})` }}>
        <HeroIcon hero={hero} className="size-full" />
      </div>
    </div>
  ),
  answer: ({ answers }, choice) => (
    <>
      <HeroIcon hero={answers[choice]} className="aspect-square" />
      <span className="sr-only">{answers[choice].name}</span>
    </>
  ),
  missed: ({ hero }) => (
    <>
      <HeroIcon hero={hero} className="size-12" />
      {hero.name}
    </>
  ),
};

export const ShadowRace = () => <RaceBoard game={game} />;
