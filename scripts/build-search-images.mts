// Arama sonuçları ve bağlantı paylaşımı için yazısız görselleri üretir. Yeni oyun, kapak veya kategori eklenince çalıştırılır:
// node scripts/build-search-images.mts
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";

type Game = { slug: string; category: string; tags: string[] };

const read = (path: string) => readFileSync(path, "utf8");
// Dizin dosyası @/ ve uzantısız yollar kullandığı için Node ile açılamaz; sıra ve adlar metinden okunur.
const index = read("src/games/index.ts");
const order = [...index.matchAll(/from "\.\/([\w-]+)\/meta"/g)].map((match) => match[1]);
const variables = new Map([...index.matchAll(/import \{ (\w+) \} from "\.\/([\w-]+)\/meta"/g)].map((match) => [match[1], match[2]]));
const listed = index.match(/games: GameMeta\[\] = \[([^\]]+)\]/)![1].match(/\w+/g)!.map((name) => variables.get(name)!);
if (listed.length !== order.length) throw new Error("Oyun listesi okunamadı.");

const games: Game[] = await Promise.all(
  listed.map(async (slug) => {
    const meta = Object.values(await import(`../src/games/${slug}/meta.ts`))[0] as Game;
    return { slug, category: meta.category, tags: [...(meta.tags ?? [])] };
  }),
);
const categories = [...new Set(games.flatMap((game) => [game.category, ...game.tags]))];

const cover = (slug: string, size: number, radius = 0) =>
  sharp(`public/kapaklar/${slug}.svg`, { density: (72 * size) / 96 })
    .resize(size, size)
    .composite([{ input: Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}"/></svg>`), blend: "dest-in" }])
    .png()
    .toBuffer();

/** Kapakları gökyüzü ve çimen üstünde yan yana dizer. */
async function board(slugs: string[], columns: number, width: number, height: number, size: number, file: string) {
  const gap = 32;
  const rows = Math.ceil(slugs.length / columns);
  const left = (width - columns * size - (columns - 1) * gap) / 2;
  const top = (height - rows * size - (rows - 1) * gap) / 2;
  const sky = `<svg width="${width}" height="${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#bfe7ff"/><stop offset="1" stop-color="#eefaff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><ellipse cx="${width / 2}" cy="${height * 1.1}" rx="${width * 0.8}" ry="${height * 0.3}" fill="#8fdc6e"/></svg>`;
  const tiles = await Promise.all(
    slugs.map(async (slug, i) => ({
      input: await cover(slug, size, 48),
      left: Math.round(left + (i % columns) * (size + gap)),
      top: Math.round(top + Math.floor(i / columns) * (size + gap)),
    })),
  );
  await sharp(Buffer.from(sky)).composite(tiles).png({ palette: true }).toFile(file);
}

mkdirSync("public/arama", { recursive: true });
for (const { slug } of games) {
  await sharp(await cover(slug, 1200)).png({ palette: true }).toFile(`public/arama/${slug}.png`);
}
for (const category of categories) {
  const own = [...games.filter((game) => game.category === category), ...games.filter((game) => game.tags.includes(category))].map((game) => game.slug);
  // Dörtten az oyunu olan türde kare görsel ilk oyunun kapağıdır.
  if (own.length >= 4) await board(own.slice(0, 4), 2, 1200, 1200, 540, `public/arama/${category}.png`);
  else await sharp(await cover(own[0], 1200)).png({ palette: true }).toFile(`public/arama/${category}.png`);
  const row = own.slice(0, 3);
  await board(row, row.length, 1200, 630, 350, `public/paylasim/kategori-${category}.png`);
}
await board(games.slice(0, 4).map((game) => game.slug), 2, 1200, 1200, 540, "public/arama/site.png");

// Google arama sonucundaki yuvarlak simge.
await sharp("src/app/icon.svg", { density: 6000 }).resize(192, 192).png().toFile("src/app/icon1.png");
console.log(`${readdirSync("public/arama").length} arama görseli hazır.`);
