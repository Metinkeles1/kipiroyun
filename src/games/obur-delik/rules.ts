import { createRandom } from "../../lib/random.ts";
import { MODELS, type ModelName } from "../stage3d/props/catalog.ts";

/** Şehir 13 x 13 karodur; her dördüncü sıra yoldur, arada kalan 3 x 3 karoluk yer bir adadır. */
export const TILE = 4;
export const GRID = 13;
export const HALF = (GRID * TILE) / 2;
const BLOCK = TILE * 4;
/** Adanın yarı eni */
const YARD = 6;

/** Boya göre deliğin yarıçapı */
export const SIZES = [0.55, 0.72, 0.95, 1.2, 1.5, 1.85, 2.2, 2.6, 3] as const;
/** Bir sonraki boya geçmek için şehrin puanından yenmesi gereken pay */
export const GROWTH = [0.009, 0.024, 0.048, 0.085, 0.14, 0.215, 0.33, 0.48] as const;
/** Bu pay yutulunca mahalle biter. */
export const CLEAR = 0.92;

/** Kodla çizilen süslerin eni ve boyu */
const DRAWN = { tree: [1.5, 2.3], pine: [1.3, 2.7], flower: [0.26, 0.34] } as const;
export type DrawnName = keyof typeof DRAWN;
export type ThingName = Exclude<ModelName, "road" | "roadWalk" | "roadCross" | "roadCorner" | "roadSplit" | "pavement"> | DrawnName;
export type TileName = "road" | "roadWalk" | "roadCross" | "roadCorner" | "roadSplit" | "pavement" | "grass";

export type Thing = {
  name: ThingName;
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Deliğe sığması için gereken yarıçap */
  fit: number;
  tall: number;
  points: number;
  /** Gezen arabanın çevresinde döndüğü ada ve yolun başından uzaklığı */
  drive: { x: number; z: number; from: number } | null;
  /** Düşmeye başlayalı geçen saniye; ayakta olan için -1 */
  fall: number;
  /** Deliğin kenarına ne kadar eğildiği: 0 ile 1 arası */
  lean: number;
};
/** `yard` kaldırımın hangi adada olduğunu söyler; her ada başka renktedir. */
export type Tile = { name: TileName; x: number; z: number; turn: number; yard: Yard | null };
export type City = { tiles: Tile[]; things: Thing[]; total: number };

const isHouse = (name: ThingName) => name.startsWith("house");

export function sizeOf(name: ThingName) {
  if (name in DRAWN) {
    const [wide, tall] = DRAWN[name as DrawnName];
    return { wide, deep: wide, tall };
  }
  const [wide, tall, deep] = MODELS[name as ModelName].size;
  return { wide, tall, deep };
}

/** Uzun şey burnunun üstüne düşer, bu yüzden köşesinden köşesine sığması gerekmez. */
export function fitOf(name: ThingName) {
  if (name === "streetlight" || name === "trafficLight") return 0.6;
  const { wide, deep } = sizeOf(name);
  return Math.max(0.16, (Math.hypot(wide, deep) / 2) * 0.84);
}

export const pointsOf = (name: ThingName) => Math.max(1, Math.round(7 * fitOf(name) ** 2.2 * (isHouse(name) ? 1.6 : 1)));

const FOOD: readonly ThingName[] = ["tomato", "carrot", "cheese", "onion", "bun", "burger", "potato", "ketchup", "mustard", "jar", "pickles", "steak", "lettuce", "stew"];
const GREENS: readonly ThingName[] = ["tomato", "carrot", "lettuce", "onion", "potato", "cheese", "bun"];
const CARS: readonly ThingName[] = ["hatchback", "police", "sedan", "wagon", "taxi"];
const HOUSES: readonly ThingName[] = ["houseA", "houseB", "houseC", "houseD", "houseE", "houseF", "houseG", "houseH"];

export type Yard = "park" | "flats" | "cafe" | "bazaar" | "furniture" | "parking";

