import type { Shape } from "@/lib/buddies";
import { FACE, HOUR_HAND, MINUTE_HAND, NUMBERS, NUMBER_SIZE, PIN, hourAngle, minuteAngle } from "./dial";

const Line = ({ shape: { d, fill = "none", stroke, width }, turn }: { shape: Shape; turn?: number }) => (
  <path d={d} fill={fill} stroke={stroke} strokeWidth={width} strokeLinecap="round" transform={turn === undefined ? undefined : `rotate(${turn})`} />
);

/** time null ise kollar çizilmez; öğrenci kâğıtta kendisi çizer. */
export function Clock({ time, label, className }: { time: number | null; label: string; className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} role="img" aria-label={label}>
      {FACE.map((shape) => (
        <Line key={shape.d} shape={shape} />
      ))}
      <g fill="#23285c" fontSize={NUMBER_SIZE} fontWeight="800" textAnchor="middle">
        {NUMBERS.map(({ text, x, y }) => (
          <text key={text} x={x} y={y + NUMBER_SIZE * 0.36}>{text}</text>
        ))}
      </g>
      {time !== null && (
        <>
          <Line shape={MINUTE_HAND} turn={minuteAngle(time)} />
          <Line shape={HOUR_HAND} turn={hourAngle(time)} />
        </>
      )}
      <Line shape={PIN} />
    </svg>
  );
}
