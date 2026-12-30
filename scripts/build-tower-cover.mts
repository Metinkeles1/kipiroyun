// Kule'nin kapağını ve paylaşım görselini çizer: node scripts/build-tower-cover.mts
import { saveCover } from "./cover.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;

/** Önü açık oda: tabanı 0, ortası x = 0; eni 44, boyu 23 */
const room = (wall: string, trim: string, floor: string, inside: string) => `<g ${line} stroke-width="1.700"><rect x="-22" y="-23" width="44" height="23" rx="1.600" fill="${wall}"/><path d="M-21 -5H21V-2H-21Z" fill="${floor}" stroke="none"/><rect x="-23" y="-3" width="46" height="4" rx="1.300" fill="${trim}"/><rect x="-23" y="-25" width="46" height="3.600" rx="1.300" fill="#fff6e6"/></g><g ${line} stroke-width="1.400">${inside}</g>`;
const pane = (x: number) => `<rect x="${x}" y="-18.500" width="8" height="7" rx=".8" fill="#e8f8ff"/><path d="M${x + 4} -18.500V-11.500" fill="none" stroke-width="1"/>`;

const bedroom = room("#a98bff", "#7a4fe0", "#d9a066", `${pane(8)}<path d="M-17 -3V-14H-14V-3Z" fill="#8a5a3a"/><path d="M-14 -4V-8.500H7Q9 -8.500 9 -6.500V-4Z" fill="#4fb3e8"/><rect x="-13.500" y="-11.500" width="8" height="4" rx="1.800" fill="#fff"/>`);
const kitchen = room("#7fe0c6", "#1fa98a", "#f1e3c8", `<rect x="-17" y="-19" width="10" height="16" rx="1.500" fill="#ff7a6b"/><path d="M-17 -12H-7M-9.500 -16V-14M-9.500 -10V-7" fill="none"/><rect x="-3" y="-11" width="11" height="8" rx="1" fill="#fff"/><rect x="-1" y="-8.500" width="7" height="4" rx=".6" fill="#ffb84a"/><path d="M-1 -11.500V-15H6V-11.500Z" fill="#b9c4dc"/>${pane(11)}`);
const garage = room("#c6d0e6", "#4a5680", "#8a94ae", `${pane(9)}<path d="M-10 -9L-7 -14.500H3L7 -9Z" fill="#bfe6ff"/><rect x="-15" y="-10" width="26" height="6" rx="2.400" fill="#ffc21f"/><circle cx="-9" cy="-4" r="2.700" fill="#3a3f52"/><circle cx="5" cy="-4" r="2.700" fill="#3a3f52"/>`);
const garden = room("#a9e887", "#3a9a45", "#5fb548", `<path d="M-13 -3V-10" stroke="#8a5a3a" stroke-width="2.600"/><circle cx="-13" cy="-13" r="5.500" fill="#3fa556"/><path d="M12 -3V-9" stroke="#8a5a3a" stroke-width="2.600"/><circle cx="12" cy="-12" r="4.800" fill="#3fa556"/>${[-4, 1, 5.5].map((x, i) => `<path d="M${x} -3V-7" stroke="#2f8a5a"/><circle cx="${x}" cy="-8" r="2.100" fill="${["#ff5f9e", "#ffd33d", "#ff5f9e"][i]}"/>`).join("")}`);

const hook = `<g ${line}><path d="M0 -36V-90M-18 -24.500L-4 -33M18 -24.500L4 -33" fill="none" stroke-width="1.900"/><rect x="-7" y="-39" width="14" height="7.500" rx="1.800" fill="#ffc21f" stroke-width="1.700"/><path d="M-2 -39H2V-31.500H-2Z" fill="${NAVY}" stroke="none"/></g>`;
const cloud = (x: number, y: number, size: number) => `<path transform="translate(${x} ${y}) scale(${size})" d="M-12 5Q-17 5 -16 1T-9 -3Q-7 -9 0 -8T8 -3Q15 -4 15 1T11 5Z" fill="#fff"/>`;

await saveCover("kule", (width, height) => {
  const x = width / 2;
  const wide = width > 96;
  const clouds = [[-36, 45, 0.8], [38, 60, 0.75], ...(wide ? [[-70, 24, 1.1], [66, 28, 1.2], [-74, 72, 0.8], [78, 78, 0.9]] : [])].map(([dx, y, size]) => cloud(x + dx, y, size)).join("");
  const at = (dx: number, y: number, art: string, turn = 0) => `<g transform="translate(${x + dx} ${y}) rotate(${turn})">${art}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#3f9ff5"/><stop offset="1" stop-color="#c9efff"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/>${clouds}${at(-2, 108, garden)}${at(3, 83, garage)}${at(0, 58, kitchen)}${at(6, 28, hook + bedroom, -7)}</svg>`;
});
