// Yazdırılabilir Türkiye haritalarını PDF ve önizleme görseli olarak üretir: node scripts/build-map-pdf.mts
// PDF için bilgisayarda Chrome kurulu olmalıdır. Başka yerdeyse CHROME değişkeniyle yolu verilir.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { REGIONS, REGION_COLORS, inRegion, provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../src/games/turkiye-haritasi/shapes.ts";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const map = (colored: boolean, numbered: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 ${MAP_WIDTH + 12} ${MAP_HEIGHT + 12}"><g stroke="#4a5377" stroke-width="1.3" stroke-linejoin="round">${provinces
    .map(({ d, region }) => `<path d="${d}" fill="${colored ? REGION_COLORS[region] : "#ffffff"}"/>`)
    .join("")}</g>${
    numbered
      ? `<g font-size="12" font-weight="700" text-anchor="middle" fill="#182230" font-family="Sofia, Arial, sans-serif">${provinces.map(({ plate, x, y }) => `<text x="${x}" y="${y + 4}">${plate}</text>`).join("")}</g>`
      : ""
  }</svg>`;

const chip = (i: number) => `<i style="background:${REGION_COLORS[i]}"></i>`;
const sheets = [
  { file: "bos-turkiye-haritasi", title: "Türkiye Dilsiz Haritası", svg: map(false, false), under: "" },
  {
    file: "turkiye-bolgeler-haritasi",
    title: "Türkiye’nin Bölgeleri",
    svg: map(true, false),
    under: `<div class="lines">${REGIONS.map((_, i) => `<p>${chip(i)} ................................................</p>`).join("")}</div>`,
  },
  {
    file: "plakali-turkiye-haritasi",
    title: "Türkiye İller ve Plakalar Haritası",
    svg: map(true, true),
    under: `<div class="list">${REGIONS.map((name, i) => `<p>${chip(i)} <b>${name}:</b> ${inRegion(i).map((p) => `${String(p.plate).padStart(2, "0")}&nbsp;${p.name}`).join(", ")}</p>`).join("")}</div>`,
  },
];

const font = ["latin", "latin-ext"]
  .map((part) => {
    const data = readFileSync(`node_modules/@fontsource/sofia-sans/files/sofia-sans-${part}-700-normal.woff2`).toString("base64");
    const range = part === "latin" ? "U+0000-00FF,U+0131,U+2019" : "U+0100-0130,U+0132-02FF";
    return `@font-face{font-family:Sofia;font-weight:700;src:url(data:font/woff2;base64,${data});unicode-range:${range}}`;
  })
  .join("");
const style = `${font}@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box;margin:0}body{height:189mm;font:700 9.5pt/1.35 Sofia;color:#182230;display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;align-items:end;margin-bottom:4mm}h1{font-size:18pt;line-height:1}svg{width:100%}i{display:inline-block;width:3.5mm;height:3.5mm;border-radius:1mm;vertical-align:-.5mm}
.list{columns:3;column-gap:6mm;font-size:8.5pt}.list p{break-inside:avoid;margin-bottom:1.5mm}.lines{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5mm;margin-top:3mm;font-size:11pt}footer{margin-top:auto;text-align:right;font-size:8pt;color:#5b6480}`;

mkdirSync("public/indir", { recursive: true });
const folder = mkdtempSync(join(tmpdir(), "harita-"));
for (const { file, title, svg, under } of sheets) {
  const page = join(folder, `${file}.html`);
  writeFileSync(
    page,
    `<!doctype html><html lang="tr"><meta charset="utf-8"><title>${title}</title><style>${style}</style><body><header><h1>${title}</h1><span>Adı soyadı: ..............................................</span></header>${svg}${under}<footer>kipiroyun.com/turkiye-haritasi</footer></body></html>`,
  );
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", `--user-data-dir=${join(folder, "chrome")}`, "--no-pdf-header-footer", `--print-to-pdf=${join(process.cwd(), "public/indir", `${file}.pdf`)}`, pathToFileURL(page).href], { stdio: "ignore", timeout: 60_000 });
  // Görsel aramada ve sayfadaki kartta görünen önizleme
  await sharp(Buffer.from(svg), { density: 130 }).resize(1200).flatten({ background: "#ffffff" }).png({ palette: true }).toFile(`public/indir/${file}.png`);
}
rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
console.log(`${sheets.length} harita PDF'i hazır.`);
