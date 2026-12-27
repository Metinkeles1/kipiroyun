"use client";

import { useState } from "react";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { progressKey } from "@/lib/level";
import { readStored } from "@/lib/storage";
import { savePicture } from "./art";
import { paints, type Picture } from "./pictures";
import { Session } from "./session";

/** Boyama tahtası; album hangi resimlerin sırayla geleceğini belirler. */
export function PaintBoard({ slug, album }: { slug: string; album: readonly Picture[] }) {
  return <Playing>{(day) => <Board day={day} slug={slug} album={album} />}</Playing>;
}

function Board({ day, slug, album }: { day: DayKey; slug: string; album: readonly Picture[] }) {
  const [session] = useState(() => new Session(day, readStored(progressKey(slug, day)), album));

  return (
    <SessionBoard
      slug={slug}
      session={session}
      resultDelay={1800}
      label={`Boyanacak resim: ${session.picture.name}`}
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      dock={({ paint }) => (
        <ul aria-label="Boyalar" className="paint-dock">
          {paints.map(({ name, color }, index) => (
            <li key={name}>
              <button type="button" className="paint" style={{ background: color }} aria-label={name} title={name} aria-pressed={index === paint} onClick={() => session.choose(index)} />
            </li>
          ))}
        </ul>
      )}
      controls={({ left, started, done }) => (
        <>
          {left === 0 && !done && (
            <button type="button" className="button" onClick={() => session.finish()}>
              Bitti!
            </button>
          )}
          {!done && (
            <button type="button" className="button-quiet" onClick={() => session.undo()} disabled={!session.canUndo}>
              Geri al
            </button>
          )}
          {left === 0 ? (
            <button type="button" className="button-quiet" onClick={() => savePicture(session.picture, session.fills)}>
              Resmi kaydet
            </button>
          ) : (
            <button type="button" className="button-quiet" onClick={() => session.restart()} disabled={!started}>
              Temizle
            </button>
          )}
        </>
      )}
      message={({ left, done }) => (done || left === 0 ? "Çok güzel oldu!" : `${left} parça kaldı`)}
    />
  );
}