/** Aynı tohum aynı mahalledir. Ortada hep park vardır, delik oradan başlar. */
export function createCity(seed: number): City {
  const random = createRandom(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const pick = <Item>(list: readonly Item[]) => list[Math.floor(random() * list.length)];
  const shuffled = <Item>(list: readonly Item[]) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const things: Thing[] = [];
  const add = (name: ThingName, x: number, z: number, turn = random() * Math.PI * 2, drive: Thing["drive"] = null) => {
    const { tall } = sizeOf(name);
    things.push({ name, x, y: 0, z, turn, fit: fitOf(name), tall, points: pointsOf(name), drive, fall: -1, lean: 0 });
  };
  /** Dönük duran şeyin kapladığı dikdörtgene uzaklık */
  const gap = ({ name, x, z, turn }: Thing, px: number, pz: number) => {
    const { wide, deep } = sizeOf(name);
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const [dx, dz] = [px - x, pz - z];
    return Math.hypot(Math.max(0, Math.abs(dx * cos - dz * sin) - wide / 2), Math.max(0, Math.abs(dx * sin + dz * cos) - deep / 2));
  };
  const free = (x: number, z: number, name: ThingName) => {
    const { wide, deep } = sizeOf(name);
    const need = Math.hypot(wide, deep) / 2 + 0.06;
    // Delik ortadaki boş yerden başlar.
    return Math.hypot(x, z) > 1.2 && things.every((thing) => thing.drive || Math.abs(thing.x - x) > 5 || Math.abs(thing.z - z) > 5 || gap(thing, x, z) > need);
  };
  /** Boş bulduğu yerlere serper. */
  const sprinkle = (names: readonly ThingName[], count: number, x: number, z: number, wide: number, deep: number) => {
    for (let i = 0, tries = 0; i < count && tries < count * 12; tries++) {
      const [name, px, pz] = [pick(names), x + between(-wide, wide), z + between(-deep, deep)];
      if (!free(px, pz, name)) continue;
      add(name, px, pz);
      i++;
    }
  };

  const yards: Record<Yard, (x: number, z: number) => void> = {
    park(x, z) {
      for (const [dx, dz] of [[-4.6, -4.6], [4.6, -4.4], [-4.5, 4.6], [4.6, 4.5]]) add(pick(["tree", "pine"]), x + dx, z + dz);
      for (const [dx, dz, turn] of [[-3.6, -0.6, 0.2], [3.4, 1, -0.3]]) {
        add("rug", x + dx, z + dz, turn);
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2 + turn;
          add(FOOD[(i * 3 + (dx > 0 ? 1 : 0)) % FOOD.length], x + dx + Math.cos(angle) * 1.35, z + dz + Math.sin(angle) * 1.15);
        }
      }
      for (const [dx, dz, turn] of [[0, -5.2, 0], [0, 5.2, Math.PI]]) add("bench", x + dx, z + dz, turn);
      sprinkle(["bush", "tree"], 4, x, z, 5.2, 5.2);
      for (let i = 0; i < 8; i++) add(GREENS[i % GREENS.length], x + Math.cos((i / 8) * Math.PI * 2) * 1.75, z + Math.sin((i / 8) * Math.PI * 2) * 1.75);
      sprinkle(FOOD, 16, x, z, 5.4, 5.4);
      sprinkle(["flower"], 14, x, z, 5.6, 5.6);
    },
    flats(x, z) {
      shuffled(HOUSES).slice(0, 6).forEach((name, i) => add(name, x + (i % 3 - 1) * TILE, z + (i < 3 ? -4.3 : 4.3), i < 3 ? Math.PI : 0));
      add(pick(["tree", "pine"]), x - 4.6, z + between(-1.2, 1.2));
      add(pick(["tree", "pine"]), x + 4.6, z + between(-1.2, 1.2));
      sprinkle(["dumpster", "bench", "waterTower"], 2, x, z, 4.8, 1.7);
      sprinkle(["boxBig", "boxSmall", "bush", "hydrant"], 5, x, z, 5.5, 2.3);
      sprinkle(FOOD, 7, x, z, 5.5, 2.4);
    },
    cafe(x, z) {
      add(pick(["houseE", "houseG"]), x, z - 4.3, 0);
      for (const dx of [-4.4, 4.4]) add("tree", x + dx, z - 4.4);
      for (const dx of [-3.9, 0, 3.9]) {
        for (const dz of [-0.6, 3.7]) {
          const turn = random() * Math.PI;
          add("cafeTable", x + dx, z + dz, turn);
          for (const side of [0, Math.PI * 0.66, Math.PI * 1.33]) add("cafeChair", x + dx + Math.sin(turn + side) * 0.95, z + dz + Math.cos(turn + side) * 0.95, turn + side + Math.PI);
        }
      }
      sprinkle(["burger", "stew", "cheese", "ketchup", "mustard", "steak", "bun"], 16, x, z + 1.4, 5.6, 4.2);
      sprinkle(["bush", "smallCactus"], 6, x, z + 1.4, 5.6, 4.3);
    },
    bazaar(x, z) {
      const crates = [["crateTomato", "tomato"], ["crateCarrot", "carrot"], ["crateLettuce", "lettuce"], ["crateCheese", "cheese"], ["crateBun", "bun"]] as const;
      [-4.4, 0, 4.4].forEach((dz, row) =>
        shuffled(crates).forEach(([crate, food], i) => {
          add(crate, x + (i - 2) * 2.3, z + dz, 0);
          for (const side of [-0.32, 0.32]) add(food, x + (i - 2) * 2.3 + side, z + dz + (row === 2 ? -1.15 : 1.15));
        }));
      sprinkle(["pot", "pan", "jar", "pickles", "boxBig", "boxSmall"], 13, x, z, 5.5, 5.3);
    },
    furniture(x, z) {
      add("rug", x - 3.6, z - 2.7, 0);
      add("couch", x - 3.6, z - 4.9, 0);
      add("armchair", x - 1.3, z - 3, -Math.PI / 2);
      add("bigBed", x + 3.6, z - 4.4, 0);
      add("floorLamp", x + 5.3, z - 4.9);
      add("cabinet", x + 1.5, z - 5.2, 0);
      add("bed", x - 4.7, z + 1.6, Math.PI / 2);
      add("bed", x - 4.7, z + 3.6, Math.PI / 2);
      for (const [name, dx] of [["fridge", 1], ["oven", 2.8], ["fridge", 4.6]] as const) add(name, x + dx, z + 4.7, 0);
      add("lowTable", x + 3, z + 0.4, 0);
      for (const [dx, dz, turn] of [[2.6, -0.6, 0], [3.4, -0.6, 0], [2.6, 1.4, Math.PI], [3.4, 1.4, Math.PI]]) add(pick(["chair", "woodChair"]), x + dx, z + dz, turn);
      add("couch", x - 1.6, z + 5, Math.PI);
      sprinkle(["stool", "cactus", "books", "pillow", "bluePillow", "smallCactus", "floorLamp"], 24, x, z, 5.5, 5.4);
    },
    parking(x, z) {
      for (const dz of [-3.9, 3.9]) for (let i = 0; i < 5; i++) if (random() < 0.86) add(pick(CARS), x + (i - 2) * 2.1, z + dz, dz < 0 ? Math.PI : 0);
      for (const dx of [-4.8, 4.8]) add("waterTower", x + dx, z);
      sprinkle(["dumpster", "bench"], 3, x, z, 3.4, 1.4);
      sprinkle(["hydrant", "boxBig", "boxSmall", "bush"], 8, x, z, 5.5, 2);
      sprinkle(FOOD, 9, x, z, 5.5, 5.6);
    },
  };

  const around = shuffled<Yard>(["flats", "flats", "flats", "flats", "cafe", "bazaar", "furniture", "parking"]);
  const kinds: Yard[] = [];
  for (let row = -1; row <= 1; row++) {
    for (let column = -1; column <= 1; column++) {
      const [x, z] = [column * BLOCK, row * BLOCK];
      const middle = row === 0 && column === 0;
      const yard = middle ? "park" : around.pop()!;
      kinds.push(yard);
      yards[yard](x, z);
      // Kaldırım kenarı
      for (const [dx, dz, turn] of [[-6.2, 2, -Math.PI / 2], [6.2, -2, Math.PI / 2]]) add("streetlight", x + dx, z + dz, turn);
      add("trafficLight", x + 6.2, z + 6.2, Math.PI);
      const from = random() * ROUND;
      add(pick(CARS), x, z, 0, { x, z, from });
      if (!middle) add(pick(CARS), x, z, 0, { x, z, from: from + ROUND * between(0.35, 0.65) });
    }
  }
  // Yol çizgisi boyunca dizilen yiyecekler deliği bir adadan ötekine götürür.
  for (const line of [-24, -8, 8, 24]) {
    for (const block of [-BLOCK, 0, BLOCK]) {
      for (const flat of [true, false]) {
        const name = pick(GREENS);
        for (const step of [-4, -2, 0, 2, 4]) add(name, flat ? block + step : line, flat ? line : block + step);
      }
    }
  }
  for (const thing of things) if (thing.drive) follow(thing, 0);
  return { tiles: createTiles(random, kinds), things, total: things.reduce((sum, { points }) => sum + points, 0) };
}

