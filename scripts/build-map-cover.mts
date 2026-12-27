// Türkiye Haritası oyununun kapağını ve paylaşım görselini çizer: node scripts/build-map-cover.mts
import { writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { REGION_COLORS, provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../src/games/turkiye-haritasi/shapes.ts";



/** Her bölge bir kez yazılır; hem gölgede hem haritada kullanılır. */
const land = (x: number, y: number, width: number) => {
  const scale = width / MAP_WIDTH;
  const regions = REGION_COLORS.map((_, i) => `<path id="b${i}" d="${provinces.filter(({ region }) => region === i).map(({ d }) => d).join("")}"/>`).join("");
  const uses = (color?: string) => REGION_COLORS.map((own, i) => `<use href="#b${i}" fill="${color ?? own}"/>`).join("");
  return `<defs>${regions}</defs><g transform="translate(${x} ${y}) scale(${scale})" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"><g stroke="none" opacity=".3" transform="translate(0 ${2.2 / scale})">${uses("#23285c")}</g>${uses()}</g>`;
};
const pin = (x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><ellipse cx="0" cy="0" rx="5" ry="1.8" fill="#23285c" opacity=".35"/><path d="M0 0C-3 -7 -11 -12 -11 -20A11 11 0 0 1 11 -20C11 -12 3 -7 0 0Z" fill="#e8403c" stroke="#fff" stroke-width="1.6"/><path d="M-3.6 -23Q-3.4 -26.5 0 -26.5Q3.8 -26.5 3.8 -23Q3.8 -20.8 0 -19V-17.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="-13.6" r="1.7" fill="#fff"/></g>`;
const waves = (width: number, rows: number[]) =>
  rows.map((y, i) => `<path d="M${-6 - i * 5} ${y}${"q4 -3 8 0t8 0".repeat(Math.ceil(width / 16) + 2)}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".45"/>`).join("");

function draw(width: number, height: number, mapWidth: number, pinSize: number) {
  const mapHeight = (mapWidth * MAP_HEIGHT) / MAP_WIDTH;
  const [x, y] = [(width - mapWidth) / 2, (height - mapHeight) / 2 + height * 0.1];
  const target = provinces[41];
  const scale = mapWidth / MAP_WIDTH;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#5bbcf2"/>${waves(width, [10, 20, height - 18, height - 8])}${land(x, y, mapWidth)}${pin(x + target.x * scale, y + target.y * scale, pinSize)}</svg>`;
}

writeFileSync("public/kapaklar/turkiye-haritasi.svg", draw(96, 96, 91, 1.35));
await sharp(Buffer.from(draw(183, 96, 160, 1.6)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile("public/paylasim/turkiye-haritasi.png");
console.log("Türkiye Haritası görselleri hazır.");
