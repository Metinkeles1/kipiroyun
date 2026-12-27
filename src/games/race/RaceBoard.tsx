"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Buddy } from "@/components/Buddy";
import { SoundToggle } from "@/components/SoundToggle";
import { buddies } from "@/lib/buddies";
import { playSound } from "@/lib/sound";
import { useFullscreen } from "@/lib/useFullscreen";
import { GOALS, advance, answer, createRace, type Goal, type Race, type RaceQuestion, type Side, type Team } from "./rules";

/** Bir oyunun yarışa verdiği her şey: ayar, sorular ve soruların çizimi. */
export type RaceGame<Level, Q> = {
  title: string;
  options: readonly Level[];
  label: (level: Level) => string;
  /** Bağlantıda ayarın adı; ?tablo=7 gibi */
  param: string;
  parse: (value: string | null) => Level | undefined;
  write: (level: Level) => string;
  deck: (random: () => number, level: Level) => Q[];
  /** Resimler hazır olmadan geri sayım başlamaz. */
  prepare?: (level: Level) => Promise<unknown>;
  /** Cevap düğmelerinin düzeni */
  layout: (question: Q) => "number" | "word" | "picture";
  /** open: cevap verildi, doğrusu görünür. */
  prompt: (question: Q, open: boolean) => ReactNode;
  answer: (question: Q, choice: number) => ReactNode;
  missed: (question: Q) => ReactNode;
};

const TEAMS = [
  { name: "Kırmızı", buddy: buddies[0], color: "bg-[#c22a31]", keys: ["a", "s", "d"] },
  { name: "Mavi", buddy: buddies[1], color: "bg-[#1b5fd0]", keys: ["j", "k", "l"] },
] as const;
const SIDES = [0, 1] as const;
const COUNTDOWN = 3;
/** Resimler bu sürede gelmezse yarış yine de başlar. */
const LONGEST_WAIT = 6000;
/** Doğru cevaptan sonra yeni soru hemen gelir; yanlışta sınıf doğrusunu okuyacak kadar beklenir. */
const PAUSE = { right: 450, wrong: 2500 };

const subscribeNever = () => () => {};

