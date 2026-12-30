import { createRandom } from "../../lib/random.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../turkiye-haritasi/shapes.ts";
import { provinces } from "../turkiye-haritasi/provinces.ts";

export type Spot = { x: number; z: number };
export type Solid = Spot & { r: number };

/** Haritadaki bir noktanın dünyadaki boyu; dünya 300 x 129 birimdir. Kuzey -z yönüdür. */
export const SCALE = 0.3;
export const toWorld = (x: number, y: number): Spot => ({ x: (x - MAP_WIDTH / 2) * SCALE, z: (y - MAP_HEIGHT / 2) * SCALE });
export const toMap = ({ x, z }: Spot) => ({ x: x / SCALE + MAP_WIDTH / 2, y: z / SCALE + MAP_HEIGHT / 2 });
/** Boylam ve enlemin haritadaki yeri */
const geo = (lon: number, lat: number) => [6 + (lon - 25.66) * 51.6, 6 + (42.1 - lat) * 66.4] as const;

/** İllerin sınırları: her halka [x, z] noktalarıdır. */
export const outlines: Spot[][][] = provinces.map(({ d }) =>
  d.split("z").filter((part) => part.includes("M")).map((part) => {
    const numbers = part.match(/-?\d*\.?\d+/g)!.map(Number);
    let [x, y] = [0, 0];
    return Array.from({ length: numbers.length / 2 }, (_, i) => {
      x += numbers[i * 2];
      y += numbers[i * 2 + 1];
      return toWorld(x, y);
    });
  }),
);

const ring = (points: readonly (readonly [number, number])[]) => points.map(([lon, lat]) => toWorld(...geo(lon, lat)));
/** Haritada olmayan iki büyük göl; arabayla geçilmez. */
export const lakes: Spot[][] = [
  ring([[42.35, 38.45], [42.45, 38.72], [42.75, 38.78], [42.95, 38.95], [43.35, 39], [43.55, 38.9], [43.2, 38.75], [43.32, 38.55], [43.1, 38.34], [42.75, 38.36]]),
  ring([[33.2, 38.6], [33.18, 38.85], [33.35, 39.05], [33.5, 38.9], [33.62, 38.65], [33.45, 38.5]]),
];

/** Boğaz ve Çanakkale köprüleri: iki yakayı bağlar. */
export const BRIDGE_HALF = 1.15;
export const bridges = [
  { plate: 34, from: toWorld(...geo(28.88, 41.13)), to: toWorld(...geo(29.22, 41.08)) },
  { plate: 17, from: toWorld(...geo(26.58, 40.35)), to: toWorld(...geo(26.78, 40.24)) },
];

const CELL = 2;
const COLUMNS = Math.ceil(MAP_WIDTH / CELL);
const ROWS = Math.ceil(MAP_HEIGHT / CELL);

export function segmentGap({ x, z }: Spot, a: Spot, b: Spot) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

/** Her karenin plakası; 0 deniz veya göldür. */
const cells = (() => {
  const grid = new Uint8Array(COLUMNS * ROWS);
  const fill = (points: Spot[], value: number) => {
    for (let row = 0; row < ROWS; row++) {
      const { z } = toWorld(0, (row + 0.5) * CELL);
      const cuts = points.flatMap((a, i) => {
        const b = points[(i + 1) % points.length];
        return a.z > z === b.z > z ? [] : [a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)];
      }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const [from, to] = [cuts[i], cuts[i + 1]].map((x) => toMap({ x, z }).x / CELL - 0.5);
        for (let column = Math.max(0, Math.ceil(from)); column <= Math.min(COLUMNS - 1, Math.floor(to)); column++) grid[row * COLUMNS + column] = value;
      }
    }
  };
  outlines.forEach((rings, i) => rings.forEach((points) => fill(points, i + 1)));
  lakes.forEach((points) => fill(points, 0));
  for (let i = 0; i < grid.length; i++) {
    const at = toWorld(((i % COLUMNS) + 0.5) * CELL, (Math.floor(i / COLUMNS) + 0.5) * CELL);
    for (const { plate, from, to } of bridges) if (!grid[i] && segmentGap(at, from, to) < BRIDGE_HALF) grid[i] = plate;
  }
  return grid;
})();