function createTiles(random: () => number, kinds: readonly Yard[]): Tile[] {
  const last = GRID - 1;
  return Array.from({ length: GRID * GRID }, (_, i) => {
    const [column, row] = [i % GRID, Math.floor(i / GRID)];
    const place = { x: column * TILE - HALF + TILE / 2, z: row * TILE - HALF + TILE / 2, yard: null };
    const [down, across] = [column % 4 === 0, row % 4 === 0];
    const [left, right, top, bottom] = [column === 0, column === last, row === 0, row === last];
    const quarter = Math.PI / 2;
    if (down && across) {
      if ((left || right) && (top || bottom)) return { ...place, name: "roadCorner", turn: top ? (left ? 0 : -quarter) : right ? 2 * quarter : quarter };
      if (left || right || top || bottom) return { ...place, name: "roadSplit", turn: left ? 0 : right ? 2 * quarter : top ? -quarter : quarter };
      return { ...place, name: "roadCross", turn: 0 };
    }
    if (down || across) return { ...place, name: (down ? row : column) % 4 === 2 && random() < 0.6 ? "roadWalk" : "road", turn: down ? 0 : quarter };
    const yard = kinds[Math.floor(row / 4) * 3 + Math.floor(column / 4)];
    return { ...place, name: yard === "park" ? "grass" : "pavement", turn: 0, yard };
  });
}

