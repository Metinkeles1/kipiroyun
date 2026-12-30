// Türkiye Turu'nun kapağını ve paylaşım görselini çizer: node scripts/build-tour-cover.mts
import { REGION_COLORS, provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { saveCover } from "./cover.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;

const car = `<g ${line} stroke-width="2"><rect x="-10" y="-31" width="20" height="13" rx="1.500" fill="#d9a066"/><path d="M0 -31V-18M-4 -26H4" fill="none"/><path d="M-15 -7L-10 -19H9L16 -7Z" fill="#cfefff"/><path d="M0 -19V-7" fill="none"/><rect x="-23" y="-8.500" width="46" height="13" rx="5" fill="#ffc21f"/><path d="M-23 -2.500H23" stroke-dasharray="3.500 3.500" fill="none"/><circle cx="-12" cy="4.500" r="5.500" fill="#3a3f52"/><circle cx="12" cy="4.500" r="5.500" fill="#3a3f52"/><circle cx="-12" cy="4.500" r="1.800" fill="#fff"/><circle cx="12" cy="4.500" r="1.800" fill="#fff"/></g>`;
const tower = `<g ${line} stroke-width="1.700"><path d="M-7 0V-22H7V0Z" fill="#ffe3b0"/><rect x="-9" y="-29" width="18" height="7.500" rx="1.200" fill="#f3cf93"/><path d="M-9 -29L0 -43L9 -29Z" fill="#4f6f9c"/><path d="M-3 0V-6.500Q0 -10 3 -6.500V0Z" fill="#8a5a34"/><path d="M-4.500 -25.500H-2M2 -25.500H4.500M0 -17V-14.500" fill="none"/></g>`;
const tea = `<g ${line} stroke-width="1.700"><ellipse cy="0" rx="11" ry="3.200" fill="#fff"/><path d="M-6 -20Q-4 -12 -5.500 -7Q-6.500 -1.500 -3.500 -.5H3.500Q6.500 -1.500 5.500 -7Q4 -12 6 -20Z" fill="#d94a1f"/><path d="M-6 -20Q-5.500 -18 -5.200 -16.500H5.200Q5.500 -18 6 -20Z" fill="#fff"/></g>`;
const chimneys = `<g ${line} stroke-width="1.600"><path d="M-11 0L-9 -13H-5L-3 0ZM-2 0L0 -19H5L8 0ZM8 0L9.500 -10H13L15 0Z" fill="#f1cf9b"/><path d="M-11 -12L-7 -20L-3 -12ZM-2.500 -18L2.500 -27L7.500 -18ZM7.500 -9L11.200 -16L15 -9Z" fill="#8a6248"/></g>`;

await saveCover("turkiye-turu", (width, height) => {
  const x = width / 2;
  const wide = width > 96;
  const size = wide ? 0.176 : 0.118;
  // Harita kare kapakta kenarlardan taşar, ülke yine tanınır.
  const map = `<g transform="translate(${x - 500 * size} ${wide ? 14 : 27}) scale(${size})" stroke="#fff" stroke-width="${0.5 / size}" stroke-linejoin="round">${provinces.map(({ d, region }) => `<path d="${d}" fill="${REGION_COLORS[region]}"/>`).join("")}</g>`;
  const at = (dx: number, y: number, art: string, scale = 1) => `<g transform="translate(${x + dx} ${y}) scale(${scale})">${art}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#35b4ea"/><path d="M4 12Q8 9 12 12T20 12M${width - 24} 20Q${width - 20} 17 ${width - 16} 20T${width - 8} 20" fill="none" stroke="#a6e6fb" stroke-width="1.800" stroke-linecap="round"/>${map}<path d="M-4 ${height + 4}V${height - 13}Q${x} ${height - 27} ${width + 4} ${height - 13}V${height + 4}Z" fill="#7a86a3" ${line} stroke-width="2"/><path d="M4 ${height - 6}Q${x} ${height - 19} ${width - 4} ${height - 6}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>${wide ? at(-62, 47, tower, 0.95) + at(58, 44, tea, 1.05) + at(6, 52, chimneys, 0.95) : at(-32, 47, tower, 0.88) + at(33, 43, tea, 0.95) + at(2, 52, chimneys, 0.8)}${at(0, height - 19, car, wide ? 1.05 : 0.95)}</svg>`;
});
