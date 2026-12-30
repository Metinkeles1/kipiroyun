// Obur Delik'in kapağını ve paylaşım görselini çizer: node scripts/build-hole-cover.mts
import { saveCover } from "./cover.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;

const house = (wall: string, roof: string) => `<g ${line} stroke-width="1.600"><path d="M-11 0V-27H11V0Z" fill="${wall}"/><path d="M-12.500 -27L-9 -33H9L12.500 -27Z" fill="${roof}"/>${[-22, -13].map((y) => [-7, 2].map((x) => `<rect x="${x}" y="${y}" width="5" height="5.500" rx=".8" fill="#fff3c4"/>`).join("")).join("")}</g>`;
const taxi = `<g ${line} stroke-width="1.600"><path d="M-8 -5L-5 -11H5L8 -5Z" fill="#bfe6ff"/><rect x="-13" y="-6" width="26" height="8" rx="3" fill="#ffc21f"/><rect x="-3" y="-14" width="6" height="3" rx="1" fill="#fff"/><circle cx="-7" cy="2.500" r="3" fill="#3a3f52"/><circle cx="7" cy="2.500" r="3" fill="#3a3f52"/></g>`;
const tomato = `<g ${line} stroke-width="1.500"><ellipse rx="6" ry="5.300" fill="#f0413a"/><path d="M-3.500 -4.500L0 -3L3.500 -4.500L1 -6.500L0 -8L-1 -6.500Z" fill="#2f9e4d"/></g>`;
const burger = `<g ${line} stroke-width="1.500"><path d="M-8 4H8V5.500Q8 8 5.500 8H-5.500Q-8 8 -8 5.500Z" fill="#e79a45"/><path d="M-9 1.500H9V4H-9Z" fill="#7a3f22"/><path d="M-9 -1Q-6 2 -3 -.5T3 -.5T9 -1V1.500H-9Z" fill="#8be04e"/><path d="M-8 -1Q-8 -8 0 -8T8 -1Z" fill="#f0a44e"/></g>`;

const mouth = `<ellipse cy="3" rx="33" ry="17" fill="${NAVY}" opacity=".3"/><ellipse rx="31" ry="15.500" fill="#8b4dff" ${line} stroke-width="2.200"/>${[[-27, 3], [-19, 9.500], [-7, 12.800], [7, 12.800], [19, 9.500], [27, 3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900" fill="#c9a8ff"/>`).join("")}
<ellipse cy="-.5" rx="24.500" ry="10.500" fill="#ff5f9e" ${line} stroke-width="1.800"/><path d="M-23 2.500Q-14 -3 0 -3T23 2.500Q15 10 0 10T-23 2.500Z" fill="#2b0f45"/>
<path d="M-6 -11H-.7V-5.500H-6ZM.7 -11H6V-5.500H.7Z" fill="#fff" ${line} stroke-width="1.300"/>
<g ${line} stroke-width="2"><circle cx="-10" cy="-19" r="8.500" fill="#fff"/><circle cx="10" cy="-19" r="8.500" fill="#fff"/></g><circle cx="-8" cy="-20.500" r="4.200" fill="${NAVY}"/><circle cx="12" cy="-20.500" r="4.200" fill="${NAVY}"/><circle cx="-6.500" cy="-22" r="1.400" fill="#fff"/><circle cx="13.500" cy="-22" r="1.400" fill="#fff"/>`;

await saveCover("obur-delik", (width, height) => {
  const wide = width > 96;
  const x = width / 2;
  const row = [[-39, "#f0605a", "#b8403c"], [-14, "#ffb84a", "#d2703a"], [11, "#4fb3e8", "#2f6fb8"], [36, "#5cc47c", "#2f8a5a"], ...(wide ? [[-64, "#b18cff", "#7d5cd0"], [61, "#ff8fb8", "#d0517f"], [-89, "#5cc47c", "#2f8a5a"], [86, "#ffb84a", "#d2703a"]] : [])] as [number, string, string][];
  const houses = row.map(([dx, wall, roof], i) => `<g transform="translate(${x + dx + 1.500} ${38 - (i % 2) * 2})">${house(wall, roof)}</g>`).join("");
  // Lokmalar ağza doğru uçar.
  const food = [[-34, 48, -18, tomato, 1], [33, 82, 14, tomato, 0.95], [-35, 84, 12, burger, 0.95], [34, 45, -16, taxi, 0.82], ...(wide ? [[-62, 66, 10, taxi, 1], [63, 64, -12, burger, 1.2], [-80, 50, 0, tomato, 0.9], [82, 84, 0, tomato, 1]] : [])] as [number, number, number, string, number][];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#8fdcff"/>${houses}<rect y="37" width="${width}" height="60" fill="#7ed957"/><path d="M0 37H${width}V41H0Z" fill="#e9d3b0" ${line} stroke-width="1.400"/>${food.map(([dx, y, turn, art, size]) => `<g transform="translate(${x + dx} ${y}) rotate(${turn}) scale(${size})">${art}</g>`).join("")}<g transform="translate(${x} ${wide ? 70 : 69})">${mouth}</g></svg>`;
});