/** Araba adasını sağına alıp çevresinde döner; köşeleri yuvarlak gider. */
const LANE = YARD + 1.25;
const BEND = 1.3;
const SIDE = (LANE - BEND) * 2;
const CORNER = (BEND * Math.PI) / 2;
export const ROUND = (SIDE + CORNER) * 4;
export const CAR_SPEED = 2.1;

export function follow(thing: Thing, seconds: number) {
  const { x, z, from } = thing.drive!;
  const way = (from + seconds * CAR_SPEED) % ROUND;
  const leg = Math.floor(way / (SIDE + CORNER));
  const step = way - leg * (SIDE + CORNER);
  // Üst kenarda sağa gidiş; öteki kenarlar çeyrek dönüştür.
  const bend = step > SIDE ? (step - SIDE) / BEND : 0;
  const along = bend ? LANE - BEND + Math.sin(bend) * BEND : step - SIDE / 2;
  const out = bend ? -(LANE - BEND) - Math.cos(bend) * BEND : -LANE;
  const [sin, cos] = [[0, 1, 0, -1][leg], [1, 0, -1, 0][leg]];
  thing.x = x + along * cos - out * sin;
  thing.z = z + along * sin + out * cos;
  thing.turn = Math.PI / 2 - leg * (Math.PI / 2) - bend;
}
