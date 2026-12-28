// Kapak betiklerinin ortak kaydı: kare kapak (96x96) ve 1200x630 paylaşım görseli.
import { writeFileSync } from "node:fs";
// Next.js ile birlikte gelir.
import sharp from "sharp";

export async function saveCover(slug: string, draw: (width: number, height: number) => string) {
  writeFileSync(`public/kapaklar/${slug}.svg`, draw(96, 96));
  await sharp(Buffer.from(draw(183, 96)), { density: 900 }).resize(1200, 630, { fit: "cover" }).png({ palette: true }).toFile(`public/paylasim/${slug}.png`);
  console.log(`${slug} görselleri hazır.`);
}
