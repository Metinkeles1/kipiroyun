import { path, star, type Ctx } from "../draw";
import { toColor } from "./gloss";
import type { Jar } from "./session";
import { toppings } from "./shelf";
import { CORNER, WALL } from "./slime";

/** Slime taneciklerden bu kadar taşar; cam onun dışından geçer. */
const GLASS = 1.2;
const css = (color: readonly number[], alpha = 1) => `rgb(${color.map(Math.round).join(" ")} / ${alpha})`;

export type View = { width: number; height: number; unit: number };
export const rimOf = ({ height }: View) => height * 0.47;
const shelfOf = ({ height }: View) => height * 0.4;
const slot = ({ width, unit }: View) => {
  const gap = unit * 4;
  const count = Math.max(1, Math.floor((width - unit * 2) / gap));
  return { gap, count, left: (width - count * gap) / 2 };
};
/** Yeni kavanozun raftaki yeri */
export function jarPlace(view: View, jars: number) {
  const { gap, count, left } = slot(view);
  return { x: left + (Math.min(jars, count) - 0.5) * gap, y: shelfOf(view) - view.unit * 2 };
}

/** Kabın kenarı; open ise üstü açık çizgidir. inset camın kalınlığı içindir. */
function pot(ctx: Ctx, view: View, inset: number, open: boolean) {
  const { width, height, unit } = view;
  const side = (WALL - GLASS + inset) * unit;
  const floor = height - side;
  const round = (CORNER + GLASS - inset) * unit;
  const rim = rimOf(view);
  ctx.beginPath();
  ctx.moveTo(side, rim);
  ctx.lineTo(side, floor - round);
  ctx.arcTo(side, floor, side + round, floor, round);
  ctx.lineTo(width - side - round, floor);
  ctx.arcTo(width - side, floor, width - side, floor - round, round);
  ctx.lineTo(width - side, rim);
  if (!open) ctx.closePath();
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function gradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  return fill;
}

/** Birim kareye çizilen kavanoz: (0, 0) sol alt köşe, 3 birim geniş, 4 birim yüksek. Slime yoksa boştur. */
export function drawJar(ctx: Ctx, jar: Jar | null) {
  box(ctx, 0.05, -3.4, 2.9, 3.4, [0.5, 0.5, 0.7, 0.7], "rgb(255 255 255 / 0.55)");
  if (jar) {
    const color = toColor(jar.pigment);
    const light = color.map((value) => value + (255 - value) * (jar.foam ? 0.5 : 0.28));
    ctx.fillStyle = gradient(ctx, 0, -2.6, 0, 0, [[0, css(light)], [0.5, css(color)], [1, css(color.map((value) => value * 0.82))]]);
    ctx.beginPath();
    ctx.moveTo(0.25, -2.2);
    ctx.bezierCurveTo(0.8, -2.9, 1.3, -2.1, 1.7, -2.4);
    ctx.bezierCurveTo(2.2, -2.8, 2.5, -2.4, 2.75, -2.3);
    ctx.lineTo(2.75, -0.7);
    ctx.quadraticCurveTo(2.75, -0.2, 2.2, -0.2);
    ctx.lineTo(0.8, -0.2);
    ctx.quadraticCurveTo(0.25, -0.2, 0.25, -0.7);
    ctx.fill();
    if (jar.topping !== null) {
      const { d, colors } = toppings[jar.topping];
      [[0.8, -1.7], [1.9, -1.8], [1.3, -1.1], [2.3, -1], [0.75, -0.7], [1.8, -0.5]].forEach(([x, y], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(0.022, 0.022);
        ctx.rotate(i);
        ctx.translate(-12, -12);
        path(ctx, d, colors[i % colors.length]);
        ctx.restore();
      });
    }
  }
  box(ctx, 0.35, -2.9, 0.3, 2.2, 0.15, "rgb(255 255 255 / 0.65)");
  box(ctx, 0.2, -4, 2.6, 0.8, 0.25, jar ? "#ff8ac0" : "#c9b2f2");
  box(ctx, 0.2, -3.5, 2.6, 0.3, [0, 0, 0.25, 0.25], jar ? "#dd5a9a" : "#a98bdd");
}

