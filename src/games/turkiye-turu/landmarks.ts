import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from "three";
import { dyed } from "../stage3d/models";
import { createPine, createTree, joined } from "../stage3d/props/plants";

type Shape = BufferGeometry;
const PI = Math.PI;
const box = (color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0) => dyed(new BoxGeometry(w, h, d).rotateY(turn).translate(x, y + h / 2, z), color);
/** Alt ve üst yarıçapıyla silindir; tabanı y'dedir. */
const tube = (color: string, low: number, high: number, h: number, x = 0, y = 0, z = 0, sides = 18) => dyed(new CylinderGeometry(high, low, h, sides).translate(x, y + h / 2, z), color);
const cone = (color: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 18) => dyed(new ConeGeometry(r, h, sides).translate(x, y + h / 2, z), color);
/** Ortası y'de olan, basılabilen küre */
const ball = (color: string, r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => dyed(new SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z), color);
const dome = (color: string, r: number, x = 0, y = 0, z = 0) => dyed(new SphereGeometry(r, 20, 9, 0, PI * 2, 0, PI / 2).translate(x, y, z), color);
const hoop = (color: string, r: number, thick: number, x = 0, y = 0, z = 0, arc = PI * 2) => dyed(new TorusGeometry(r, thick, 8, 20, arc).translate(x, y, z), color);
const ringed = (count: number, make: (angle: number, i: number) => Shape | Shape[]) => Array.from({ length: count }, (_, i) => make((i / count) * PI * 2, i)).flat();

const STONE = "#e6cf9f";
const SAND = "#dcae72";
const SNOW = "#ffffff";
const LEAF = "#4fae4a";
const GOLD = "#ffc21f";

