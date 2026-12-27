import { INK, path, type Ctx } from "../draw";
import { PAPER, paints, type Picture } from "./pictures";

/** Resmi 0,0 noktasından başlayan, kenarı size olan kareye çizer. */
export function drawPicture(ctx: Ctx, { regions, ink }: Picture, fills: readonly number[], size: number) {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, size * 0.04);
  ctx.clip();
  ctx.scale(size / 100, size / 100);
  regions.forEach((d, i) => {
    path(ctx, d, paints[fills[i]]?.color ?? PAPER);
    path(ctx, d, INK, 1.1);
  });
  for (const { d, width, color = INK } of ink) path(ctx, d, color, width);
  ctx.restore();
}

/** Boyanan resmi oyuncunun cihazına kaydeder; hiçbir yere gönderilmez. */
export function savePicture(picture: Picture, fills: readonly number[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  drawPicture(ctx, picture, fills, 1200);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${picture.name.toLocaleLowerCase("tr")}-boyama.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });
}
