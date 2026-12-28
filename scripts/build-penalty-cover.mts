// Penaltı'nın kapağını ve paylaşım görselini çizer: node scripts/build-penalty-cover.mts
import { saveCover } from "./cover.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;
const at = (angle: number, r: number) => [Math.sin((angle * Math.PI) / 180) * r, -Math.cos((angle * Math.PI) / 180) * r].map((n) => n.toFixed(2)).join(" ");
const ring = (r: number, shift = 0) => Array.from({ length: 5 }, (_, i) => at(i * 72 + shift, r));

/** Öne doğru uçan top; (0, 0) merkezidir. */
const ball = `
<circle r="24" fill="#fff" ${line} stroke-width="2.6"/>
<path d="M${ring(9).join("L")}Z" fill="${NAVY}"/>
${[0, 72, 144, 216, 288].map((a) => `<path d="M${at(a, 9)}L${at(a, 17)}M${at(a, 17)}L${at(a + 36, 19)}L${at(a + 72, 17)}" fill="none" ${line} stroke-width="1.6"/><path d="M${at(a, 17)}L${at(a - 13, 22.6)}Q${at(a, 24.6)} ${at(a + 13, 22.6)}Z" fill="${NAVY}"/>`).join("")}
<path d="M-15 -11Q-11 -17 -4 -18.500" fill="none" stroke="#bfe7ff" stroke-width="3" stroke-linecap="round"/>`;

/** Sola uçan kaleci */
const keeper = `
<g ${line} stroke-width="1.8">
<path d="M17 5L30 11M16 9L27 19" fill="none" stroke-width="8"/><path d="M17 5L30 11M16 9L27 19" fill="none" stroke="#ff8a1f" stroke-width="4.600"/>
<path d="M-9 -4L-24 -13M-8 1L-24 -3" fill="none" stroke-width="8"/><path d="M-9 -4L-24 -13M-8 1L-24 -3" fill="none" stroke="#ff8a1f" stroke-width="4.600"/>
<path d="M-11 -7Q2 -10 13 0Q21 5 17 11Q9 13 -8 6Z" fill="#ff8a1f"/><path d="M11 -1Q21 4 18 11Q13 12.500 7 11Z" fill="#2f6fe0"/>
<circle cx="-26" cy="-14.500" r="4.600" fill="#fff"/><circle cx="-26" cy="-3" r="4.600" fill="#fff"/>
<circle cx="-11" cy="-10" r="8.500" fill="#f2bd90"/><path d="M-18.500 -14Q-15 -21 -7 -18.500Q0 -15 -3 -7Q-7 -9 -8 -13Q-13 -11 -18.500 -14Z" fill="#6b3f22"/></g>
<circle cx="-15" cy="-9" r="1.400" fill="${NAVY}"/><circle cx="-10" cy="-8" r="1.400" fill="${NAVY}"/><ellipse cx="-13" cy="-4.800" rx="1.800" ry="1.500" fill="#7a1240"/>`;

await saveCover("penalti", (width, height) => {
  const wide = width > 96;
  const [x, half] = [width / 2, wide ? 70 : 41];
  const net = [...Array.from({ length: Math.floor((half * 2) / 8) }, (_, i) => `M${x - half + 8 * (i + 1)} 18V66`), ...Array.from({ length: 5 }, (_, i) => `M${x - half} ${26 + i * 8}H${x + half}`)].join("");
  const fans = Array.from({ length: Math.ceil(width / 9) * 2 }, (_, i) => `<circle cx="${(i >> 1) * 9 + (i % 2 ? 4.5 : 0)}" cy="${i % 2 ? 14 : 5}" r="4.200" fill="${["#ff5f6d", "#ffd33d", "#ffffff", "#8be04e", "#ff9440"][(i * 7) % 5]}"/>`).join("");
  const stripes = Array.from({ length: Math.ceil(width / 32) + 1 }, (_, i) => `<path d="M${i * 32 - 8} 66H${i * 32 + 8}L${(i * 32 + 8 - x) * 1.5 + x} 96H${(i * 32 - 8 - x) * 1.5 + x}Z" fill="#6fd257"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#4a58bf"/>${fans}<path d="M0 20H${width}V66H0Z" fill="#3b47a3"/><path d="M0 66H${width}V96H0Z" fill="#5cc04a"/>${stripes}<path d="${net}" stroke="#fff" stroke-width="1" opacity=".55"/><path d="M${x - half} 68V17H${x + half}V68" fill="none" ${line} stroke-width="7"/><path d="M${x - half} 68V17H${x + half}V68" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><g transform="translate(${x - (wide ? 24 : 7)} ${wide ? 42 : 40}) scale(${wide ? 1.05 : 0.95})">${keeper}</g><g transform="translate(${x + (wide ? 30 : 17)} 66)"><path d="M-22 24L-40 40M-10 28L-19 42M-28 12L-46 23" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7" transform="scale(.9)"/>${ball}</g></svg>`;
});
