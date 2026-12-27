"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored, writeStored } from "@/lib/storage";
import { INK } from "../draw";
import { saveLook } from "./art";
import { slots, type Option } from "./parts";
import { Session, type SessionStatus } from "./session";

const SLUG = "kahramanini-yap";
/** Serbest yapılan kahraman bölümden bölüme taşınır. */
const FREE_KEY = `${SLUG}:hero`;

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(SLUG, day)), readStored(FREE_KEY)));
  const keepFree = () => session.status.mode === "free" && writeStored(FREE_KEY, session.look);

  return (
    <SessionBoard
      slug={SLUG}
      session={session}
      resultDelay={1900}
      label="Parçaları değiştirilen kahraman"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      dock={(status) => (
        <Parts
          status={status}
          onSlot={(slot) => session.pickSlot(slot)}
          onOption={(option) => {
            session.choose(option);
            keepFree();
          }}
        />
      )}
      controls={({ mode, moves }) =>
        mode === "free" ? (
          <>
            <button type="button" className="button-quiet" onClick={() => session.setMode("copy")}>
              Bölüme dön
            </button>
            <button
              type="button"
              className="button-quiet"
              onClick={() => {
                session.shuffle();
                keepFree();
              }}
            >
              Karıştır
            </button>
            <button type="button" className="button-quiet" onClick={() => saveLook(session.look, session.scene)}>
              Resmi kaydet
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button-quiet" onClick={() => session.setMode("free")}>
              Kendin yap
            </button>
            <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={moves === 0}>
              Yeniden
            </button>
          </>
        )
      }
      message={({ mode, left, done, shown }) =>
        mode === "free" ? "Bu senin kahramanın!" : done ? "Tıpatıp aynısı!" : shown ? `${left} parça farklı` : "Unuttuysan karta dokun"
      }
    />
  );
}

type PartsProps = { status: SessionStatus; onSlot: (slot: number) => void; onOption: (option: number) => void };

/** Üstte değişecek yerler, altta o yerin altı seçeneği */
function Parts({ status: { active, slot, look, done }, onSlot, onOption }: PartsProps) {
  const { view, options, name } = slots[slot];
  return (
    <div className="maker-dock">
      <div role="group" aria-label="Neresi değişsin?" className="maker-slots">
        {active.map((index) => (
          <button key={index} type="button" className="maker-slot" aria-pressed={index === slot} onClick={() => onSlot(index)}>
            {slots[index].name}
          </button>
        ))}
      </div>
      <div role="group" aria-label={`${name} seçenekleri`} className="maker-options">
        {options.map((option, index) => (
          <button key={option.name} type="button" className="maker-option" aria-label={option.name} title={option.name} aria-pressed={look[slot] === index} disabled={done} onClick={() => onOption(index)}>
            <OptionIcon option={option} view={view} />
          </button>
        ))}
      </div>
    </div>
  );
}

function OptionIcon({ option: { under = [], parts, ink = [] }, view }: { option: Option; view: string }) {
  if (parts.length === 0 && ink.length === 0) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19 19 5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18" fill="none" stroke="#8d99ab" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox={view} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {[...under, ...parts].map(({ d, color }, i) => (
        <path key={i} d={d} fill={color} stroke={INK} strokeWidth="1.4" />
      ))}
      {ink.map(({ d, width, color = INK }, i) => (
        <path key={`ink-${i}`} d={d} fill={width === 0 ? color : "none"} stroke={width === 0 ? "none" : color} strokeWidth={width} />
      ))}
    </svg>
  );
}
