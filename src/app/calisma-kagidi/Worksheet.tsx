"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Choice } from "@/components/Choice";
import { LevelFields } from "@/games/carpim-yolu/LevelFields";
import { mathDeck } from "@/games/carpim-yolu/race";
import { OP_NAMES, SIGNS, parseLevel, solve, sumText, type Level, type Sum } from "@/games/carpim-yolu/rules";
import { Clock } from "@/games/saat-okuma/Clock";
import { CLOCK_LEVELS, clockDeck, type ClockLevel } from "@/games/saat-okuma/race";
import { digital } from "@/games/saat-okuma/time";
import { createRandom } from "@/lib/random";
import { newSeed } from "@/lib/score";

const TOPICS = { islem: "Dört işlem", saat: "Saat okuma" } as const;
const COUNTS = [20, 30, 40] as const;
const CLOCKS = 12;
const CLOCK_NAMES: Record<ClockLevel, string> = { tam: "Tam saatler", yarim: "Yarım saatler", ceyrek: "Çeyrekler", bes: "Beşer dakika" };
const TASKS = { oku: "Saati yaz", ciz: "Kolları çiz" } as const;
const FORMS = { yan: "Yan yana", alt: "Alt alta" } as const;
const FIRST: Level = { ops: ["toplama", "cikarma"], table: null, limit: 20 };
const keys = <T extends string>(names: Record<T, string>) => Object.keys(names) as T[];

const subscribeNever = () => () => {};
let visitSeed: number | undefined;
/** Her ziyarette başka sorular gelir; sunucuda üretilen sayfa hep aynıdır. */
const readSeed = () => (visitSeed ??= newSeed());

const Blank = () => <span className="sheet-blank" />;

export function Worksheet() {
  const search = useSyncExternalStore(subscribeNever, () => window.location.search, () => "");
  const firstSeed = useSyncExternalStore(subscribeNever, readSeed, () => 1);
  const [topic, setTopic] = useState<keyof typeof TOPICS>("islem");
  const [chosen, setChosen] = useState<Level>();
  const [count, setCount] = useState<(typeof COUNTS)[number]>(20);
  const [form, setForm] = useState<keyof typeof FORMS>("yan");
  const [clockLevel, setClockLevel] = useState<ClockLevel>("yarim");
  const [task, setTask] = useState<keyof typeof TASKS>("oku");
  const [withKey, setWithKey] = useState(true);
  const [turn, setTurn] = useState(0);
  const level = chosen ?? parseLevel(new URLSearchParams(search)) ?? FIRST;
  const random = createRandom(firstSeed + turn);
  // Bölme alt alta yazılmaz.
  const canStack = !level.ops.includes("bolme");
  const stacked = canStack && form === "alt";

  let title: string;
  let layout: string;
  let questions: ReactNode[];
  let solutions: ReactNode[];
  if (topic === "saat") {
    const times = clockDeck(random, clockLevel).slice(0, CLOCKS).map(({ time }) => time);
    title = task === "oku" ? "Saat kaç? Altına yaz." : "Saatin kollarını çiz.";
    layout = "saat";
    questions = times.map((time) => (
      <>
        <Clock time={task === "oku" ? time : null} label={task === "oku" ? "Saat" : "Kolsuz saat"} />
        {task === "oku" ? <Blank /> : <strong>{digital(time)}</strong>}
      </>
    ));
    solutions = times.map((time) => (task === "oku" ? digital(time) : <Clock key={time} time={time} label={digital(time)} />));
  } else {
    const sums: Sum[] = mathDeck(random, level).slice(0, count);
    title = level.ops.map((op) => OP_NAMES[op]).join(", ");
    layout = stacked ? "alt" : "yan";
    questions = sums.map((sum) =>
      stacked ? (
        <span className="sheet-stack">
          <span>{sum.a}</span>
          <span>
            {SIGNS[sum.op]} {sum.b}
          </span>
        </span>
      ) : (
        <span className="whitespace-nowrap">
          {sumText(sum)} = <Blank />
        </span>
      ),
    );
    solutions = sums.map(solve);
  }

  return (
    <>
      <div className="grid gap-5 rounded-3xl bg-paper p-4 shadow-leaf sm:p-6">
        <Choice title="Konu" options={keys(TOPICS)} value={topic} label={(option) => TOPICS[option]} onChange={setTopic} />
        {topic === "saat" ? (
          <>
            <Choice title="Hangi saatler?" options={CLOCK_LEVELS} value={clockLevel} label={(option) => CLOCK_NAMES[option]} onChange={setClockLevel} />
            <Choice title="Öğrenci ne yapsın?" options={keys(TASKS)} value={task} label={(option) => TASKS[option]} onChange={setTask} />
          </>
        ) : (
          <>
            <LevelFields level={level} onChange={setChosen} />
            <Choice title="Kaç soru?" options={COUNTS} value={count} label={String} onChange={setCount} />
            {canStack && <Choice title="Nasıl yazılsın?" options={keys(FORMS)} value={form} label={(option) => FORMS[option]} onChange={setForm} />}
          </>
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
          <input type="checkbox" className="size-6 accent-blue" checked={withKey} onChange={(event) => setWithKey(event.target.checked)} />
          Cevap anahtarı da basılsın
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="button grow sm:grow-0" onClick={() => window.print()}>Yazdır</button>
          <button type="button" className="button-quiet bg-paper-under" onClick={() => setTurn(turn + 1)}>Soruları değiştir</button>
        </div>
      </div>

      <section data-sheet="sorular" aria-label="Çalışma kâğıdı" className="sheet">
        <header>
          <strong>{title}</strong>
          <span>Adı soyadı: ....................................</span>
        </header>
        <ol className="sheet-list" data-layout={layout}>
          {questions.map((question, i) => (
            <li key={i}>
              <span className="sheet-number">{i + 1})</span> {question}
            </li>
          ))}
        </ol>
        <footer>kipiroyun.com/calisma-kagidi</footer>
      </section>
      {withKey && (
        <section data-sheet="cevaplar" aria-label="Cevap anahtarı" className="sheet sheet-key">
          <header>
            <strong>Cevap anahtarı: {title}</strong>
          </header>
          <ol className="sheet-list" data-layout="cevap">
            {solutions.map((solution, i) => (
              <li key={i}>
                <span className="sheet-number">{i + 1})</span> {solution}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
