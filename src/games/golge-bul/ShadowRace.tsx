"use client";

import { HeroIcon } from "@/components/HeroIcon";
import { RaceBoard, levelChoice, type RaceGame } from "../race/RaceBoard";
import { shadowDeck, type ShadowLevel, type ShadowQuestion } from "./race";

const game: RaceGame<ShadowLevel, ShadowQuestion> = {
  ...levelChoice<ShadowLevel>("Gölgeler nasıl dursun?", { duz: "Düz", donuk: "Dönük" }),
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