/** Atölye: duvar, ışık zinciri, yapılan slime'ların rafı, ahşap masa ve kabın arka camı */
export function drawRoom(ctx: Ctx, view: View, jars: readonly Jar[]) {
  const { width, height, unit: u } = view;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, height, [[0, "#a88bf0"], [0.45, "#cdb4ff"], [0.8, "#ffd3ea"]]);
  ctx.fillRect(0, 0, width, height);

  // Pencereden süzülen ışık ve duvar kâğıdı
  ctx.fillStyle = "rgb(255 255 255 / 0.1)";
  for (let row = 0, y = u * 1.5; y < height * 0.8; y += u * 2.4, row++) {
    for (let x = row % 2 ? u * 2.6 : u * 1.1; x < width; x += u * 3) star(ctx, x, y, u * 0.42, "rgb(255 255 255 / 0.16)");
  }
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.6);
  glow.addColorStop(0, "rgb(255 250 225 / 0.6)");
  glow.addColorStop(1, "rgb(255 250 225 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Raf
  const { gap, count, left } = slot(view);
  const shelf = shelfOf(view);
  const shown = jars.slice(-count);
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.translate(left + i * gap + u * 0.5, shelf);
    ctx.scale(u, u);
    ctx.globalAlpha = shown[i] ? 1 : 0.5;
    drawJar(ctx, shown[i] ?? null);
    ctx.restore();
  }
  box(ctx, u, shelf, width - u * 2, u * 0.75, u * 0.3, "#c98a57");
  box(ctx, u, shelf, width - u * 2, u * 0.28, u * 0.2, "#eab583");
  box(ctx, u * 1.6, shelf + u * 0.75, width - u * 3.2, u * 0.5, 0, gradient(ctx, 0, shelf + u * 0.75, 0, shelf + u * 1.25, [[0, "rgb(80 40 140 / 0.28)"], [1, "rgb(80 40 140 / 0)"]]));

  // Masa
  const table = height - u * 5;
  ctx.fillStyle = gradient(ctx, 0, table, 0, height, [[0, "#f3c08e"], [0.35, "#e5a56c"], [1, "#c97f4b"]]);
  ctx.fillRect(0, table, width, height - table);
  ctx.fillStyle = "rgb(255 236 210 / 0.8)";
  ctx.fillRect(0, table, width, u * 0.22);
  ctx.strokeStyle = "rgb(150 80 40 / 0.22)";
  ctx.lineWidth = u * 0.12;
  for (const [y, from, to] of [[1.5, 0, 0.7], [2.7, 0.3, 1], [3.9, 0, 0.55]]) {
    ctx.beginPath();
    ctx.moveTo(width * from, table + y * u);
    ctx.bezierCurveTo(width * (from + 0.2), table + (y - 0.3) * u, width * (to - 0.2), table + (y + 0.3) * u, width * to, table + y * u);
    ctx.stroke();
  }

  // Kabın arkası
  const rim = rimOf(view);
  const side = (WALL - GLASS) * u;
  pot(ctx, view, 0, false);
  ctx.fillStyle = gradient(ctx, 0, rim, 0, height, [[0, "rgb(235 248 255 / 0.3)"], [0.6, "rgb(240 250 255 / 0.55)"], [1, "rgb(215 235 255 / 0.85)"]]);
  ctx.fill();
  ctx.fillStyle = "rgb(255 255 255 / 0.32)";
  ctx.beginPath();
  ctx.ellipse(width / 2, rim, width / 2 - side, u * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgb(255 255 255 / 0.85)";
  ctx.lineWidth = u * 0.22;
  ctx.beginPath();
  ctx.ellipse(width / 2, rim, width / 2 - side, u * 0.95, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
}

/** Kabın ön camı: kalın dip, kenar parlamaları ve ağız halkası */
export function drawGlass(ctx: Ctx, view: View) {
  const { width, height, unit: u } = view;
  const rim = rimOf(view);
  const side = (WALL - GLASS) * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  pot(ctx, view, 0.05, true);
  ctx.strokeStyle = "rgb(120 150 230 / 0.45)";
  ctx.lineWidth = u * 0.62;
  ctx.stroke();
  ctx.strokeStyle = gradient(ctx, 0, rim, width, height, [[0, "#ffffff"], [0.5, "rgb(255 255 255 / 0.75)"], [1, "#ffffff"]]);
  ctx.lineWidth = u * 0.34;
  ctx.stroke();

  const streak = (points: [number, number, number, number, number, number], thick: number, alpha: number) => {
    const [x0, y0, x1, y1, x2, y2] = points;
    ctx.strokeStyle = `rgb(255 255 255 / ${alpha})`;
    ctx.lineWidth = u * thick;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.stroke();
  };
  const inner = side + u * 1.3;
  const low = height - side - u * 1.5;
  streak([inner, rim + u * 2, inner - u * 0.1, rim + (low - rim) * 0.4, inner + u * 0.1, rim + (low - rim) * 0.55], 0.6, 0.5);
  streak([inner + u * 0.25, rim + (low - rim) * 0.64, inner + u * 0.3, rim + (low - rim) * 0.7, inner + u * 0.6, rim + (low - rim) * 0.75], 0.5, 0.42);
  streak([width - inner, rim + u * 3, width - inner, rim + u * 5, width - inner, rim + (low - rim) * 0.6], 0.34, 0.34);
  streak([width - inner - u * 3, low + u * 0.7, width - inner - u * 0.9, low + u * 0.1, width - inner - u * 0.3, low - u * 2], 0.4, 0.42);

  ctx.strokeStyle = "rgb(120 150 230 / 0.4)";
  ctx.lineWidth = u * 0.66;
  ctx.beginPath();
  ctx.ellipse(width / 2, rim, width / 2 - side, u * 0.95, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = "rgb(255 255 255 / 0.95)";
  ctx.lineWidth = u * 0.36;
  ctx.stroke();
}
