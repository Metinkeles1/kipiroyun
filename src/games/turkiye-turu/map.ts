import { createRandom } from "../../lib/random.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../turkiye-haritasi/shapes.ts";
import { provinces } from "../turkiye-haritasi/provinces.ts";

export type Spot = { x: number; z: number };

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
const bent = pairs.filter((pair) => pair.some((plate) => !linked.has(plate))).flatMap(([a, b]) => link(a, b, [0.12, -0.12, 0.25, -0.25, 0.4, -0.4, 0.6, -0.6]));
/** Çanakkale Köprüsü’nden Gelibolu’nun dar boğazına uyarak Tekirdağ’a giden yol */
const strait: Road = { a: 17, b: 59, path: [cities[16], bridges[1].to, bridges[1].from, { x: -134, z: -29.5 }, { x: -130.4, z: -31.5 }, { x: -128.5, z: -33 }, cities[58]] };
/** Başka bir ilin meydanından geçen yol gereksizdir: oraya zaten uğranır. */
const passes = ({ a, b, path }: Road) => cities.some((city, i) => i + 1 !== a && i + 1 !== b && path.slice(1).some((to, n) => segmentGap(city, path[n], to) < 1.9));
export const roads: Road[] = [...[...straight, ...bent].filter((road) => !passes(road)), strait];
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

/** İlin simgesinin yeri: merkezin kuzeyinde, yoldan uzakta ve karada */
export const marks: Spot[] = cities.map((city) => {
  const turns = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, 3.1];
  const places = [2.7, 3.2].flatMap((far) => turns.map((turn) => ({ x: city.x + Math.sin(turn) * far, z: city.z - Math.cos(turn) * far })));
  return places.find((at) => dry(at, 1.2) && !nearRoad(at, 1.7)) ?? places.find((at) => dry(at, 0.9) && !nearRoad(at, 1.2)) ?? places.find((at) => dry(at, 0.8)) ?? places[0];
});

export type Decor = Spot & { name: "house" | "tree" | "pine" | "rock" | "peak" | "hay" | "flower"; turn: number; size: number; pick: number };
/** Bölge sırasıyla kırda görülenler */
const WILD: Decor["name"][][] = [["tree", "flower", "pine"], ["tree", "flower", "hay"], ["tree", "flower", "pine", "peak"], ["hay", "flower", "tree"], ["pine", "pine", "tree", "flower", "peak"], ["peak", "rock", "pine", "flower"], ["rock", "hay", "flower"]];

/** Evler, ağaçlar ve dağlar; her oyunda aynı yerdedir. */
export const decor: Decor[] = (() => {
  const random = createRandom(81);
  const list: Decor[] = [];
  const clear = (at: Spot, gap: number) => list.every((other) => Math.hypot(other.x - at.x, other.z - at.z) > gap);
  provinces.forEach(({ tier }, i) => {
    const city = cities[i];
    let left = 9 - tier * 2;
    for (let n = 0; n < 60 && left > 0; n++) {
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

/** Ekili tarlalar: yoldan ve şehirden uzak dikdörtgenler */
export const fields = (() => {
  const random = createRandom(27);
  const list: (Spot & { turn: number; wide: number; deep: number; kind: number })[] = [];
  for (let n = 0; n < 5000 && list.length < 230; n++) {
    const at = toWorld(random() * MAP_WIDTH, random() * MAP_HEIGHT);
    const [wide, deep] = [2.6 + random() * 1.8, 2 + random() * 1.2];
    const room = Math.hypot(wide, deep) / 2;
    if (!dry(at, room + 0.4) || nearRoad(at, room + 1.1) || cities.some((city) => Math.hypot(city.x - at.x, city.z - at.z) < 6.5)) continue;
    if (list.some((other) => Math.hypot(other.x - at.x, other.z - at.z) < 4.6) || decor.some((thing) => Math.hypot(thing.x - at.x, thing.z - at.z) < (thing.name === "peak" ? room + thing.size : 1))) continue;
    list.push({ ...at, turn: (random() - 0.5) * 0.9, wide, deep, kind: Math.floor(random() * 3) });
  }
  return list;
})();

/** Merkezden çıkan yol; `angle` meydandan bakınca yönüdür (0 güney, +z). */
export type Exit = { road: number; to: number; path: Spot[]; length: number; angle: number };

const lengthOf = (path: Spot[]) => path.slice(1).reduce((sum, { x, z }, i) => sum + Math.hypot(x - path[i].x, z - path[i].z), 0);
/** Yolun `d` birim ilerisi ve oradaki yön */
export function along(path: Spot[], d: number) {
  let left = d;
  for (let i = 1; ; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= length || i === path.length - 1) {
      const part = Math.min(1, left / length);
      return { x: a.x + (b.x - a.x) * part, z: a.z + (b.z - a.z) * part, angle: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    left -= length;
  }
}

/** Plaka sırasıyla her ilin çıkış yolları */
export const exits: Exit[][] = cities.map((_, i) =>
  roads.flatMap(({ a, b, path }, road) => {
    if (a !== i + 1 && b !== i + 1) return [];
    const way = a === i + 1 ? path : [...path].reverse();
    return [{ road, to: a === i + 1 ? b : a, path: way, length: lengthOf(way), angle: along(way, 0).angle }];
  }),
);

/** İller arası yol uzunlukları ve o yolda uğranacak ilk il */
const [trips, hops] = (() => {
  const far = cities.map((_, a) => cities.map((_, b) => (a === b ? 0 : Infinity)));
  const next = cities.map(() => cities.map(() => 0));
  exits.forEach((list, a) => list.forEach(({ to, length }) => ([far[a][to - 1], next[a][to - 1]] = [length, to])));
  for (let k = 0; k < 81; k++) {
    for (let a = 0; a < 81; a++) {
      if (far[a][k] === Infinity) continue;
      for (let b = 0; b < 81; b++) if (far[a][k] + far[k][b] < far[a][b]) [far[a][b], next[a][b]] = [far[a][k] + far[k][b], next[a][k]];
    }
  }
  return [far, next] as const;
})();
export const trip = (from: number, to: number) => trips[from - 1][to - 1];
export const hop = (from: number, to: number) => hops[from - 1][to - 1];

/** Denizdeki yelkenliler: kıyıya yakın ama değmeyen yerler */
export const sails: Spot[] = (() => {
  const random = createRandom(34);
  const list: Spot[] = [];
  for (let n = 0; n < 9000 && list.length < 90; n++) {
    const at = toWorld(random() * (MAP_WIDTH + 80) - 40, random() * (MAP_HEIGHT + 80) - 40);
    const dries = (r: number) => plateAt(at) > 0 || around(at, r).some((spot) => plateAt(spot) > 0);
    if (dries(2.4) || !dries(9) || lakes.some((points) => points.some((edge) => Math.hypot(edge.x - at.x, edge.z - at.z) < 6)) || list.some((other) => Math.hypot(other.x - at.x, other.z - at.z) < 7)) continue;
    if (bridges.some(({ from, to }) => segmentGap(at, from, to) < 3)) continue;
    // Güney ve doğu sınırının ötesi kara: yalnızca Karadeniz, Marmara, Ege ve Akdeniz
    const { x, y } = toMap(at);
    if ((x > 560 && y > 110) || (x > 830 && y > 20)) continue;
    list.push(at);
  }
  return list;
})();