const minaret = (x: number, z: number, h = 2.9) => [tube("#fbf3e2", 0.11, 0.09, h, x, 0, z, 10), tube("#e6d8bb", 0.17, 0.17, 0.08, x, h * 0.68, z, 10), cone("#5b7f9c", 0.12, 0.5, x, h, z, 10)];
const mosque = (roof: string, wall = "#fbf0d8", towers = 4) => [
  box(wall, 1.6, 0.9, 1.4), box("#e8d7b2", 1.68, 0.1, 1.48, 0, 0.86), tube(wall, 0.62, 0.62, 0.25, 0, 0.94), dome(roof, 0.66, 0, 1.18), tube(GOLD, 0.03, 0.02, 0.3, 0, 1.82, 0, 6),
  ...[-0.55, 0.55].flatMap((x) => [-0.45, 0.45].map((z) => dome(roof, 0.24, x, 0.95, z))),
  box("#7c5230", 0.34, 0.5, 0.06, 0, 0, 0.7), ...[-0.5, 0.5].map((x) => box("#8fd0ee", 0.22, 0.32, 0.05, x, 0.3, 0.7)),
  ...[[-1, 0.8], [1, 0.8], [-1, -0.8], [1, -0.8]].slice(0, towers).flatMap(([x, z]) => minaret(x, z)),
];
const mount = (low: string, high: string, extra: Shape[] = []) => [
  cone(low, 1.35, 2.5, 0, 0, 0, 9), cone(high, 0.62, 1.16, 0, 1.36, 0, 9), cone(low, 0.75, 1.3, 0.85, 0, 0.35, 7), cone(high, 0.33, 0.58, 0.85, 0.75, 0.35, 7), ...extra,
];
const cabin = [tube("#3a3f5c", 0.03, 0.03, 2.1, -1.1, 0, 0.8, 6), tube("#3a3f5c", 0.03, 0.03, 0.9, 0.95, 1.5, 0.3, 6), dyed(new CylinderGeometry(0.02, 0.02, 2.15, 5).rotateZ(-PI / 2 + 0.16).translate(-0.08, 2.24, 0.55), "#3a3f5c"), box("#f0413a", 0.5, 0.42, 0.36, -0.35, 1.7, 0.6), box("#cfefff", 0.4, 0.18, 0.38, -0.35, 1.87, 0.6)];
const castle = (wall = STONE, base: Shape[] = []) => [
  ...base, box(wall, 1.5, 0.95, 1.2, 0, 0.15), ...[-0.8, 0.8].flatMap((x) => [-0.65, 0.65].flatMap((z) => [tube(wall, 0.32, 0.29, 1.6, x, 0.1, z, 10), ...ringed(5, (a) => box(wall, 0.12, 0.18, 0.12, x + Math.cos(a) * 0.23, 1.7, z + Math.sin(a) * 0.23))])),
  box("#6b4a2f", 0.42, 0.6, 0.06, 0, 0.15, 0.6), tube("#5a3a26", 0.025, 0.025, 0.8, 0, 1.1, 0, 5), box("#e8322c", 0.5, 0.3, 0.03, 0.25, 1.58),
];
/** Türk evi: üst katı çıkmalı, kiremit çatılı */
const oldHouse = (x = 0, z = 0, wall = "#fffaf0", wood = "#7c5230", roof = "#c9573a") => [
  box(wall, 1.05, 0.7, 0.85, x, 0, z), box(wall, 1.3, 0.75, 1.05, x, 0.7, z), box(wood, 1.36, 0.07, 1.1, x, 0.68, z), box(wood, 1.36, 0.07, 1.1, x, 1.42, z),
  dyed(new ConeGeometry(1.08, 0.55, 4).rotateY(PI / 4).scale(1, 1, 0.85).translate(x, 1.75, z), roof), box(wood, 0.26, 0.45, 0.05, x, 0, z + 0.43), ...[-0.4, 0, 0.4].map((dx) => box("#6fb7dc", 0.2, 0.36, 0.05, x + dx, 0.9, z + 0.52)),
];
const plate = (color = "#ffffff") => [tube(color, 0.9, 1.2, 0.14), tube("#8fc7f5", 1.04, 1.06, 0.03, 0, 0.13)];
/** Kocaman meyve: elma, kayısı, incir, fındık */
const fruit = (color: string, { stem = "#6b4a2f", leaf = LEAF, tall = 0.92, shade = "" } = {}) => [
  ball(color, 1.05, 0, 0.98, 0, 1, tall, 1), ...(shade ? [ball(shade, 0.9, 0, 0.7, 0, 1.13, 0.76, 1.13)] : []), tube(stem, 0.07, 0.05, 0.5, 0, 1.8, 0, 7),
  ball(leaf, 0.42, 0.4, 2.1, 0, 1, 0.22, 0.5),
];
const nuts = (color: string, tip: string) => [[-0.55, 0.3, 0.55], [0.6, 0.2, 0.6], [0, -0.45, 0.72]].flatMap(([x, z, r]) => [ball(color, r, x, r * 0.95, z, 1, 1.12, 1), ball(tip, r * 0.72, x, r * 0.62, z, 1.12, 0.8, 1.12)]).concat(ball(LEAF, 0.5, 0.1, 1.5, -0.2, 1.1, 0.25, 0.7));
const flower = (petal: string, heart: string) => [
  tube("#3a9a45", 0.09, 0.07, 1.5, 0, 0, 0, 8), ball(LEAF, 0.45, 0.45, 0.7, 0, 1, 0.22, 0.5), ball(LEAF, 0.45, -0.45, 0.5, 0, 1, 0.22, 0.5),
  ...ringed(6, (a) => ball(petal, 0.44, Math.cos(a) * 0.45, 1.95, Math.sin(a) * 0.45, 0.85, 1.15, 0.85)), ...ringed(5, (a) => ball(heart, 0.3, Math.cos(a + 0.5) * 0.2, 2.2, Math.sin(a + 0.5) * 0.2)),
];
const tulip = (color: string, x: number, z: number, h: number) => [tube("#3a9a45", 0.06, 0.05, h, x, 0, z, 7), ...ringed(4, (a) => ball(color, 0.24, x + Math.cos(a) * 0.12, h + 0.25, z + Math.sin(a) * 0.12, 0.8, 1.6, 0.8)), ball(LEAF, 0.3, x + 0.18, h * 0.4, z, 0.35, 1, 0.8)];
const pond = (extra: Shape[] = [], shore = "#f4e3b5") => [tube(shore, 1.45, 1.35, 0.12, 0, 0, 0, 24), tube("#36c5e0", 1.16, 1.16, 0.04, 0, 0.1, 0, 24), tube("#a6eef5", 0.7, 0.7, 0.02, -0.15, 0.13, 0.1, 20), ...extra];
const at = (shape: Shape, x: number, z: number, size = 1) => shape.scale(size, size, size).translate(x, 0, z);
const woods = [at(createPine(), -1, -0.7, 0.75), at(createTree(), 0.95, -0.75, 0.8), at(createPine(), 0.1, -1.1, 0.9)];
/** Ağzı kemerli mağara; önünde renkli kristaller, içinde ışık */
const cave = (glow: string) => [
  ball("#a39a8c", 1.3, 0, 0.35, -0.1, 1, 1.15, 0.9), ball("#8d8478", 0.7, 0.85, 0.3, 0.2), ball("#6fc04f", 0.7, -0.2, 1.62, -0.25, 1.2, 0.3, 0.9),
  dyed(new SphereGeometry(0.62, 16, 12).scale(1, 1.45, 0.35).translate(-0.1, 0.4, 0.95), "#2b2440"), dyed(new SphereGeometry(0.34, 14, 10).scale(1, 1.5, 0.35).translate(-0.1, 0.3, 1.1), glow), box("#e8d3a4", 0.7, 0.06, 0.7, -0.1, 0, 1.3),
  ...[[-1.05, 0.9, 0.7], [-0.85, 1.15, 0.45], [0.75, 1.1, 0.55]].map(([x, z, h]) => cone(glow, 0.17, h, x, 0, z, 5)),
];
/** İçi oyulmuş kayalık: sıra sıra kapılar */
const cliff = (stone: string, rows: number) => [
  box(stone, 2.3, 0.75 * rows + 0.2, 0.9, 0, 0, -0.3), box(stone, 0.8, 0.75 * rows - 0.3, 0.7, -1.1, 0, -0.1), box(stone, 0.7, 0.75 * rows - 0.6, 0.7, 1.15, 0, -0.1), box("#8fbf4c", 2.35, 0.14, 0.95, 0, 0.75 * rows + 0.2, -0.3),
  ...Array.from({ length: rows }, (_, row) => [box("#f0d9ac", 2.32, 0.07, 1.1, 0, row * 0.75, -0.2), ...[-0.72, -0.24, 0.24, 0.72].map((x) => box("#4a3328", 0.24, 0.42, 0.06, x, 0.14 + row * 0.75, 0.15))]).flat(),
];
const waterfall = [
  box("#9a8f80", 2.1, 2, 0.9, 0, 0, -0.6), box("#6fc04f", 2.2, 0.2, 1, 0, 1.95, -0.6), box("#7d7468", 0.7, 1.3, 0.6, -0.95, 0, 0), box("#8a8073", 0.6, 0.9, 0.6, 0.95, 0, 0.05),
  box("#8fe3f7", 0.8, 2.05, 0.12, 0, 0.1, -0.12), box("#ffffff", 0.14, 1.9, 0.14, -0.2, 0.12, -0.1), box("#ffffff", 0.1, 1.7, 0.14, 0.2, 0.3, -0.1), tube("#36c5e0", 0.95, 0.95, 0.1, 0, 0, 0.45, 20), ...ringed(6, (a) => ball("#ffffff", 0.17, Math.cos(a) * 0.36, 0.14, 0.1 + Math.sin(a) * 0.2)),
];
const canyon = [box(SAND, 0.95, 2.1, 1.7, -0.85), box("#c98d55", 1, 0.3, 1.75, -0.85, 0.8), box("#e8c48a", 1, 0.25, 1.75, -0.85, 1.6), box(SAND, 0.95, 1.8, 1.7, 0.9), box("#c98d55", 1, 0.3, 1.75, 0.9, 0.6), box("#e8c48a", 1, 0.25, 1.75, 0.9, 1.35), box("#36c5e0", 0.8, 0.06, 1.8)];
const stoneBridge = (stone: string) => [
  box("#36c5e0", 2.6, 0.06, 1.3), box(stone, 2.7, 0.26, 0.62, 0, 1), box("#fff3d8", 2.7, 0.14, 0.08, 0, 1.24, 0.29), box("#fff3d8", 2.7, 0.14, 0.08, 0, 1.24, -0.29),
  ...[-1.25, -0.42, 0.42, 1.25].map((x) => box(stone, 0.26, 1.05, 0.62, x)), ...[-0.83, 0, 0.83].map((x) => dyed(new TorusGeometry(0.36, 0.13, 6, 12, PI).scale(1, 1, 2.3).translate(x, 0.62, 0), stone)),
];
const sweet = (base: string, top: string) => [tube("#c0c8d6", 1.2, 1.25, 0.12, 0, 0, 0, 26), tube(base, 1.05, 1.05, 0.38, 0, 0.1, 0, 26), tube(top, 0.55, 0.45, 0.14, 0, 0.47, 0, 16)];
const boat = (hull: string, extra: Shape[]) => [tube("#36c5e0", 1.4, 1.4, 0.06, 0, 0, 0, 24), dyed(new CylinderGeometry(0.62, 0.36, 0.55, 14).scale(1.75, 1, 0.75).translate(0, 0.36, 0), hull), dyed(new CylinderGeometry(0.64, 0.64, 0.08, 14).scale(1.75, 1, 0.75).translate(0, 0.66, 0), "#f4e3b5"), ...extra];
const columns = [box("#d9c39a", 2.3, 0.2, 1.3), ...[-0.9, -0.3, 0.3, 0.9].map((x, i) => tube("#efe0bd", 0.15, 0.13, i === 3 ? 0.9 : 1.6, x, 0.2, 0.1, 12)), box("#e6d3a8", 1.6, 0.24, 0.42, -0.3, 1.8, 0.1), dyed(new CylinderGeometry(0.85, 0.85, 0.36, 3).rotateX(PI / 2).scale(1, 0.55, 1).translate(-0.3, 2.25, 0.1), "#f3e6c6"), tube("#efe0bd", 0.15, 0.15, 0.7, 0.75, 0.2, 0.55, 10)];
const jar = (body: string, band: string) => [dyed(new SphereGeometry(0.78, 20, 14).scale(1, 1.15, 1).translate(0, 1, 0), body), tube(body, 0.5, 0.42, 0.25), tube(body, 0.3, 0.26, 0.5, 0, 1.75), tube(band, 0.28, 0.42, 0.14, 0, 2.2), hoop(band, 0.78, 0.07).rotateX(PI / 2).translate(0, 1, 0), ...ringed(8, (a) => ball(band, 0.12, Math.cos(a) * 0.68, 1.42, Math.sin(a) * 0.68)), ...ringed(8, (a) => ball("#f0413a", 0.1, Math.cos(a + 0.4) * 0.7, 0.62, Math.sin(a + 0.4) * 0.7))];