/** Noktanın plakası; denizde 0 */
export function plateAt(spot: Spot) {
  const { x, y } = toMap(spot);
  const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
  return column < 0 || row < 0 || column >= COLUMNS || row >= ROWS ? 0 : cells[row * COLUMNS + column];
}

const around = (spot: Spot, r: number) => Array.from({ length: 8 }, (_, i) => ({ x: spot.x + Math.cos((i * Math.PI) / 4) * r, z: spot.z + Math.sin((i * Math.PI) / 4) * r }));
const dry = (spot: Spot, r: number) => plateAt(spot) > 0 && around(spot, r).every((at) => plateAt(at) > 0);

/** İl merkezleri: paketin bırakıldığı yer */
export const cities: Spot[] = provinces.map(({ x, y }) => toWorld(x, y));

export type Road = { a: number; b: number; path: Spot[] };
const isOpen = (path: Spot[], gap: number) => path.slice(1).every((to, i) => {
  const from = path[i];
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.5);
  return Array.from({ length: steps + 1 }, (_, n) => ({ x: from.x + ((to.x - from.x) * n) / steps, z: from.z + ((to.z - from.z) * n) / steps })).every((at) => dry(at, gap));
});

/** Komşu iki merkezin arası; düz yol denize düşüyorsa ortasından bükülür. */
function link(plate: number, other: number, bends: readonly number[]): Road[] {
  const [from, to] = [cities[plate - 1], cities[other - 1]];
  for (const bend of bends) {
    const middle = { x: (from.x + to.x) / 2 + (to.z - from.z) * bend, z: (from.z + to.z) / 2 - (to.x - from.x) * bend };
    const path = bend ? [from, middle, to] : [from, to];
    if (isOpen(path, bend ? 0.45 : 0.7)) return [{ a: plate, b: other, path }];
  }
  return [];
}
const pairs = provinces.flatMap(({ plate, near }) => near.filter((other) => other > plate).map((other) => [plate, other] as const));
const straight = pairs.flatMap(([a, b]) => link(a, b, [0]));
const linked = new Set(straight.flatMap(({ a, b }) => [a, b]));
/** Yollar denizden ve gölden geçmez. */
export const roads: Road[] = [...straight, ...pairs.filter((pair) => pair.some((plate) => !linked.has(plate))).flatMap(([a, b]) => link(a, b, [0.12, -0.12, 0.25, -0.25, 0.4, -0.4, 0.6, -0.6]))];
type Lane = readonly [Spot, Spot];
const lanes: Lane[] = roads.flatMap(({ path }) => path.slice(1).map((to, i) => [path[i], to] as const));

/** Yolların geçtiği 8 birimlik kareler: yakınlık sorusu bütün yollara bakmaz. */
const LOT = 8;
const lots = new Map<string, Lane[]>();
for (const lane of lanes) {
  const [a, b] = lane;
  for (let i = Math.floor((Math.min(a.x, b.x) - 4) / LOT); i <= Math.floor((Math.max(a.x, b.x) + 4) / LOT); i++) {
    for (let j = Math.floor((Math.min(a.z, b.z) - 4) / LOT); j <= Math.floor((Math.max(a.z, b.z) + 4) / LOT); j++) lots.set(`${i},${j}`, [...(lots.get(`${i},${j}`) ?? []), lane]);
  }
}
/** gap en çok 4 olabilir. */
const nearRoad = (spot: Spot, gap: number) => lots.get(`${Math.floor(spot.x / LOT)},${Math.floor(spot.z / LOT)}`)?.some(([a, b]) => segmentGap(spot, a, b) < gap) ?? false;

