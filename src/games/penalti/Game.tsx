"use client";

import { useEffect, useRef, useState } from "react";
import { Picker } from "@/components/Picker";
import { Playing, SessionBoard } from "@/components/SessionBoard";
import type { DayKey } from "@/lib/day";
import { BALL_KEY, KIT_KEY, balls, kits, type Ball, type Kit } from "./looks";
import { Session } from "./session";

export default function Game() {
  return <Playing>{(day) => <Board day={day} />}</Playing>;
}

function Board({ day }: { day: DayKey }) {
  const [session] = useState(() => new Session(day));

  return (
    <SessionBoard
      slug="penalti"
      session={session}
      drag
      tall
      resultDelay={300}
      replay={() => session.start()}
      label="Üç boyutlu stadyum: penaltı noktasında top, kalede kaleci"
      load={async () => {
        const { createGame } = await import("./scene");
        return (parent) => createGame(parent, session);
      }}
      overlay={({ phase }) =>
        phase === "ready" && (
          <section aria-label="Top ve forma seçimi" className="board-overlay stage-menu">
            <Picker title="Topun" list={balls} storageKey={BALL_KEY} icon={(ball) => <BallIcon ball={ball} />} />
            <Picker title="Forman" list={kits} storageKey={KIT_KEY} icon={(kit) => <KitIcon kit={kit} />} />
            <button type="button" className="button w-full shrink-0" onClick={() => session.start()}>
              Maça çık!
            </button>
          </section>
        )
      }
      hint={({ phase, fresh }) => phase === "aim" && fresh && { move: "up", text: "Kaleye kaydır ve bırak!" }}
      controls={({ phase }) =>
        phase === "over" && (
          <button type="button" className="button-quiet" onClick={() => session.leave()}>
            Top değiştir
          </button>
        )
      }
      message={({ phase, streak }) => (phase === "ready" ? "Topunu ve formanı seç!" : streak > 1 ? `${streak} gol üst üste!` : "Topu kaleye doğru kaydır.")}
    />
  );
}

const SIZE = 72;

/** Sahnedeki topun aynı desenle çizilmiş küçük resmi */
function BallIcon({ ball }: { ball: Ball }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const r = SIZE / 2;
    for (let py = 0; py < SIZE; py++) {
      for (let px = 0; px < SIZE; px++) {
        const [x, y] = [(px + 0.5 - r) / r, (r - py - 0.5) / r];
        if (x * x + y * y > 0.97) continue;
        const z = Math.sqrt(1 - x * x - y * y);
        // Top biraz eğik durur, deseni daha iyi görünür.
        ctx.fillStyle = ball.color([x * 0.9 + z * 0.44, y * 0.94 + (z * 0.9 - x * 0.44) * 0.34, (z * 0.9 - x * 0.44) * 0.94 - y * 0.34]);
        ctx.fillRect(px, py, 1, 1);
        ctx.fillStyle = `rgb(20 22 66 / ${Math.max(0, 0.45 - (z * 0.7 - x * 0.35 + y * 0.6) * 0.5).toFixed(2)})`;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }, [ball]);
  return <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-hidden="true" />;
}

function KitIcon({ kit }: { kit: Kit }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#23285c" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M7.500 14.500h9V21h-3.700L12 18.500 11.200 21H7.500Z" fill={kit.shorts} />
      <path d="M8.500 3 3 6l1.800 4.200 2.700-1V15h9V9.200l2.700 1L21 6l-5.500-3Q12 6 8.500 3Z" fill={kit.shirt} />
    </svg>
  );
}