/** İki kişinin veya iki takımın yan yana yarıştığı ekran. Ayarlar sayfada, yarış tam ekrandadır. */
export function RaceBoard<Level extends string | number | null, Q extends RaceQuestion>({ game }: { game: RaceGame<Level, Q> }) {
  const search = useSyncExternalStore(subscribeNever, () => window.location.search, () => "");
  const [chosen, setChosen] = useState<Level>();
  const [goal, setGoal] = useState<Goal>(10);
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [round, setRound] = useState(0);
  const [note, setNote] = useState("");
  const { full, areaRef, enter, exit } = useFullscreen();
  const asked = game.parse(new URLSearchParams(search).get(game.param));
  const level = chosen !== undefined ? chosen : asked !== undefined ? asked : game.options[0];
  const teamNames = SIDES.map((side) => names[side].trim() || TEAMS[side].name);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?${game.param}=${game.write(level)}`);
      setNote("Kopyalandı");
    } catch {
      setNote("Kopyalanamadı");
    }
  }

  return (
    <>
      <form
        className="grid gap-5 rounded-3xl bg-paper p-4 shadow-leaf sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          enter();
        }}
      >
        <Choice
          title={game.title}
          options={game.options}
          value={level}
          label={game.label}
          onChange={(value) => {
            setChosen(value);
            setNote("");
          }}
        />
        <Choice title="Kaç doğru yapan kazanır?" options={GOALS} value={goal} label={String} onChange={setGoal} />
        <div className="grid grid-cols-2 gap-3">
          {SIDES.map((side) => (
            <label key={side} className="grid gap-1 font-bold">
              {side === 0 ? "Sol takım" : "Sağ takım"}
              <input
                type="text"
                maxLength={14}
                autoComplete="off"
                placeholder={TEAMS[side].name}
                value={names[side]}
                onChange={(event) => setNames(side === 0 ? [event.target.value, names[1]] : [names[0], event.target.value])}
                className="min-h-12 w-full min-w-0 rounded-2xl bg-paper-under px-3 placeholder:text-ink-soft"
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="button grow sm:grow-0">Yarışı başlat</button>
          <button type="button" className="text-link cursor-pointer" onClick={copyLink}>
            {note || "Bu ayarın bağlantısını kopyala"}
          </button>
        </div>
      </form>

      <div ref={areaRef} tabIndex={-1} className="play-area" data-full={full || undefined}>
        {full && <Stage key={round} game={game} level={level} goal={goal} names={teamNames} replay={() => setRound((value) => value + 1)} close={exit} />}
      </div>
    </>
  );
}

type ChoiceProps<T> = { title: string; options: readonly T[]; value: T; label: (value: T) => string; onChange: (value: T) => void };

function Choice<T extends string | number | null>({ title, options, value, label, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => (
          <button key={option} type="button" className={`tab px-4! ${option === value ? "" : "bg-paper-under"}`} aria-pressed={option === value} onClick={() => onChange(option)}>
            {label(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type StageProps<Level, Q> = { game: RaceGame<Level, Q>; level: Level; goal: number; names: string[]; replay: () => void; close: () => void };

function Stage<Level, Q extends RaceQuestion>({ game, level, goal, names, replay, close }: StageProps<Level, Q>) {
  const [race, setRace] = useState(() => createRace(game.deck(Math.random, level), goal));
  const [ready, setReady] = useState(!game.prepare);
  const [count, setCount] = useState(COUNTDOWN);
  const [showResult, setShowResult] = useState(false);
  const { winner } = race;

  useEffect(() => {
    if (!game.prepare) return;
    let open = true;
    const start = () => open && setReady(true);
    const timer = window.setTimeout(start, LONGEST_WAIT);
    game.prepare(level).then(start);
    return () => {
      open = false;
      window.clearTimeout(timer);
    };
  }, [game, level]);

  useEffect(() => {
    if (!ready || count === 0) return;
    const timer = window.setTimeout(() => setCount(count - 1), 900);
    return () => window.clearTimeout(timer);
  }, [count, ready]);

  // Son doğru cevap görülsün ve tahtaya basan eller düğmeye denk gelmesin diye sonuç biraz sonra açılır.
  useEffect(() => {
    if (winner === null) return;
    playSound("win");
    const timer = window.setTimeout(() => setShowResult(true), 1200);
    return () => window.clearTimeout(timer);
  }, [winner]);

  function choose(side: Side, choice: number) {
    if (count > 0) return;
    const { picked, question } = race.teams[side];
    if (picked === null && winner === null) playSound(choice === question.correct ? "complete" : "wrong");
    setRace((current) => answer(current, side, choice));
  }

  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      for (const side of SIDES) {
        const choice = TEAMS[side].keys.findIndex((key) => key === event.key.toLowerCase());
        if (choice >= 0) choose(side, choice);
      }
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  return (
    <div className="class-race" onContextMenu={(event) => event.preventDefault()}>
      <div className="flex items-center gap-3">
        <div className="grid grow gap-1.5">
          {SIDES.map((side) => (
            <Track key={side} side={side} name={names[side]} score={race.teams[side].score} goal={goal} />
          ))}
        </div>
        <SoundToggle />
        <button type="button" className="button-quiet" onClick={close}>Kapat</button>
      </div>

      <div className="relative grid min-h-0 grow grid-cols-2 gap-2 sm:gap-4">
        {SIDES.map((side) => (
          <Panel
            key={side}
            game={game}
            side={side}
            name={names[side]}
            team={race.teams[side]}
            hidden={count > 0}
            over={winner !== null}
            choose={(choice) => choose(side, choice)}
            next={() => setRace((current) => advance(current, side))}
          />
        ))}
        {count > 0 && (
          <p key={count} role="status" className="score-pop pointer-events-none absolute inset-0 grid place-items-center font-display text-[40vh] leading-none text-white">
            {ready ? count : "…"}
          </p>
        )}
      </div>

      {showResult && winner !== null && <Result game={game} race={race} names={names} winner={winner} replay={replay} close={close} />}
    </div>
  );
}

function Track({ side, name, score, goal }: { side: Side; name: string; score: number; goal: number }) {
  return (
    <div className="flex items-center gap-2" role="img" aria-label={`${name}: ${score} / ${goal}`}>
      <div className="relative h-[clamp(2rem,6vh,4rem)] grow overflow-hidden rounded-full bg-paper">
        <div className="race-finish absolute inset-y-0 right-0 w-4" />
        <div className="absolute inset-y-0 left-0 right-[clamp(2rem,6vh,4rem)]">
          <div className="absolute inset-y-0 transition-[left] duration-250 ease-out" style={{ left: `${(score / goal) * 100}%` }}>
            <Buddy buddy={TEAMS[side].buddy} className="h-full -translate-y-[12%]" />
          </div>
        </div>
      </div>
      <span className="w-[4ch] text-right font-display text-[clamp(1.5rem,4vh,3rem)] leading-none tabular-nums">{score}/{goal}</span>
    </div>
  );
}

type PanelProps<Q> = { game: Pick<RaceGame<never, Q>, "layout" | "prompt" | "answer">; side: Side; name: string; team: Team<Q>; hidden: boolean; over: boolean; choose: (choice: number) => void; next: () => void };

function Panel<Q extends RaceQuestion>({ game, side, name, team, hidden, over, choose, next }: PanelProps<Q>) {
  const { question, picked, asked } = team;
  const right = picked === question.correct;

  useEffect(() => {
    if (picked === null || over) return;
    const timer = window.setTimeout(next, right ? PAUSE.right : PAUSE.wrong);
    return () => window.clearTimeout(timer);
    // Zamanlayıcı yalnızca yeni cevapta kurulur; öteki takımın dokunuşu süreyi baştan başlatmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, picked, over]);

  return (
    <section aria-label={name} className={`flex min-h-0 min-w-0 flex-col items-center justify-between gap-2 rounded-3xl p-2 text-white sm:p-4 ${TEAMS[side].color}`}>
      <h2 className="m-0! max-w-full truncate font-display text-[clamp(1.5rem,5vh,3.5rem)] leading-none">{name}</h2>
      <div className="grid min-h-0 w-full grow place-items-center">{!hidden && game.prompt(question, picked !== null)}</div>
      <div className="race-answers" data-layout={game.layout(question)}>
        {question.answers.map((_, choice) => (
          <button
            key={`${asked}-${choice}`}
            type="button"
            className="race-answer"
            disabled={hidden}
            data-state={picked === null ? undefined : choice === question.correct ? "right" : choice === picked ? "wrong" : "rest"}
            // Aynı anda iki el dokununca tarayıcı yalnızca birine "click" gönderir; bu yüzden dokunma anı dinlenir.
            onPointerDown={(event) => event.button === 0 && choose(choice)}
            onClick={(event) => event.detail === 0 && choose(choice)}
          >
            {!hidden && game.answer(question, choice)}
          </button>
        ))}
      </div>
    </section>
  );
}

type ResultProps<Q> = { game: Pick<RaceGame<never, Q>, "missed">; race: Race<Q>; names: string[]; winner: Side; replay: () => void; close: () => void };

function Result<Q extends RaceQuestion>({ game, race, names, winner, replay, close }: ResultProps<Q>) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center overflow-y-auto bg-[#141a44]/75 p-4">
      <section aria-label="Sonuç" className="grid w-full max-w-2xl justify-items-center gap-3 rounded-3xl bg-paper p-5 text-center">
        <Buddy buddy={TEAMS[winner].buddy} mood="wow" className="buddy-hop h-[clamp(5rem,20vh,10rem)]" />
        <h2 role="status" className="m-0! font-display text-[clamp(2rem,7vh,4rem)] leading-none">{names[winner]} kazandı!</h2>
        <p className="text-xl font-bold">
          {names[0]} {race.teams[0].score} – {race.teams[1].score} {names[1]}
        </p>
        {race.missed.length > 0 ? (
          <div className="w-full rounded-2xl bg-paper-under p-3">
            <h3 className="m-0! font-bold">Birlikte tekrar edelim</h3>
            <ul className="mt-1 flex! list-none! flex-wrap p-0! justify-center gap-x-5 gap-y-2 text-2xl font-bold tabular-nums">
              {race.missed.map((question) => (
                <li key={question.id} className="flex items-center gap-2">{game.missed(question)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p>İki takım da hiç yanlış yapmadı!</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="button" onClick={replay}>Rövanş</button>
          <button type="button" className="button-quiet bg-paper-under" onClick={close}>Ayarlara dön</button>
        </div>
      </section>
    </div>
  );
}
