"use client";

import { useEffect, useRef, useState } from "react";

/** `side` sağa sola, `up` yukarı, `swipe` önce yana sonra yukarı kaydırır, `tap` dokunur. */
export type Hint = { move: "side" | "up" | "swipe" | "tap"; text: string; /** Oyun beklemiyorsa ilk dokunuşta bir daha çıkmamak üzere kapanır. */ once?: boolean };

/** Oyunun nasıl oynandığını gösteren el. Oyuncu dokunurken gizlenir, dokunuşları engellemez. */
export function TouchHint({ move, text, once }: Hint) {
  const hintRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"shown" | "pressed" | "used">("shown");

  useEffect(() => {
    const board = hintRef.current!.parentElement!;
    const press = () => setState(once ? "used" : "pressed");
    const lift = () => setState((now) => (now === "pressed" ? "shown" : now));
    const key = (event: KeyboardEvent) => event.key.startsWith("Arrow") && press();
    board.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    window.addEventListener("keydown", key);
    return () => {
      board.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      window.removeEventListener("keydown", key);
    };
  }, [once]);

  return (
    <div ref={hintRef} className="touch-hint" data-move={move} data-once={once} hidden={state !== "shown"}>
      <p role="status">{text}</p>
      <div className="touch-track" aria-hidden="true">
        <svg viewBox="0 0 48 56" className="touch-hand" fill="#ffffff" stroke="#23285c" strokeWidth="3" strokeLinejoin="round">
          <path d="M17 31V8.500a4.500 4.500 0 0 1 9 0V23l12.500 2.800a6 6 0 0 1 4.600 6.700l-1.700 12.300A9.500 9.500 0 0 1 32 53H22.500a9.500 9.500 0 0 1-7.800-4.100L5.600 35.600a4.300 4.300 0 0 1 6.600-5.500Z" />
        </svg>
      </div>
    </div>
  );
}
