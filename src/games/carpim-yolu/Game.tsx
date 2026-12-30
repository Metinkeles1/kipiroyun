"use client";

import { useState } from "react";
import { Garage } from "@/components/Garage";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { tableName } from "@/lib/tableName";
import { LIMITS, LIMIT_NAMES, OPS, OP_NAMES, SIGNS, TABLES, parseLevel, solve, sumText, toggleOp, usesLimit, writeLevel, type Level, type Op } from "./rules";
import { Session } from "./session";
import { practicedNotice } from "../practiced";

/** "7’ler", "Toplama ve Çarpma" veya "Dört işlem" */
function levelName({ ops, table }: Level) {
  if (ops.length === OPS.length) return "Dört işlem";
  if (ops.length === 1 && ops[0] === "carpma") return table === null ? "Karışık çarpma" : tableName(table);
  const names = ops.map((op) => OP_NAMES[op]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} ve ${names.at(-1)}`;
}

export default function Game() {
  return (
    <>
      <Playing>{(day) => <Board day={day} />}</Playing>
      <Garage />
    </>
  );
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="carpim-yolu"
      session={session}
      drag
      tall
      resultDelay={300}
      replay={() => session.restart()}
      label="Üç şeritli yolda araba ve üstünde sayı yazan üç kapı"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={({ phase }) => phase === "choosing" && <LevelPicker session={session} />}
      controls={({ phase, level }) => (
        <>
          {phase !== "choosing" && (
            <button type="button" className="button-quiet" onClick={() => session.restart()}>
              Soru seç
            </button>
          )}
          {phase !== "choosing" && <ShareLevel key={writeLevel(level)} level={level} />}
        </>
      )}
      message={({ phase, solved, gear, left }) => (phase === "choosing" ? "Sorunu seç!" : left > 0 ? `Yanlışlarım: ${left} kaldı` : `${solved} doğru · Hız ${gear}`)}
      hint={({ waiting }) => waiting && { move: "side", text: "Arabayı doğru cevaba çek!" }}
      review={() => ({ items: session.wrongs.map((sum) => `${sumText(sum)} = ${solve(sum)}`), practice: () => session.practice() })}
      notice={({ phase }) => (phase === "practiced" ? practicedNotice(() => session.restart()) : null)}
    />
  );
}

/** Öğretmen veya veli, seçtiği sorularla açılan bağlantıyı gönderir. */
function ShareLevel({ level }: { level: Level }) {
  const [note, setNote] = useState("");
  async function share() {
    const url = `${window.location.origin}${window.location.pathname}?${writeLevel(level)}`;
    try {
      if (navigator.share) return await navigator.share({ title: "Çarpım Yolu", text: `Çalışma: ${levelName(level)}`, url });
      await navigator.clipboard.writeText(url);
      setNote("Kopyalandı");
    } catch (error) {
      // Paylaşım penceresini kapatmak hata sayılmaz.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNote("Paylaşılamadı");
    }
  }
  return (
    <button type="button" className="button-quiet" onClick={share}>
      {note || "Soruları gönder"}
    </button>
  );
}

function LevelPicker({ session }: { session: Session }) {
  const [asked, setAsked] = useState(() => parseLevel(new URLSearchParams(window.location.search)));
  const [ops, setOps] = useState<readonly Op[]>(["carpma"]);
  const start = (choice: Partial<Level>) => session.choose({ ops, table: null, limit: 20, ...choice });

  if (asked !== undefined) {
    return (
      <section aria-label="Gönderilen sorular" className="board-overlay justify-center">
        <div className="rounded-3xl bg-paper p-5 text-center">
          <h2 className="font-display text-4xl leading-none">{levelName(asked)}</h2>
          {usesLimit(asked) && <p className="mt-1 font-bold">{LIMIT_NAMES[asked.limit]}</p>}
          <p className="mt-2 text-ink-soft">Bu sorular sana gönderildi. Hazır mısın?</p>
          <button type="button" className="button mt-4 w-full" onClick={() => session.choose(asked)}>
            Başla
          </button>
          <button type="button" className="text-link mt-1" onClick={() => setAsked(undefined)}>
            Başka soru seç
          </button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Soru seç" className="board-overlay justify-center">
      <h2 className="text-center font-display text-3xl leading-none text-white">Ne çalışalım?</h2>
      <p className="text-center font-bold leading-tight text-white">İşlemlerden birini veya birkaçını seç</p>
      <ul className="grid grid-cols-4 gap-2">
        {OPS.map((op) => (
          <li key={op}>
            <button type="button" className="op-key" aria-label={OP_NAMES[op]} title={OP_NAMES[op]} aria-pressed={ops.includes(op)} onClick={() => setOps(toggleOp(ops, op))}>
              {SIGNS[op]}
            </button>
          </li>
        ))}
      </ul>
      {usesLimit({ ops }) ? (
        <ul className="grid grid-cols-2 gap-2.5">
          {LIMITS.map((limit) => (
            <li key={limit}>
              <button type="button" className="table-key" onClick={() => start({ limit })}>
                {LIMIT_NAMES[limit]}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2.5">
            {TABLES.map((table) => (
              <li key={table}>
                <button type="button" className="table-key" onClick={() => start({ table })}>
                  {tableName(table)}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="button w-full shrink-0" onClick={() => start({})}>
            Karışık
          </button>
        </>
      )}
    </section>
  );
}
