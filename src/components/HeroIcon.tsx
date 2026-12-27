import { INK } from "@/games/draw";
import type { Hero } from "@/games/heroes";

export function HeroIcon({ hero: { parts, ink }, locked = false, className }: { hero: Hero; locked?: boolean; className: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={locked ? { filter: "brightness(0)", opacity: 0.35 } : undefined}>
      {parts.map(({ d, color }, i) => (
        <path key={i} d={d} fill={color} stroke={INK} strokeWidth="1.4" />
      ))}
      {ink.map(({ d, width, color = INK }, i) => (
        <path key={`ink-${i}`} d={d} fill={width === 0 ? color : "none"} stroke={width === 0 ? "none" : color} strokeWidth={width} />
      ))}
    </svg>
  );
}