export const MARK_SOLID = 1.25;
/** İlin simgesinin yeri: merkezin kuzeyinde, yoldan uzakta ve karada */
export const marks: Spot[] = cities.map((city) => {
  const turns = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, 3.1];
  const places = [2.7, 3.2].flatMap((far) => turns.map((turn) => ({ x: city.x + Math.sin(turn) * far, z: city.z - Math.cos(turn) * far })));
  return places.find((at) => dry(at, 1.2) && !nearRoad(at, 1.7)) ?? places.find((at) => dry(at, 0.9) && !nearRoad(at, 1.2)) ?? places.find((at) => dry(at, 0.8)) ?? places[0];
});

export type Decor = Spot & { name: "house" | "tree" | "pine" | "rock" | "peak" | "hay"; turn: number; size: number; pick: number };
/** Bölge sırasıyla kırda görülenler */
const WILD: Decor["name"][][] = [["tree", "tree", "pine"], ["tree", "tree", "hay"], ["tree", "pine", "peak"], ["hay", "rock", "tree"], ["pine", "pine", "tree", "peak"], ["peak", "rock", "pine"], ["rock", "hay", "rock"]];

/** Evler, ağaçlar ve dağlar; her oyunda aynı yerdedir. */
export const decor: Decor[] = (() => {
  const random = createRandom(81);
  const list: Decor[] = [];
  const clear = (at: Spot, gap: number) => list.every((other) => Math.hypot(other.x - at.x, other.z - at.z) > gap);
  provinces.forEach(({ tier }, i) => {
    const city = cities[i];
    let left = 6 - tier * 1.5;
    for (let n = 0; n < 40 && left > 0; n++) {
      const [angle, far] = [random() * Math.PI * 2, 3 + random() * 2.6];
      const at = { x: city.x + Math.cos(angle) * far, z: city.z + Math.sin(angle) * far };
      // Merkezin güneyinde ilin adı yazar; daha güneydeki yüksek ev de onu örter.
      const onName = Math.abs(at.x - city.x) < 3.6 && at.z > city.z;
      if (onName || !dry(at, 1) || nearRoad(at, 1.5) || Math.hypot(at.x - marks[i].x, at.z - marks[i].z) < 2.5 || !clear(at, 1.7)) continue;
      list.push({ ...at, name: "house", turn: Math.round(random() * 2 - 1) * 0.5, size: 0.42, pick: Math.floor(random() * 8) });
      left--;
    }
  });
  for (let n = 0; n < 6600; n++) {
    const at = toWorld(random() * MAP_WIDTH, random() * MAP_HEIGHT);
    const plate = plateAt(at);
    if (!plate || cities.some((city) => Math.hypot(city.x - at.x, city.z - at.z) < 5.4)) continue;
    // Büyük yer isteyen dağlar önce yerleşir.
    const wild = WILD[provinces[plate - 1].region].filter((name) => (name === "peak") === n < 1700);
    if (!wild.length) continue;
    const name = wild[Math.floor(random() * wild.length)];
    const size = name === "peak" ? 0.9 + random() * 1.2 : 0.75 + random() * 0.45;
    const room = name === "peak" ? size * 1.25 : 0.6;
    if (!dry(at, room + 0.3) || nearRoad(at, room + 1.1) || !clear(at, name === "peak" ? room + 1 : 1.5)) continue;
    list.push({ ...at, name, turn: random() * Math.PI * 2, size, pick: 0 });
  }
  return list;
})();

/** Arabanın içinden geçemediği şeyler */
export const solids: Solid[] = [
  ...marks.map((at) => ({ ...at, r: MARK_SOLID })),
  ...decor.flatMap(({ x, z, name, size }) => (name === "peak" ? [{ x, z, r: size * 1.15 }] : name === "house" ? [{ x, z, r: 0.85 }] : [])),
];
/** Çarpınca devrilenler */
export const loose = decor.filter(({ name }) => name === "tree" || name === "pine" || name === "hay");

