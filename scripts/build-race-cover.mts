// Çarpım Yarışı'nın kapağını ve paylaşım görselini çizer: node scripts/build-race-cover.mts
import { writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { buddies, buddyShapes } from "../src/lib/buddies.ts";

const buddy = (index: number, x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size})" stroke-linecap="round" stroke-linejoin="round">${buddyShapes(buddies[index], "happy")
    .map(({ d, fill = "none", stroke, width, opacity }) => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${width}"` : ""}${opacity === undefined ? "" : ` opacity="${opacity}"`}/>`)
    .join("")}</g>`;

/** İki renkli tahta: üstte soru, altta iki takımın bilyesi. */
function draw(width: number, height: number) {
  const half = width / 2;
  const [cardWidth, cardHeight, size] = [Math.min(width * 0.84, 100), 27, height * 0.17];
  const tile = (x: number, value: number) =>
    `<rect x="${x - 11}" y="${height - 21}" width="22" height="16" rx="4" fill="#fff"/><text x="${x}" y="${height - 8.6}" font-size="12" fill="#23285c">${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${half}" height="${height}" fill="#ffb3a7"/><rect x="${half}" width="${half}" height="${height}" fill="#a9ccff"/><path d="M${half} 0V${height}" stroke="#fff" stroke-width="2"/>${buddy(0, half / 2, height * 0.6, size)}${buddy(1, half * 1.5, height * 0.6, size)}<g font-family="Arial, sans-serif" font-weight="900" text-anchor="middle">${tile(half / 2, 56)}${tile(half * 1.5, 54)}<rect x="${half - cardWidth / 2}" y="6" width="${cardWidth}" height="${cardHeight}" rx="7" fill="#23285c"/><text x="${half}" y="26.4" font-size="19" fill="#fff">7 × 8 = ?</text></g></svg>`;
}

/** Oyun listesindeki kart için dik çizim; kart alçalınca alttan ve üstten kırpılan yer boştur. */
function drawCard() {
  const tile = (x: number, value: number) =>
    `<rect x="${x - 10}" y="66" width="20" height="15" rx="4" fill="#fff"/><text x="${x}" y="77.6" font-size="11" fill="#23285c">${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96"><rect width="32" height="96" fill="#ffb3a7"/><rect x="32" width="32" height="96" fill="#a9ccff"/><path d="M32 0V96" stroke="#fff" stroke-width="1.6"/>${buddy(0, 16, 52, 12.5)}${buddy(1, 48, 52, 12.5)}<g font-family="Arial, sans-serif" font-weight="900" text-anchor="middle">${tile(16, 56)}${tile(48, 54)}<rect x="4" y="13" width="56" height="18" rx="5" fill="#23285c"/><text x="32" y="26.2" font-size="11.5" fill="#fff">7 × 8 = ?</text></g></svg>`;
}

writeFileSync("public/kapaklar/carpim-yarisi.svg", drawCard());
await sharp(Buffer.from(draw(96, 96)), { density: 900 }).resize(1200, 1200).png({ palette: true }).toFile("public/arama/carpim-yarisi.png");
await sharp(Buffer.from(draw(183, 96)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile("public/paylasim/carpim-yarisi.png");
console.log("Çarpım Yarışı görselleri hazır.");