/** Plaka sırasıyla 81 ilin simgesi: `provinces.ts` içindeki bilgiyle aynı şeyi anlatır. */
const PLANS: (() => Shape[])[] = [
  () => stoneBridge("#d9b98c"),
  // Nemrut'un taş başları
  () => [cone("#cdb48a", 1.5, 1, 0, 0, -0.2, 12), ...[[-0.7, 0.45, 1], [0.05, 0.6, 1.25], [0.8, 0.45, 0.95]].flatMap(([x, z, s]) => [box("#e2cfa6", 0.55 * s, 0.75 * s, 0.5 * s, x, 0.1, z), box("#cbb183", 0.13 * s, 0.26 * s, 0.14 * s, x, 0.32 * s, z + 0.27 * s), ...[-0.13, 0.13].map((e) => box("#6b5a3c", 0.12 * s, 0.07 * s, 0.05, x + e * s, 0.1 + 0.52 * s, z + 0.25 * s)), cone("#e2cfa6", 0.34 * s, 0.5 * s, x, 0.1 + 0.75 * s, z, 8)])],
  () => [...pond([], "#ffffff"), ...ringed(5, (a) => ball("#ffffff", 0.22, Math.cos(a) * 0.5, 0.5 + (a % 1.3) * 0.6, Math.sin(a) * 0.5)), ball("#ffffff", 0.34, 0.1, 1.5), ball("#ffffff", 0.24, -0.25, 1.95)],
  () => [box("#c98d55", 2.3, 0.35, 1.8), ...mosque("#d9a066", "#e8b878", 1).map((part) => part.translate(0, 0.35, 0))],
  () => fruit("#e8322c"),
  // Anıtkabir
  () => [box("#e9d9b2", 2.6, 0.18, 2), box("#f3e6c6", 2.35, 0.18, 1.75, 0, 0.18), box("#d8bd84", 1.7, 1.35, 1.1, 0, 0.36), ...[-0.95, -0.57, -0.19, 0.19, 0.57, 0.95].flatMap((x) => [-0.7, 0.7].map((z) => box("#f7ecd0", 0.17, 1.35, 0.17, x, 0.36, z))), ...[-0.35, 0, 0.35].flatMap((z) => [-0.95, 0.95].map((x) => box("#f7ecd0", 0.17, 1.35, 0.17, x, 0.36, z))), box("#e9d9b2", 2.2, 0.28, 1.72, 0, 1.71), box("#f3e6c6", 1.6, 0.3, 1.1, 0, 1.99), tube("#d5dbe6", 0.03, 0.03, 1.9, 1.15, 0.2, 0.95, 6), box("#e8322c", 0.62, 0.4, 0.03, 1.47, 1.68, 0.95), ...[0.97, 0.93].flatMap((z) => [dyed(new TorusGeometry(0.085, 0.026, 6, 14, PI * 1.45).rotateZ(PI * 0.275).translate(1.41, 1.88, z), "#ffffff"), ball("#ffffff", 0.036, 1.55, 1.88, z, 1, 1, 0.5)])],
  // Plaj
  () => [tube("#f7dfa0", 1.4, 1.3, 0.14, 0, 0, 0, 22), tube("#36c5e0", 0.75, 0.75, 0.04, 0.7, 0.12, 0.7), tube("#ffffff", 0.05, 0.05, 1.9, -0.25, 0.1, -0.2, 7), ...ringed(8, (a, i) => dyed(new ConeGeometry(1.05, 0.55, 3, 1, false, a, PI / 4).translate(-0.25, 2.05, -0.2), i % 2 ? "#ffffff" : "#ff5a4a")), box("#2f86dc", 0.42, 0.12, 1, -0.75, 0.14, 0.45), ball("#ffd33d", 0.24, 0.35, 0.36, 0.2), ball("#f0413a", 0.2, 0.37, 0.4, 0.25)],
  () => waterfall,
  () => fruit("#7a4a9c", { tall: 1.05, shade: "#5f3585" }),
  // Kuş Cenneti: leylek
  () => [...pond(), ...[-0.12, 0.14].map((x) => tube("#f0603a", 0.035, 0.035, 1, x, 0.1, 0, 6)), ball("#ffffff", 0.5, 0, 1.3, 0, 1.25, 0.8, 0.8), ball("#23285c", 0.36, -0.5, 1.3, 0, 1.2, 0.6, 0.9), tube("#ffffff", 0.12, 0.09, 0.85, 0.5, 1.4, 0, 8), ball("#ffffff", 0.2, 0.52, 2.3), dyed(new ConeGeometry(0.07, 0.75, 7).rotateZ(-PI / 2).translate(1.05, 2.26, 0), "#f0603a"), ball("#23285c", 0.045, 0.6, 2.36, 0.17)],
  () => [...oldHouse(-0.3, -0.1, "#f3dfb8"), tube("#5a3a26", 0.03, 0.03, 2.3, 0.9, 0, 0.3, 6), box("#e8322c", 0.6, 0.42, 0.03, 1.2, 1.8, 0.3)],
  () => pond([ball("#6fc04f", 0.42, -0.4, 0.14, 0.2, 1, 0.3, 1), ball("#6fc04f", 0.34, 0.5, 0.14, -0.3, 1, 0.3, 1), at(createPine(), -0.4, 0.2, 0.55), at(createTree(), 0.5, -0.3, 0.5)]),
  () => [...mount("#8d8478", "#a39a8c"), tube("#36c5e0", 0.55, 0.55, 0.05, -0.75, 0.05, 1, 16)],
  () => pond(woods),
  () => pond([ball("#ffffff", 0.3, -0.9, 0.15, 0.5, 1, 0.5, 1), at(createTree(), 0.9, -0.8, 0.6)], "#ffffff"),
  () => mount("#4b8f5e", SNOW, cabin),
  // Truva atı
  () => [box("#8a5a34", 1.8, 0.14, 0.9, 0, 0.14), ...[-0.65, 0.65].flatMap((x) => [-0.45, 0.45].map((z) => dyed(new CylinderGeometry(0.24, 0.24, 0.12, 14).rotateX(PI / 2).translate(x, 0.24, z), "#5a3a26"))), ...[-0.5, 0.5].flatMap((x) => [-0.22, 0.22].map((z) => box("#a56b3c", 0.2, 0.75, 0.2, x, 0.28, z))), box("#b9774e", 1.5, 0.72, 0.68, 0, 1), box("#a56b3c", 1.54, 0.08, 0.72, 0, 1.3), dyed(new BoxGeometry(0.42, 1.15, 0.44).rotateZ(-0.45).translate(0.85, 2.05, 0), "#b9774e"), dyed(new BoxGeometry(0.78, 0.36, 0.38).rotateZ(-0.35).translate(1.3, 2.45, 0), "#c98a56"), dyed(new BoxGeometry(0.16, 1.25, 0.16).rotateZ(-0.45).translate(0.6, 2.2, 0), "#5a3a26"), ...[-0.13, 0.13].map((z) => cone("#5a3a26", 0.08, 0.28, 1.05, 2.65, z, 5)), box("#5a3a26", 0.14, 0.75, 0.14, -0.85, 0.95), ball("#23285c", 0.06, 1.2, 2.56, 0.2)],
  () => cave("#bfefff"),
  // Leblebi
  () => [...plate("#c9573a"), ...ringed(9, (a) => ball("#ecbf62", 0.3, Math.cos(a) * 0.72, 0.34, Math.sin(a) * 0.72)), ...ringed(6, (a) => ball("#f5d080", 0.3, Math.cos(a + 0.3) * 0.42, 0.68, Math.sin(a + 0.3) * 0.42)), ...ringed(3, (a) => ball("#ecbf62", 0.3, Math.cos(a) * 0.2, 1.02, Math.sin(a) * 0.2))],
  // Pamukkale basamakları
  () => [[1.4, 0.32, 0], [1.12, 0.32, -0.16], [0.84, 0.32, -0.3], [0.55, 0.32, -0.42]].flatMap(([r, h, z], i) => [tube("#ffffff", r, r * 0.97, h, i % 2 ? 0.1 : -0.06, i * 0.32, z, 20), tube("#5fd8ee", r * 0.86, r * 0.86, 0.03, i % 2 ? 0.1 : -0.06, i * 0.32 + h, z, 20)]),
  // Karpuz
  () => [ball("#2f8a3f", 0.98, -0.25, 0.92, -0.25, 1.15, 0.95, 1), ...[-0.62, -0.25, 0.12].map((x) => hoop("#123f22", 0.94, 0.05, 0, 0, 0).rotateY(PI / 2).translate(x, 0.92, -0.25)), dyed(new CylinderGeometry(0.85, 0.85, 0.3, 20, 1, false, -PI / 2, PI).rotateX(PI / 2).translate(0.35, 0.9, 1), "#2f8a3f"), dyed(new CylinderGeometry(0.72, 0.72, 0.33, 20, 1, false, -PI / 2, PI).rotateX(PI / 2).translate(0.35, 0.88, 1), "#ff4d4d"), ...[-0.1, 0.2, 0.5, 0.8].map((x, i) => ball("#23285c", 0.05, x, 0.55 - (i % 2) * 0.22, 1.18))],
  () => mosque("#7b8794", "#f0dcb4"),
  () => castle("#cfa878", [tube("#a3896a", 1.4, 1.1, 0.3, 0, -0.05, 0, 9)]),
  () => waterfall,
  () => mount("#7f8ea6", SNOW, cabin),
  // Porsuk Çayı'nda gondol
  () => [box("#36c5e0", 2.6, 0.08, 1.7), box("#9aa7bd", 2.6, 0.22, 0.2, 0, 0, -0.95), dyed(new TorusGeometry(1, 0.17, 7, 20, PI).scale(1, 0.62, 1.6).translate(0, 0.1, -0.45), "#e8d3a4"), dyed(new CylinderGeometry(0.5, 0.3, 0.32, 14).scale(1.9, 1, 0.55).translate(0, 0.26, 0.5), "#23285c"), box("#f0413a", 0.7, 0.14, 0.34, 0, 0.36, 0.5), ...[-0.9, 0.9].map((x) => cone("#23285c", 0.12, 0.6, x, 0.25, 0.5, 6)), at(createTree(), 0.95, -1, 0.7)],
  // Baklava
  () => [...plate(), ...[-0.62, 0, 0.62].flatMap((x) => [-0.42, 0.32].flatMap((z) => [box("#e8a33d", 0.52, 0.36, 0.56, x, 0.14, z, 0.12), box("#c97b22", 0.54, 0.06, 0.58, x, 0.28, z, 0.12), cone("#7dbb3c", 0.15, 0.16, x, 0.5, z, 6)])), box("#e8a33d", 0.52, 0.36, 0.56, 0, 0.55, 0, 0.5), cone("#7dbb3c", 0.18, 0.2, 0, 0.9, 0, 6)],
  () => nuts("#b9703a", "#8bbf4f"),
  () => cave("#ffd98a"),
  () => mount("#6d7f94", SNOW, [cone("#8595ab", 0.7, 1.5, -0.9, 0, 0.4, 7), cone(SNOW, 0.32, 0.68, -0.9, 0.82, 0.4, 7)]),
  () => [...sweet("#f08a24", "#ffffff"), ...ringed(9, (a) => box("#ffb347", 0.07, 0.05, 0.75, Math.cos(a) * 0.6, 0.48, Math.sin(a) * 0.6, a)), ...ringed(5, (a) => ball("#7dbb3c", 0.09, Math.cos(a) * 0.25, 0.66, Math.sin(a) * 0.25))],
  () => flower("#ff7fb6", "#e8437f"),
  () => [tube("#36c5e0", 1.45, 1.45, 0.06, 0, 0, 0, 24), tube("#c9b48c", 1.15, 1.05, 0.2, 0, 0, 0, 10), ...castle("#e8cf9b").map((part) => part.scale(0.82, 0.9, 0.82).translate(0, 0.12, 0))],
  // Galata Kulesi
  () => [tube("#d3b78c", 0.85, 0.85, 0.2, 0, 0, 0, 20), tube("#ecd6ab", 0.66, 0.6, 1.9, 0, 0.2, 0, 20), hoop("#c9a878", 0.64, 0.05).rotateX(PI / 2).translate(0, 0.9, 0), ...ringed(8, (a) => box("#5a6a86", 0.14, 0.3, 0.06, Math.sin(a) * 0.62, 1.2, Math.cos(a) * 0.62, a)), tube("#d3b78c", 0.74, 0.74, 0.1, 0, 2.05, 0, 20), tube("#ecd6ab", 0.55, 0.55, 0.4, 0, 2.12, 0, 20), ...ringed(10, (a) => box("#5a6a86", 0.16, 0.24, 0.05, Math.sin(a) * 0.53, 2.2, Math.cos(a) * 0.53, a)), cone("#4f6f9c", 0.68, 1, 0, 2.5, 0, 20), tube(GOLD, 0.03, 0.02, 0.32, 0, 3.45, 0, 6), ...oldHouse(1.05, 0.55, "#ffb3a0").map((part) => part.scale(0.6, 0.6, 0.6).translate(0.4, 0, 0.3))],
  // Saat Kulesi
  () => [tube("#efe0bd", 1, 0.95, 0.16, 0, 0, 0, 8), ...ringed(4, (a) => [tube("#e6cf9f", 0.2, 0.2, 0.75, Math.cos(a + PI / 4) * 0.72, 0.16, Math.sin(a + PI / 4) * 0.72, 10), dome("#5fa7a0", 0.24, Math.cos(a + PI / 4) * 0.72, 0.9, Math.sin(a + PI / 4) * 0.72)]), box("#f3e6c6", 0.72, 1.7, 0.72, 0, 0.16), box("#d3b78c", 0.86, 0.1, 0.86, 0, 1.1), box("#d3b78c", 0.86, 0.1, 0.86, 0, 1.84), dyed(new CylinderGeometry(0.26, 0.26, 0.06, 18).rotateX(PI / 2).translate(0, 1.5, 0.38), "#ffffff"), box("#23285c", 0.04, 0.17, 0.03, 0, 1.5, 0.42), box("#23285c", 0.13, 0.04, 0.03, 0.05, 1.48, 0.42), tube("#f3e6c6", 0.32, 0.32, 0.45, 0, 1.94, 0, 8), dome("#5fa7a0", 0.38, 0, 2.38), tube(GOLD, 0.03, 0.02, 0.3, 0, 2.72, 0, 6)],
  // Ani Harabeleri
  () => columns,
  () => canyon,
  () => mount("#7a8a78", SNOW, [ball("#ffffff", 0.3, 0.1, 2.75, 0, 1.4, 0.7, 1), ball("#ffffff", 0.22, 0.5, 2.95, 0, 1.4, 0.7, 1)]),
  () => cave("#ffd98a"),
  () => mosque("#7b93a8", "#e0b784", 1),
  () => mount("#4b8f5e", SNOW, cabin),
  // Mevlana Müzesi: yeşil kubbe
  () => [...mosque("#9aa7b5", "#fbf0d8", 1), tube("#19b5a5", 0.5, 0.5, 0.75, 0.25, 1.15, -0.2, 16), cone("#0e9a8c", 0.58, 0.95, 0.25, 1.9, -0.2, 16), tube(GOLD, 0.03, 0.02, 0.3, 0.25, 2.8, -0.2, 6)],
  () => jar("#ffffff", "#2f6fc4"),
  () => fruit("#ffa53a", { shade: "#ff8a2a" }),
  // Mesir macunu
  () => [["#f0413a", -0.65, 0.25], ["#ffc21f", 0.6, 0.35], ["#8b4dff", 0, -0.35]].flatMap(([color, x, z], i) => [ball(color as string, 0.5, x as number, 0.5 + (i === 2 ? 0.7 : 0), z as number), ...[-1, 1].map((side) => dyed(new ConeGeometry(0.34, 0.45, 8).rotateZ((side * PI) / 2).translate((x as number) + side * 0.62, 0.5 + (i === 2 ? 0.7 : 0), z as number), "#ffffff"))]),
  // Dondurma
  () => [dyed(new ConeGeometry(0.62, 1.6, 16).rotateX(PI).translate(0, 0.95, 0), "#e0a052"), tube("#c97b36", 0.66, 0.66, 0.12, 0, 1.65), ball("#fff6dc", 0.62, 0, 2, 0), ball("#ff9fc2", 0.46, -0.28, 2.5, 0), ball("#9be0b0", 0.42, 0.32, 2.5, 0.1), ball("#e8322c", 0.14, 0, 2.98), tube("#d9d2c2", 0.75, 0.7, 0.16)],
  () => [...oldHouse(-0.5, -0.3, "#e8c48a", "#c79a5a", "#d9b070"), ...oldHouse(0.75, 0.4, "#f0d29c", "#c79a5a", "#d9b070").map((part) => part.scale(0.8, 0.75, 0.8))],
  () => boat("#ffffff", [tube("#8a5a34", 0.05, 0.04, 2.2, 0, 0.65, 0, 7), dyed(new ConeGeometry(0.95, 1.9, 3).scale(0.8, 1, 0.06).translate(0.45, 1.85, 0), "#ff5a4a"), dyed(new ConeGeometry(0.7, 1.5, 3).scale(0.7, 1, 0.06).translate(-0.5, 1.65, 0), "#ffffff")]),
  () => [...tulip("#e8322c", -0.6, 0.2, 1.3), ...tulip("#ffc21f", 0, -0.3, 1.75), ...tulip("#ff5f9e", 0.6, 0.25, 1.2)],
  // Peribacaları
  () => [[-0.7, 0.1, 1.5], [0.15, -0.4, 2], [0.75, 0.35, 1.25], [-0.05, 0.65, 0.95]].flatMap(([x, z, h]) => [tube("#eed3a4", 0.44, 0.24, h, x, 0, z, 10), tube("#e0b987", 0.45, 0.4, h * 0.3, x, 0, z, 10), cone("#8a6248", 0.42, 0.6, x, h, z, 10), box("#6b4a2f", 0.15, 0.22, 0.06, x, h * 0.42, z + 0.34)]),
  () => cliff("#d9b07a", 2),
  () => nuts("#b9703a", "#8bbf4f"),
  // İnce belli çay bardağı
  () => [tube("#ffffff", 0.7, 1.15, 0.16, 0, 0, 0, 24), tube("#e8322c", 1.02, 1.04, 0.03, 0, 0.15, 0, 24), tube("#c8371a", 0.52, 0.4, 0.75, 0, 0.18, 0, 20), tube("#d94a1f", 0.4, 0.58, 0.8, 0, 0.93, 0, 20), tube("#e9f6fb", 0.58, 0.66, 0.36, 0, 1.73, 0, 20), hoop(GOLD, 0.66, 0.04).rotateX(PI / 2).translate(0, 2.08, 0), box("#ffffff", 0.24, 0.24, 0.24, 0.82, 0.18, 0.35, 0.4), ...[-0.15, 0.2].map((x, i) => ball("#ffffff", 0.13, x, 2.45 + i * 0.25, 0, 0.7, 1.4, 0.7))],
  () => pond(woods),
  // Bandırma Vapuru
  () => boat("#23285c", [box("#ffffff", 1.1, 0.4, 0.6, -0.05, 0.7), box("#ffffff", 0.6, 0.3, 0.5, 0.1, 1.1), tube("#f0413a", 0.16, 0.16, 0.75, -0.25, 1.1, 0, 12), tube("#23285c", 0.17, 0.17, 0.16, -0.25, 1.75, 0, 12), tube("#5a3a26", 0.03, 0.03, 1.4, 0.85, 0.7, 0, 5), box("#e8322c", 0.42, 0.28, 0.03, 0.62, 1.8), ball("#ffffff", 0.2, -0.45, 2.2), ball("#ffffff", 0.28, -0.75, 2.5)]),
  () => nuts("#e6cf9f", "#8bbf4f"),
  // İnceburun Feneri
  () => [ball("#8d8478", 1.1, 0, 0, 0, 1, 0.4, 1), ...[0, 1, 2, 3].map((i) => tube(i % 2 ? "#ffffff" : "#e8322c", 0.46 - i * 0.05, 0.41 - i * 0.05, 0.5, 0, 0.35 + i * 0.5, 0, 16)), tube("#3a3f5c", 0.42, 0.42, 0.08, 0, 2.35, 0, 16), tube("#fff3a0", 0.22, 0.22, 0.32, 0, 2.43, 0, 12), cone("#e8322c", 0.34, 0.35, 0, 2.75, 0, 16)],
  // Kangal köpeği
  () => [ball("#e6c48c", 0.62, 0, 0.75, -0.25, 0.85, 1.05, 1.1), ball("#e6c48c", 0.5, 0, 1.6, 0.15), ball("#3a2f2a", 0.36, 0, 1.48, 0.46, 0.85, 0.75, 0.8), ball("#23181a", 0.1, 0, 1.6, 0.78), ...[-0.38, 0.38].flatMap((x) => [ball("#3a2f2a", 0.2, x, 1.92, 0.05, 0.7, 1.1, 0.5), ball("#23285c", 0.07, x * 0.5, 1.74, 0.58), tube("#e6c48c", 0.16, 0.14, 0.8, x * 0.8, 0, 0.3, 10), ball("#fff6e6", 0.18, x * 0.8, 0.1, 0.4, 1, 0.6, 1.3)]), hoop("#f0413a", 0.42, 0.07).rotateX(PI / 2).translate(0, 1.2, 0.05), hoop("#d3a868", 0.3, 0.11, 0, 1.2, -0.95)],
  () => [...plate(), ...[-0.55, 0, 0.55].map((x) => dyed(new SphereGeometry(0.24, 14, 10).scale(1, 0.8, 2.6).translate(x, 0.35, 0), "#8a4b2a")), ball("#e8322c", 0.24, -0.85, 0.36, 0.55), ball("#7dbb3c", 0.18, 0.9, 0.3, 0.45, 2, 0.8, 0.8)],
  () => cave("#ff9fc2"),
  // Sümela Manastırı: kayanın yamacında
  () => [box("#7d8a6a", 2.3, 2.9, 0.9, 0, 0, -0.6), box("#94a07e", 1.2, 3.3, 0.7, -0.6, 0, -0.75), box("#5a4f45", 1.8, 1.1, 0.2, 0.1, 1.05, -0.12), ...[-0.55, 0, 0.55].map((x, i) => box("#f7e6c4", 0.5, 0.75 + (i % 2) * 0.2, 0.42, x + 0.1, 1.05, 0.08)), ...[-0.55, 0, 0.55].map((x, i) => box("#c9573a", 0.56, 0.09, 0.5, x + 0.1, 1.8 + (i % 2) * 0.2, 0.08)), ...[-0.55, 0, 0.55].map((x) => box("#5a6a86", 0.14, 0.22, 0.04, x + 0.1, 1.3, 0.3)), at(createPine(), -0.95, 0.4, 0.5), at(createPine(), 0.95, 0.35, 0.55)],
  () => [...waterfall],
  // Göbeklitepe'nin T taşları
  () => [tube("#d9b98c", 1.4, 1.3, 0.2, 0, 0, 0, 20), ...ringed(6, (a) => [box("#cdb48a", 0.3, 1, 0.2, Math.cos(a) * 1, 0.2, Math.sin(a) * 1, -a), box("#cdb48a", 0.62, 0.26, 0.24, Math.cos(a) * 1, 1.2, Math.sin(a) * 1, -a + PI / 2)]), ...[-0.3, 0.3].flatMap((x) => [box("#e6cf9f", 0.24, 1.7, 0.42, x, 0.2), box("#e6cf9f", 0.28, 0.34, 0.95, x, 1.9)])],
  // Halı
  () => [dyed(new CylinderGeometry(0.3, 0.3, 1.5, 16).rotateX(PI / 2).translate(-1, 0.32, 0), "#c0392b"), box("#c0392b", 2, 0.08, 1.5, 0.15, 0.04), box("#ffd98a", 1.5, 0.1, 1.15, 0.2, 0.04), box("#23285c", 1.3, 0.12, 0.95, 0.2, 0.04), ...[-0.25, 0.2, 0.65].map((x) => box("#f0413a", 0.32, 0.15, 0.32, x, 0.04, 0, PI / 4)), ...[-0.5, -0.25, 0, 0.25, 0.5].map((z) => box("#fff6e6", 0.2, 0.05, 0.08, 1.2, 0.04, z))],
  // Van kedisi: bir gözü mavi, bir gözü kehribar
  () => [ball("#ffffff", 0.72, 0, 0.75, -0.15, 0.9, 1.1, 1), ball("#ffffff", 0.6, 0, 1.75, 0.1, 1.08, 0.95, 0.95), ...[-0.36, 0.36].flatMap((x) => [cone("#ffffff", 0.24, 0.48, x, 2.1, 0.08, 4), cone("#ffb3c7", 0.13, 0.3, x, 2.14, 0.2, 4), tube("#ffffff", 0.18, 0.16, 0.7, x * 0.8, 0, 0.42, 10)]), ball("#2f9bf0", 0.15, -0.24, 1.85, 0.6, 1, 1.15, 0.5), ball("#ffae1f", 0.15, 0.24, 1.85, 0.6, 1, 1.15, 0.5), ...[-0.24, 0.24].map((x) => ball("#23285c", 0.07, x, 1.85, 0.68, 0.7, 1.4, 0.5)), ball("#ff7f9e", 0.08, 0, 1.68, 0.69), dyed(new TorusGeometry(0.5, 0.16, 8, 16, PI * 1.1).rotateY(0.7).translate(0.7, 0.55, -0.4), "#fff0dc")],
  () => woods.map((part) => part.clone()).concat(at(createPine(), -0.4, 0.3, 1.05), at(createPine(), 0.7, 0.4, 0.85)),
  // Kömür vagonu
  () => [box("#8a5a34", 2.5, 0.08, 0.2, 0, 0, -0.35), box("#8a5a34", 2.5, 0.08, 0.2, 0, 0, 0.35), ...[-0.55, 0.55].flatMap((x) => [-0.42, 0.42].map((z) => dyed(new CylinderGeometry(0.26, 0.26, 0.1, 14).rotateX(PI / 2).translate(x, 0.34, z), "#3a3f52"))), dyed(new CylinderGeometry(1.15, 0.8, 0.85, 4).rotateY(PI / 4).scale(1, 1, 0.68).translate(0, 0.92, 0), "#f08a24"), ...ringed(7, (a) => dyed(new SphereGeometry(0.34, 5, 4).translate(Math.cos(a) * 0.5, 1.42, Math.sin(a) * 0.25), "#2f3240")), dyed(new SphereGeometry(0.42, 5, 4).translate(0, 1.65, 0), "#3a3f52")],
  () => canyon,
  () => castle("#b9a58a", [tube("#8f9b78", 1.5, 1.1, 0.3, 0, -0.05, 0, 9)]),
  () => cliff("#d99a62", 3),
  () => stoneBridge("#c9b48c"),
  // Hasankeyf
  () => [box("#36c5e0", 2.6, 0.06, 1.2, 0, 0, 0.6), box(SAND, 2.2, 1, 0.8, 0, 0, -0.6), ...[-0.7, 0, 0.7].map((x) => box("#5a3a26", 0.24, 0.32, 0.1, x, 0.4, -0.2)), tube("#e6c48c", 0.24, 0.19, 1.7, 0.6, 1, -0.6, 12), dome("#e6c48c", 0.2, 0.6, 2.7, -0.6), box("#c98d55", 0.7, 0.6, 0.5, -0.5, 1, -0.6), ...[-0.8, 0.8].map((x) => box("#c9a878", 0.4, 0.75, 0.4, x, 0, 0.6))],
  () => mount("#a08a6a", "#e9dfca", []),
  () => boat("#f0413a", [box("#ffffff", 0.6, 0.45, 0.5, -0.35, 0.7), box("#6fb7dc", 0.4, 0.2, 0.52, -0.35, 0.85), tube("#5a3a26", 0.04, 0.03, 1.4, 0.35, 0.7, 0, 6), hoop("#ffc21f", 0.2, 0.07, 0.95, 0.5, 0.45), ...oldHouse(0, -1.1, "#ffffff").map((part) => part.scale(0.6, 0.6, 0.6).translate(0.2, 0.05, -0.35))]),
  // Damal bebeği
  () => [cone("#e8322c", 0.95, 1.7, 0, 0, 0, 20), tube("#ffc21f", 0.92, 0.86, 0.14, 0, 0.1, 0, 20), tube("#2f86dc", 0.7, 0.64, 0.14, 0, 0.5, 0, 20), box("#ffffff", 0.55, 0.75, 0.1, 0, 0.35, 0.62), ball("#ffd9b8", 0.44, 0, 1.75), ball("#ffffff", 0.48, 0, 1.86, -0.1, 1.05, 1, 1), tube("#e8322c", 0.36, 0.32, 0.25, 0, 2.2, -0.05, 16), ...[-0.15, 0.15].map((x) => ball("#23285c", 0.06, x, 1.78, 0.42)), ...[-0.27, 0.27].map((x) => ball("#ff9f9f", 0.08, x, 1.64, 0.37)), ...[-0.6, 0.6].map((x) => ball("#2f86dc", 0.2, x, 1.15, 0.1, 1, 1.7, 1))],
  () => cave("#bfefff"),
  () => pond([...ringed(3, (a) => ball("#ffffff", 0.24, Math.cos(a) * 0.4, 0.7 + a * 0.2, Math.sin(a) * 0.4)), at(createTree(), -0.95, -0.8, 0.7), at(createPine(), 1, -0.7, 0.6)]),
  () => [...oldHouse(-0.45, -0.3), ...oldHouse(0.8, 0.45).map((part) => part.scale(0.75, 0.75, 0.75).translate(0.15, 0, 0.1))],
  () => castle("#d3b78c", [tube("#b39a6e", 1.45, 1.15, 0.3, 0, -0.05, 0, 9)]),
  // Yer fıstığı
  () => [[-0.45, 0.3, 0.5], [0.5, -0.1, -0.4]].flatMap(([x, z, turn]) => [ball("#e0b06a", 0.5, 0, 0.5, 0), ball("#d9a45c", 0.42, 0.68, 0.46, 0), ball("#e0b06a", 0.3, 0.36, 0.48, 0, 1.3, 1, 1)].map((part) => part.translate(-0.3, 0, 0).rotateY(turn).translate(x, 0, z))).concat([ball("#e0b06a", 0.5, -0.2, 1.2, 0), ball("#d9a45c", 0.42, 0.45, 1.25, 0), ball(LEAF, 0.4, -0.8, 1.2, 0, 1, 0.25, 0.7)]),
  () => waterfall,
];

/** İlin simgesini kurar; oyun yalnızca yaklaşılan illerinkini ister. */
export const createLandmark = (plateNumber: number) => joined(PLANS[plateNumber - 1]().map((part) => part.clone()));