/** Rota ızgarası: karesi 1,2 birim. Yolda ilerlemek ucuzdur, rota yolları izler. */
const STEP = 4;
const WIDE = Math.ceil(MAP_WIDTH / STEP);
const HIGH = Math.ceil(MAP_HEIGHT / STEP);
const centre = (i: number) => toWorld(((i % WIDE) + 0.5) * STEP, (Math.floor(i / WIDE) + 0.5) * STEP);
const cost = Uint8Array.from({ length: WIDE * HIGH }, (_, i) => {
  const at = centre(i);
  if (!plateAt(at) || solids.some(({ x, z, r }) => Math.hypot(x - at.x, z - at.z) < r + 0.35)) return 0;
  if (bridges.some(({ from, to }) => segmentGap(at, from, to) < 0.9) || nearRoad(at, 0.75)) return 2;
  return dry(at, 0.7) ? 4 : 9;
});
const indexOf = (spot: Spot) => {
  const { x, y } = toMap(spot);
  return Math.max(0, Math.min(HIGH - 1, Math.floor(y / STEP))) * WIDE + Math.max(0, Math.min(WIDE - 1, Math.floor(x / STEP)));
};
/** Kapalı karede duran nokta için en yakın açık kare */
function openNear(spot: Spot) {
  const at = indexOf(spot);
  if (cost[at]) return at;
  let [best, gap] = [at, Infinity];
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const i = at + dy * WIDE + dx;
      if (!cost[i]) continue;
      const { x, z } = centre(i);
      const far = Math.hypot(x - spot.x, z - spot.z);
      if (far < gap) [best, gap] = [i, far];
    }
  }
  return best;
}
const WAYS = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]] as const;

/** Bir hedefe her yerden giden yol */
export class Route {
  private readonly next: Int32Array;
  readonly target: Spot;

  constructor(target: Spot) {
    this.target = target;
    this.next = new Int32Array(WIDE * HIGH).fill(-1);
    const far = new Int32Array(WIDE * HIGH).fill(1e9);
    const start = openNear(target);
    far[start] = 0;
    this.next[start] = start;
    // Uzaklıklar küçük tam sayıdır; kovalar sıraya sokar.
    const buckets: number[][] = [[start]];
    for (let d = 0; d < buckets.length; d++) {
      for (const i of buckets[d] ?? []) {
        if (far[i] !== d) continue;
        const [column, row] = [i % WIDE, Math.floor(i / WIDE)];
        for (const [dx, dy, length] of WAYS) {
          const [c, r] = [column + dx, row + dy];
          if (c < 0 || r < 0 || c >= WIDE || r >= HIGH) continue;
          const to = r * WIDE + c;
          // Köşeden kesip denize girmez.
          if (!cost[to] || (dx && dy && (!cost[row * WIDE + c] || !cost[r * WIDE + column]))) continue;
          const total = d + length * cost[to];
          if (total >= far[to]) continue;
          far[to] = total;
          this.next[to] = i;
          (buckets[total] ??= []).push(to);
        }
      }
    }
  }

  /** Noktadan hedefe giden yolun ilk `count` adımı */
  path(from: Spot, count = Infinity): Spot[] {
    let at = openNear(from);
    if (this.next[at] < 0) return [];
    const list: Spot[] = [];
    while (list.length < count && this.next[at] !== at) {
      at = this.next[at];
      list.push(centre(at));
    }
    if (list.length < count) list.push(this.target);
    return list;
  }

  length(from: Spot) {
    let [sum, last] = [0, from];
    for (const at of this.path(from)) {
      sum += Math.hypot(at.x - last.x, at.z - last.z);
      last = at;
    }
    return last === from ? Infinity : sum;
  }
}
