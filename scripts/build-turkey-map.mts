// Natural Earth il sınırlarını (kamu malı) sadeleştirip oyunun çizim dosyasını yazar: node scripts/build-turkey-map.mts
import { existsSync, readFileSync, writeFileSync } from "node:fs";

type Point = [number, number];
type Feature = { properties: { iso_3166_2: string; adm0_a3: string }; geometry: { type: string; coordinates: Point[][] | Point[][][] } };

const source = process.argv[2] ?? "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson";
const text = existsSync(source) ? readFileSync(source, "utf8") : await (await fetch(source)).text();
const features = (JSON.parse(text).features as Feature[]).filter(({ properties }) => properties.adm0_a3 === "TUR");
if (features.length !== 81) throw new Error(`81 il beklenirken ${features.length} il bulundu.`);

const TOLERANCE = 0.9;
const WIDTH = 1000;
const MARGIN = 6;
const squeeze = Math.cos((39 * Math.PI) / 180);
const key = (point: Point) => point.join();

const provinces = features
  .map(({ properties, geometry }) => ({
    plate: Number(properties.iso_3166_2.slice(3)),
    rings: (geometry.type === "Polygon" ? [(geometry.coordinates as Point[][])[0]] : (geometry.coordinates as Point[][][]).map((polygon) => polygon[0])).map((ring) =>
      ring.map(([lon, lat]): Point => [Math.round(lon * squeeze * 1e4), Math.round(-lat * 1e4)]).filter((point, i, all) => i === 0 || key(point) !== key(all[i - 1])).slice(0, -1),
    ),
  }))
  .sort((a, b) => a.plate - b.plate);

// Üç ilin buluştuğu noktalar düğümdür; aralarındaki sınır iki ilde de aynı biçimde sadeleşir ve boşluk kalmaz.
const links = new Map<string, Set<string>>();
const owners = new Map<string, Set<number>>();
for (const { plate, rings } of provinces) {
  for (const ring of rings) {
    ring.forEach((point, i) => {
      const set = links.get(key(point)) ?? new Set();
      set.add(key(ring[(i + 1) % ring.length])).add(key(ring[(i + ring.length - 1) % ring.length]));
      links.set(key(point), set);
      owners.set(key(point), (owners.get(key(point)) ?? new Set()).add(plate));
    });
  }
}

const all = provinces.flatMap(({ rings }) => rings.flat());
const [left, right] = [Math.min(...all.map(([x]) => x)), Math.max(...all.map(([x]) => x))];
const [top, bottom] = [Math.min(...all.map(([, y]) => y)), Math.max(...all.map(([, y]) => y))];
const scale = (WIDTH - MARGIN * 2) / (right - left);
const HEIGHT = Math.ceil((bottom - top) * scale + MARGIN * 2);
const place = ([x, y]: Point): Point => [(x - left) * scale + MARGIN, (y - top) * scale + MARGIN];

function simplify(points: Point[]): Point[] {
  if (points.length < 3) return points;
  const [[ax, ay], [bx, by]] = [points[0], points.at(-1)!];
  const length = Math.hypot(bx - ax, by - ay);
  let [far, index] = [0, 0];
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const distance = length === 0 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
    if (distance > far) [far, index] = [distance, i];
  }
  if (far < TOLERANCE) return [points[0], points.at(-1)!];
  return [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
}

function reduce(ring: Point[]): Point[] {
  const nodes = ring.flatMap((point, i) => (links.get(key(point))!.size !== 2 ? [i] : []));
  // Düğümü olmayan ada: en uzak iki nokta düğüm sayılır.
  if (nodes.length === 0) nodes.push(0, Math.floor(ring.length / 2));
  if (nodes.length === 1) nodes.push((nodes[0] + Math.floor(ring.length / 2)) % ring.length);
  nodes.sort((a, b) => a - b);
  return nodes.flatMap((start, n) => {
    const end = nodes[(n + 1) % nodes.length];
    const arc: Point[] = [ring[start]];
    for (let i = start; i !== end; ) arc.push(ring[(i = (i + 1) % ring.length)]);
    // Komşu il aynı sınırı ters yönde gezer; hep aynı yönde sadeleştirilir.
    const turned = key(arc[0]) > key(arc.at(-1)!);
    const line = simplify((turned ? arc.toReversed() : arc).map(place));
    return (turned ? line.toReversed() : line).slice(0, -1);
  });
}

const area = (ring: Point[]) => Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0)) / 2;

function room(ring: Point[], x: number, y: number) {
  let inside = false;
  let nearest = Infinity;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const share = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    nearest = Math.min(nearest, Math.hypot(x - ax - share * (bx - ax), y - ay - share * (by - ay)));
  });
  return inside ? nearest : -nearest;
}

/** İlin içinde, sınırlara en uzak nokta; numara buraya yazılır. */
function middle(ring: Point[]): Point {
  const xs = ring.map(([x]) => x);
  const ys = ring.map(([, y]) => y);
  let best: Point = [xs[0], ys[0]];
  let most = -Infinity;
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) {
      const space = room(ring, x, y);
      if (space > most) [most, best] = [space, [Math.round(x), Math.round(y)]];
    }
  }
  return best;
}

const round = (value: number) => Math.round(value * 10) / 10;
const lines = provinces.map(({ plate, rings }) => {
  const shapes = rings.map(reduce).filter((ring) => ring.length > 2).sort((a, b) => area(b) - area(a));
  const kept = shapes.filter((ring, i) => i === 0 || area(ring) > 4);
  const d = kept
    .map((ring) => {
      let [px, py] = [0, 0];
      return `${ring
        .map(([x, y], i) => {
          const [dx, dy] = [round(round(x) - px), round(round(y) - py)];
          [px, py] = [round(x), round(y)];
          return `${i === 0 ? "M" : i === 1 ? "l" : ""}${dx}${dy < 0 ? "" : " "}${dy}`;
        })
        .join(" ")
        .replace(/ l/g, "l")}z`;
    })
    .join("");
  const near = provinces
    .filter((other) => other.plate !== plate && other.rings.flat().filter((point) => owners.get(key(point))!.has(plate)).length > 1)
    .map((other) => other.plate);
  const [x, y] = middle(kept[0]);
  return `  { d: "${d}", x: ${x}, y: ${y}, near: [${near.join(", ")}] },`;
});

writeFileSync(
  "src/games/turkiye-haritasi/shapes.ts",
  `// Bu dosyayı scripts/build-turkey-map.mts yazar; elle değiştirilmez. Sınırlar: Natural Earth (kamu malı).
export const MAP_WIDTH = ${WIDTH};
export const MAP_HEIGHT = ${HEIGHT};

/** Plaka sırasıyla iller: çizim, numaranın yeri ve komşu plakalar */
export const shapes: { d: string; x: number; y: number; near: number[] }[] = [
${lines.join("\n")}
];
`,
);
console.log(`81 il yazıldı, yükseklik ${HEIGHT}.`);
