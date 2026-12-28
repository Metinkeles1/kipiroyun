// Slime Atölyesi'nin kapağını ve paylaşım görselini çizer: node scripts/build-slime-cover.mts
import { writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { toolOf, toppings, type ToolId } from "../src/games/slime-atolyesi/shelf.ts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;
const tool = (id: ToolId) => {
  const { shapes } = toolOf(id);
  return shapes.map(({ d }) => `<path d="${d}" ${line} stroke-width="4"/>`).join("") + shapes.map(({ d, fill }) => `<path d="${d}" fill="${fill}"/>`).join("");
};
const [bottle, jar] = [tool("dye-2"), tool("topping-1")];
const deco = (kind: number, color: number, x: number, y: number, size: number, turn = 0) =>
  `<path d="${toppings[kind].d}" fill="${toppings[kind].colors[color]}" ${line} stroke-width="1.6" transform="translate(${x} ${y}) rotate(${turn}) scale(${size}) translate(-12 -12)"/>`;
const eye = (x: number) =>
  `<circle cx="${x}" cy="1" r="6.200" fill="#fff" ${line} stroke-width="1.4"/><circle cx="${x + 0.6}" cy="1.600" r="4" fill="${NAVY}"/><circle cx="${x - 0.8}" cy="0" r="1.500" fill="#fff"/>`;

/** Kabından taşıp damlayan slime; (0, 0) yüzün ortasıdır. */
const slime = `
<path d="M-31 8C-31 26 -20 37 -10 37H10C20 37 31 26 31 8Z" fill="url(#s)"/>
<path d="M-31 8C-31 26 -20 37 -10 37H10C20 37 31 26 31 8Z" fill="#fff" opacity=".22"/>
<path d="M-31 8C-31 26 -20 37 -10 37H10C20 37 31 26 31 8" fill="none" ${line} stroke-width="5.200"/>
<path d="M-31 8C-31 26 -20 37 -10 37H10C20 37 31 26 31 8" fill="none" stroke="#e9f4ff" stroke-width="2.200" stroke-linecap="round"/>
${deco(1, 2, -8, 30, 0.2)}${deco(2, 2, 11, 28, 0.28, 10)}
<path d="M-35 8C-37 -2 -31 -7 -27 -9C-27 -20 -18 -25 -11 -23C-6 -33 9 -33 13 -23C22 -25 28 -18 27 -9C33 -7 37 -1 35 8C34 13 29 13 28 9C27 6 24 6 24 10V20A4 4 0 0 1 16 20V13C16 9 12 9 11 12C10 16 4 16 3 13C1 10 -3 10 -4 13C-5 16 -10 16 -11 13C-12 10 -15 10 -15 14V25A4.200 4.200 0 0 1 -23.400 25V11C-23.400 7 -27 7 -28 10C-29 14 -34 13 -35 8Z" fill="url(#s)" ${line} stroke-width="2.200"/>
<path d="M-23 -9Q-22 -17 -15 -18M-6 -24Q-3 -28 2 -28" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".9"/>
<path d="M-20 15V22" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>
${deco(2, 0, -14, -13, 0.34, -12)}${deco(3, 0, 18, -14, 0.32, 12)}${deco(1, 1, 5, -19, 0.2)}${deco(1, 3, -29, 0, 0.18)}${deco(1, 2, 29, 0, 0.18)}
<g transform="translate(0 -4)">${eye(-9)}${eye(9)}<ellipse cx="-18" cy="7" rx="3.500" ry="2" fill="#ff2f6d" opacity=".5"/><ellipse cx="18" cy="7" rx="3.500" ry="2" fill="#ff2f6d" opacity=".5"/><path d="M-4 7H4Q4 13 0 13T-4 7Z" fill="#7a1240" ${line} stroke-width="1.400"/></g>`;

const draw = (width: number, height: number) => {
  const [x, y] = [width / 2, 52];
  const rays = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30 + 15})" d="M0 0L-14 -130H14Z"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#ff9ad2"/><stop offset=".55" stop-color="#ff5fae"/><stop offset="1" stop-color="#d84bd0"/></linearGradient></defs><rect width="${width}" height="${height}" fill="#a67cf2"/><g fill="#b792f7" transform="translate(${x} ${y})">${rays}</g><path d="M0 82H${width}V96H0Z" fill="#e9a76c"/><path d="M0 82H${width}V84.500H0Z" fill="#ffd3a3"/>${width > 96 ? `<g transform="translate(${x - 52} 40) rotate(150) scale(.62)">${bottle}</g><g transform="translate(${x + 52} 40) rotate(210) scale(.62)">${jar}</g>` : ""}<g transform="translate(${x} ${y})">${slime}</g></svg>`;
};

writeFileSync("public/kapaklar/slime-atolyesi.svg", draw(96, 96));
await sharp(Buffer.from(draw(183, 96)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile("public/paylasim/slime-atolyesi.png");
console.log("Slime Atölyesi görselleri hazır.");
