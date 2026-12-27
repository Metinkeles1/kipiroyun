import { circle, type Ctx } from "../draw";
import { drawLayers } from "../heroArt";
import { SCENES, layersOf, type Look } from "./parts";

export function drawLook(ctx: Ctx, look: Look) {
  drawLayers(ctx, layersOf(look));
}

/** Işık saçan zemin; w ve h, 100 birimlik kahraman karesine göredir ve karenin ortası (w/2, h/2) noktasıdır. */
export function drawBackdrop(ctx: Ctx, w: number, h: number, index: number) {
  const [sky, light, land] = SCENES[index];
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = light;
  const reach = w + h;
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + Math.cos(angle) * reach, h / 2 + Math.sin(angle) * reach);
    ctx.lineTo(w / 2 + Math.cos(angle + Math.PI / 12) * reach, h / 2 + Math.sin(angle + Math.PI / 12) * reach);
    ctx.fill();
  }
  const ground = h / 2 + 38;
  ctx.fillStyle = land;
  ctx.beginPath();
  ctx.ellipse(w / 2, ground + 60, w * 0.85, 64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#23285c";
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 45.5, 24, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Örnek kartı: beyaz çerçeve, içinde kahraman veya kapalıysa soru işareti. */
export function drawCard(ctx: Ctx, look: Look | null, scene: number) {
  ctx.fillStyle = "rgb(35 40 92 / 0.3)";
  ctx.beginPath();
  ctx.roundRect(0, 3, 112, 112, 14);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(0, 0, 112, 112, 14);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(6, 6, 100, 100, 10);
  ctx.clip();
  ctx.translate(6, 6);
  if (look) {
    drawBackdrop(ctx, 100, 100, scene);
    drawLook(ctx, look);
  } else {
    ctx.fillStyle = "#2f7de1";
    ctx.fillRect(0, 0, 100, 100);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D("M35 34Q36 18 51 18Q66 19 66 34Q66 44 55 48Q50 51 50 62"));
    circle(ctx, 50, 78, 6, "#ffffff");
  }
  ctx.restore();
}

/** Yapılan kahramanı oyuncunun cihazına kaydeder; hiçbir yere gönderilmez. */
export function saveLook(look: Look, scene: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(12, 12);
  drawBackdrop(ctx, 100, 100, scene);
  drawLook(ctx, look);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "kahramanim.png";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });
}
