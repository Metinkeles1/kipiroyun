// Saat Kaç oyununun kapağını ve paylaşım görselini çizer: node scripts/build-clock-cover.mts
import { writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { clockSvg } from "./clock-svg.mts";

const NAVY = "#23285c";
const line = `stroke="${NAVY}" stroke-linejoin="round" stroke-linecap="round"`;
/** Çalar saat: iki çan, tokmak ve ayaklar; (0, 0) saatin merkezidir. */
const alarm = (time: number) =>
  `<path d="M-19 25L-25 36M19 25L25 36" ${line} stroke-width="6"/><path d="M0 -32V-43" ${line} stroke-width="4"/><circle cy="-43" r="4" fill="#ffd23f" ${line} stroke-width="2"/>${[-1, 1]
    .map((side) => `<g transform="scale(${side} 1) rotate(38)"><path d="M-12 -35A12 12 0 0 1 12 -35Z" fill="#ff8a1f" ${line} stroke-width="2"/></g>`)
    .join("")}${clockSvg(time, -34, -34, 68)}`;
const draw = (width: number, height: number) => {
  const [x, y] = [width / 2, height / 2 + 5];
  const rays = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 0L-14 -130H14Z"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#ffd76a"/><g fill="#ffe59a" transform="translate(${x} ${y})">${rays}</g><ellipse cx="${x}" cy="${y + 38}" rx="30" ry="3.5" fill="${NAVY}" opacity=".18"/><g transform="translate(${x} ${y})">${alarm(3 * 60)}</g></svg>`;
};

writeFileSync("public/kapaklar/saat-okuma.svg", draw(96, 96));
await sharp(Buffer.from(draw(183, 96)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile("public/paylasim/saat-okuma.png");
console.log("Saat Kaç görselleri hazır.");
