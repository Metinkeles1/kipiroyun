// İki kişilik yarışların kart, arama ve paylaşım görsellerini çizer: node scripts/build-race-cover.mts
import { readFileSync, writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { heroOf } from "../src/games/heroes.ts";
import { races } from "../src/games/race/info.ts";
import { provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { clockSvg } from "./clock-svg.mts";
import { buddies, buddyShapes } from "../src/lib/buddies.ts";

const NAVY = "#23285c";
type Box = { x: number; y: number; width: number; height: number };
type Art = { question: (box: Box) => string; tiles: [(box: Box) => string, (box: Box) => string] };

const buddy = (index: number, x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size})" stroke-linecap="round" stroke-linejoin="round">${buddyShapes(buddies[index], "happy")
    .map(({ d, fill = "none", stroke, width, opacity }) => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${width}"` : ""}${opacity === undefined ? "" : ` opacity="${opacity}"`}/>`)
    .join("")}</g>`;

const text = (value: string, share: number, color: string) => ({ x, y, width, height }: Box) =>
  `<text x="${x + width / 2}" y="${y + height / 2 + height * share * 0.36}" font-size="${height * share}" fill="${color}" font-family="Arial, sans-serif" font-weight="900" text-anchor="middle">${value}</text>`;

const flag = (code: string) => ({ x, y, width, height }: Box) => {
  const body = readFileSync(`public/bayraklar/${code}.svg`, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const h = height - 4;
  const w = (h * 4) / 3;
  return `<svg x="${x + (width - w) / 2}" y="${y + 2}" width="${w}" height="${h}" viewBox="0 0 640 480">${body}</svg>`;
};

const hero = (id: string, shadow = false) => ({ x, y, width, height }: Box) => {
  const { parts, ink } = heroOf(id);
  const size = height - 2;
  const paint = (color: string) => (shadow ? NAVY : color);
  return `<g transform="translate(${x + (width - size) / 2} ${y + 1}) scale(${size / 100})" stroke-linecap="round" stroke-linejoin="round">${parts
    .map(({ d, color }) => `<path d="${d}" fill="${paint(color)}" stroke="${NAVY}" stroke-width="1.4"/>`)
    .join("")}${ink
    .map(({ d, width: line, color = NAVY }) => `<path d="${d}" fill="${line === 0 ? paint(color) : "none"}" stroke="${line === 0 ? "none" : paint(color)}" stroke-width="${line}"/>`)
    .join("")}</g>`;
};

/** Bir ilin sınırı, kutunun ortasında */
const province = (plate: number, fill: string) => ({ x, y, width, height }: Box) => {
  const { d } = provinces[plate - 1];
  // Yolun ilk sayıları mutlak, sonrakiler görelidir.
  const numbers = d.split("z")[0].match(/-?[\d.]+/g)!.map(Number);
  let [px, py] = [0, 0];
  const points = Array.from({ length: numbers.length / 2 }, (_, i) => [(px += numbers[i * 2]), (py += numbers[i * 2 + 1])]);
  const [xs, ys] = [points.map((point) => point[0]), points.map((point) => point[1])];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((width - 5) / (right - left), (height - 4) / (bottom - top));
  return `<path transform="translate(${x + width / 2 - ((left + right) / 2) * scale} ${y + height / 2 - ((top + bottom) / 2) * scale}) scale(${scale})" d="${d}" fill="${fill}" stroke="${NAVY}" stroke-width="${0.8 / scale}" stroke-linejoin="round"/>`;
};

const clock = (time: number) => ({ x, y, width, height }: Box) => clockSvg(time, x + (width - height + 2) / 2, y + 1, height - 2);

/** Kartta üstte soru, altta iki tarafın cevabı durur. */
const arts: Record<string, Art> = {
  "carpim-yarisi": { question: text("7 × 8 = ?", 0.6, "#fff"), tiles: [text("56", 0.75, NAVY), text("54", 0.75, NAVY)] },
  "bayrak-yarisi": { question: text("Japonya?", 0.52, "#fff"), tiles: [flag("jp"), flag("ch")] },
  "harita-yarisi": { question: text("Konya?", 0.6, "#fff"), tiles: [province(42, "#f3b36b"), province(65, "#c6a6ea")] },
  "saat-yarisi": { question: text("3:30?", 0.62, "#fff"), tiles: [clock(210), clock(375)] },
  "golge-yarisi": { question: hero("susam", true), tiles: [hero("susam"), hero("pati")] },
};

function draw(image: string, width: number, height: number) {
  const { question, tiles } = arts[image];
  const half = width / 2;
  const tall = width < height;
  const shadow = image === "golge-yarisi";
  const cardWidth = shadow ? 42 : tall ? 58 : Math.min(width * 0.92, 100);
  const cardHeight = shadow ? (tall ? 26 : 38) : tall ? 18 : 28;
  const card: Box = { x: half - cardWidth / 2, y: shadow ? (tall ? 11 : 4) : tall ? 13 : 6, width: cardWidth, height: cardHeight };
  const tileWidth = tall ? 26 : 30;
  const tileHeight = tall ? 20 : 23;
  const tileY = tall ? 66 : height - tileHeight - 4;
  // Alttaki cevap bilyenin ayaklarını örter; bilye her zaman kartın yanında veya altında görünür.
  const buddyY = shadow ? (tall ? 54 : 56) : tall ? 52 : 57;
  const buddySize = shadow ? (tall ? 11 : 14) : tall ? 12.5 : 15.5;
  const sides = [half / 2, half * 1.5];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${half}" height="${height}" fill="#ffb3a7"/><rect x="${half}" width="${half}" height="${height}" fill="#a9ccff"/><path d="M${half} 0V${height}" stroke="#fff" stroke-width="1.6"/>${sides
    .map((x, i) => buddy(i, x, buddyY, buddySize))
    .join("")}${sides
    .map((x, i) => {
      const box = { x: x - tileWidth / 2, y: tileY, width: tileWidth, height: tileHeight };
      return `<rect x="${box.x}" y="${box.y}" width="${tileWidth}" height="${tileHeight}" rx="4" fill="#fff"/>${tiles[i](box)}`;
    })
    .join("")}<rect x="${card.x}" y="${card.y}" width="${card.width}" height="${card.height}" rx="6" fill="${shadow ? "#fff" : NAVY}"/>${question(card)}</svg>`;
}

for (const { image } of races) {
  writeFileSync(`public/kapaklar/${image}.svg`, draw(image, 64, 96));
  await sharp(Buffer.from(draw(image, 96, 96)), { density: 900 }).resize(1200, 1200).png({ palette: true }).toFile(`public/arama/${image}.png`);
  await sharp(Buffer.from(draw(image, 183, 96)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile(`public/paylasim/${image}.png`);
}
console.log(`${races.length} yarışın görselleri hazır.`);
