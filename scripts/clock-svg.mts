import { FACE, HOUR_HAND, MINUTE_HAND, NUMBERS, NUMBER_SIZE, PIN, hourAngle, minuteAngle } from "../src/games/saat-okuma/dial.ts";
import type { Shape } from "../src/lib/buddies.ts";

const shape = ({ d, fill = "none", stroke, width }: Shape, turn = 0) =>
  `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"` : ""}${turn ? ` transform="rotate(${turn})"` : ""}/>`;

/** Kapaklarda kullanılan saat; x ve y sol üst köşedir. */
export const clockSvg = (time: number, x: number, y: number, size: number) =>
  `<g transform="translate(${x + size / 2} ${y + size / 2}) scale(${size / 100})">${FACE.map((part) => shape(part)).join("")}<g fill="#23285c" font-family="Arial, sans-serif" font-weight="900" font-size="${NUMBER_SIZE}" text-anchor="middle">${NUMBERS.map(
    (number) => `<text x="${number.x.toFixed(1)}" y="${(number.y + NUMBER_SIZE * 0.36).toFixed(1)}">${number.text}</text>`,
  ).join("")}</g>${shape(MINUTE_HAND, minuteAngle(time))}${shape(HOUR_HAND, hourAngle(time))}${shape(PIN)}</g>`;
