import type { Shape } from "../../lib/buddies.ts";

/** Saat çizimi: merkez (0, 0), yarıçap 50. Oyun, yarış ve kapaklar aynı yolları kullanır. */
const spokes = (count: number, from: number, to: number, skip = 0) =>
  Array.from({ length: count }, (_, i) => i)
    .filter((i) => skip === 0 || i % skip !== 0)
    .map((i) => {
      const angle = (i / count) * Math.PI * 2;
      const at = (r: number) => `${(Math.sin(angle) * r).toFixed(2)} ${(-Math.cos(angle) * r).toFixed(2)}`;
      return `M${at(from)}L${at(to)}`;
    })
    .join("");
const circle = (r: number) => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;

export const FACE: Shape[] = [
  { d: circle(49), fill: "#2f8fe0" },
  { d: circle(43.5), fill: "#ffffff" },
  { d: spokes(60, 40, 42, 5), stroke: "#8d99c4", width: 0.9 },
  { d: spokes(12, 38.5, 42), stroke: "#23285c", width: 2 },
];
export const NUMBERS = Array.from({ length: 12 }, (_, i) => {
  const angle = ((i + 1) / 12) * Math.PI * 2;
  return { text: String(i + 1), x: Math.sin(angle) * 31.5, y: -Math.cos(angle) * 31.5 };
});
export const NUMBER_SIZE = 11.5;

/** Kısa kırmızı kol saati, uzun mavi kol dakikayı gösterir. İkisi de yukarı bakar, açıyla döndürülür. */
export const HOUR_HAND: Shape = { d: "M0 5V-15.5", stroke: "#d8343c", width: 6 };
export const MINUTE_HAND: Shape = { d: "M0 6V-25.5", stroke: "#1f5fc4", width: 3.8 };
export const PIN: Shape = { d: circle(4), fill: "#23285c" };
/** Derece */
export const hourAngle = (time: number) => time / 2;
export const minuteAngle = (time: number) => (time % 60) * 6;
