type Ctx = CanvasRenderingContext2D;

const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

const GLASS = "#1d3142";
const TIRE = "#141b24";

/** Üstten görünen, burnu sağa bakan araç. Uzunluğu eninin iki buçuk katını geçerse kamyon çizilir. */
export function drawTopCar(ctx: Ctx, w: number, h: number, color: string, star = false) {
  const truck = w / h > 2.5;
  const [x, y, bw, bh] = [w * 0.02, h * 0.08, w * 0.96, h * 0.84];
  for (const at of truck ? [0.1, 0.24, 0.8] : [0.16, 0.7]) {
    box(ctx, w * at, 0, h * 0.34, h, h * 0.06, TIRE);
  }
  if (truck) {
    box(ctx, x, y, bw * 0.72, bh, h * 0.07, color);
    ctx.strokeStyle = "rgb(0 0 0 / 0.18)";
    ctx.lineWidth = Math.max(1, h * 0.03);
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (bw * 0.72 * i) / 6, y + bh * 0.08);
      ctx.lineTo(x + (bw * 0.72 * i) / 6, y + bh * 0.92);
      ctx.stroke();
    }
    box(ctx, x + bw * 0.74, y, bw * 0.26, bh, [h * 0.08, h * 0.2, h * 0.2, h * 0.08], color);
    box(ctx, x + bw * 0.86, y + bh * 0.1, bw * 0.07, bh * 0.8, h * 0.05, GLASS);
  } else {
    box(ctx, x, y, bw, bh, [h * 0.2, h * 0.32, h * 0.32, h * 0.2], color);
    box(ctx, x + bw * 0.18, y + bh * 0.1, bw * 0.54, bh * 0.8, h * 0.18, GLASS);
    box(ctx, x + bw * 0.27, y + bh * 0.13, bw * 0.31, bh * 0.74, h * 0.12, color);
  }
  // Farlar ve üstten gelen ışık
  box(ctx, x + bw * 0.95, y + bh * 0.1, bw * 0.04, bh * 0.18, h * 0.03, "#fff3c4");
  box(ctx, x + bw * 0.95, y + bh * 0.72, bw * 0.04, bh * 0.18, h * 0.03, "#fff3c4");
  box(ctx, x + bw * 0.06, y + bh * 0.05, bw * 0.84, bh * 0.07, h * 0.03, "rgb(255 255 255 / 0.3)");
  if (star) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = h * (i % 2 === 0 ? 0.23 : 0.1);
      const angle = (i * Math.PI) / 5;
      ctx.lineTo(x + bw * 0.425 + Math.cos(angle) * radius, h / 2 + Math.sin(angle) * radius);
    }
    ctx.fill();
  }
}

/** Dişli lastik ve beş kollu jant. Janttaki tek renkli kapak, tekerleğin döndüğünü gösterir. */
export function drawWheel(ctx: Ctx, size: number) {
  const r = size / 2;
  ctx.save();
  ctx.translate(r, r);
  ctx.scale(r, r);
  const circle = (x: number, y: number, radius: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  // Dişler lastiğin kenarından biraz taşar.
  ctx.fillStyle = "#1b2433";
  for (let i = 0; i < 14; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 7);
    ctx.beginPath();
    ctx.roundRect(-0.13, -0.99, 0.26, 0.3, 0.05);
    ctx.fill();
    ctx.restore();
  }
  circle(0, 0, 0.91, "#2b3648");
  circle(0, 0, 0.76, "#3b485e");
  circle(0, 0, 0.68, "#222c3c");
  circle(0, 0, 0.6, "#eef3f9");
  circle(0, 0, 0.51, "#5b6a80");
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.strokeStyle = "#dfe7f1";
    ctx.lineWidth = 0.19;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5);
    ctx.stroke();
  }
  circle(0, 0, 0.23, "#ffffff");
  circle(0, 0, 0.15, "#e8433c");
  circle(0, -0.4, 0.07, "#ffc928");
  ctx.restore();
}
