"use client";

import Link from "next/link";
import { useState } from "react";
import { Garage } from "@/components/Garage";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { multiplyRace } from "../race/info";
import { TABLES, parseTable, type Table } from "./rules";
import { Session } from "./session";

const tableName = (table: Table) => (table === null ? "Karışık" : `${table}’${table === 6 || table === 9 || table === 10 ? "lar" : "ler"}`);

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
      overlay={({ phase }) => phase === "choosing" && <TablePicker session={session} />}
      controls={({ phase, table }) => (
        <>
          {phase !== "choosing" && (
            <button type="button" className="button-quiet" onClick={() => session.restart()}>
              Tablo seç
            </button>
          )}
          {phase !== "choosing" && <ShareTable key={String(table)} table={table} />}
        </>
      )}
      message={({ phase, table, solved }) => (phase === "choosing" ? "Bir tablo seç!" : `${tableName(table)} · ${solved} doğru`)}
    />
  );
}

/** Öğretmen veya veli, seçtiği tabloyla açılan bağlantıyı gönderir. */
function ShareTable({ table }: { table: Table }) {
  const [note, setNote] = useState("");
  async function share() {
    const url = `${window.location.origin}${window.location.pathname}?tablo=${table ?? "karisik"}`;
    try {
      if (navigator.share) return await navigator.share({ title: "Çarpım Yolu", text: `Çarpım tablosu: ${tableName(table)}`, url });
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
      {note || "Tabloyu gönder"}
    </button>
  );
}

function TablePicker({ session }: { session: Session }) {
  const [asked, setAsked] = useState(() => parseTable(new URLSearchParams(window.location.search).get("tablo")));

  if (asked !== undefined) {
    return (
      <section aria-label="Gönderilen tablo" className="board-overlay justify-center">
        <div className="rounded-3xl bg-paper p-5 text-center">
          <h2 className="font-display text-4xl leading-none">{tableName(asked)}</h2>
          <p className="mt-2 text-ink-soft">Bu tablo sana gönderildi. Hazır mısın?</p>
          <button type="button" className="button mt-4 w-full" onClick={() => session.choose(asked)}>
            Başla
          </button>
          <button type="button" className="text-link mt-1" onClick={() => setAsked(undefined)}>
            Başka tablo seç
          </button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Çarpım tablosu seç" className="board-overlay justify-center">
      <h2 className="text-center font-display text-3xl leading-none text-white">Hangi tablo?</h2>
      <ul className="grid grid-cols-3 gap-2.5">
        {TABLES.map((table) => (
          <li key={table}>
            <button type="button" className="table-key" onClick={() => session.choose(table)}>
              {tableName(table)}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="button w-full shrink-0" onClick={() => session.choose(null)}>
        Karışık
      </button>
      <Link href={multiplyRace.path} className="button-quiet flex w-full shrink-0 items-center justify-center">
        İki kişi yarış
      </Link>
    </section>
  );
}
