// KayKit paketlerindeki (Kay Lousberg, CC0) modellerden gerekenleri küçültüp yazar.
// Yeni model: SETS listesine ekle, paketleri tek klasöre indir ve çalıştır: node scripts/build-models.mts <klasör>
//   https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 → City-Builder-Bits
//   https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0   → Restaurant-Bits
//   https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0    → Furniture-Bits
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
// Next.js ile birlikte gelir.
import sharp from "sharp";
import { Matrix4, Quaternion, Vector3 } from "three";

type Pack = "City-Builder-Bits" | "Restaurant-Bits" | "Furniture-Bits";
/** Oyundaki ad → paketteki ad. `scale` paketleri aynı oyuncak ölçüsüne getirir. */
type Source = { pack: Pack; scale: number; models: Record<string, string> };

const SETS: Record<string, Source[]> = {
  sehir: [
    {
      pack: "City-Builder-Bits",
      scale: 2,
      models: {
        roadCorner: "road_corner", roadCross: "road_junction", road: "road_straight", roadWalk: "road_straight_crossing", roadSplit: "road_tsplit", pavement: "base",
        houseA: "building_A_withoutBase", houseB: "building_B_withoutBase", houseC: "building_C_withoutBase", houseD: "building_D_withoutBase",
        houseE: "building_E_withoutBase", houseF: "building_F_withoutBase", houseG: "building_G_withoutBase", houseH: "building_H_withoutBase",
        hatchback: "car_hatchback", police: "car_police", sedan: "car_sedan", wagon: "car_stationwagon", taxi: "car_taxi",
        bench: "bench", boxBig: "box_A", boxSmall: "box_B", bush: "bush", dumpster: "dumpster", hydrant: "firehydrant", streetlight: "streetlight", trafficLight: "trafficlight_B", waterTower: "watertower",
      },
    },
  ],
  yemek: [
    {
      pack: "Restaurant-Bits",
      scale: 0.6,
      models: {
        burger: "food_burger", bun: "food_ingredient_bun", carrot: "food_ingredient_carrot", cheese: "food_ingredient_cheese", lettuce: "food_ingredient_lettuce", onion: "food_ingredient_onion",
        potato: "food_ingredient_potato", tomato: "food_ingredient_tomato", steak: "food_ingredient_steak", stew: "food_stew", ketchup: "ketchup", mustard: "mustard", jar: "jar_A_large", pickles: "jar_C_medium",
        pan: "pan_A", pot: "pot_A", crateTomato: "crate_tomatoes", crateCarrot: "crate_carrots", crateLettuce: "crate_lettuce", crateCheese: "crate_cheese", crateBun: "crate_buns",
      },
    },
  ],
  ev: [
    {
      pack: "Furniture-Bits",
      scale: 0.6,
      models: {
        armchair: "armchair_pillows", couch: "couch_pillows", bed: "bed_single_A", bigBed: "bed_double_B", cabinet: "cabinet_medium_decorated", chair: "chair_A", woodChair: "chair_B_wood", stool: "chair_stool",
        floorLamp: "lamp_standing", cactus: "cactus_medium_A", smallCactus: "cactus_small_B", books: "book_set", pillow: "pillow_A", bluePillow: "pillow_B", rug: "rug_rectangle_stripes_A", lowTable: "table_low",
      },
    },
    { pack: "Restaurant-Bits", scale: 0.6, models: { cafeTable: "table_round_A_small_decorated", cafeChair: "chair_A", fridge: "fridge_A", oven: "oven" } },
  ],
};

type Accessor = { bufferView: number; byteOffset?: number; count: number; type: "SCALAR" | "VEC2" | "VEC3"; componentType: number };
type Gltf = {
  nodes: { mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; children?: number[] }[];
  meshes: { primitives: { attributes: { POSITION: number; NORMAL: number; TEXCOORD_0: number }; indices: number }[] }[];
  accessors: Accessor[];
  bufferViews: { byteOffset?: number }[];
  buffers: { uri: string }[];
};

const root = process.argv[2];
if (!root) throw new Error("Paketlerin durduğu klasörü yaz.");
const folder = (pack: Pack) => `${root}/${pack}/addons/kaykit_${pack.toLowerCase().replaceAll("-", "_")}/Assets/gltf`;

/** Paketin renk dokusu; noktanın rengi buradan okunur, siteye doku inmez. */
async function readPaint(pack: Pack) {
  const file = `${folder(pack)}/${pack.replaceAll("-", "").replace("Builder", "").toLowerCase()}_texture.png`;
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cell = (value: number, size: number) => Math.min(size - 1, Math.floor((value - Math.floor(value)) * size));
  return (u: number, v: number) => {
    const at = (cell(v, info.height) * info.width + cell(u, info.width)) * 3;
    return [data[at], data[at + 1], data[at + 2]];
  };
}

function readModel(pack: Pack, name: string, scale: number, paint: (u: number, v: number) => number[]) {
  const gltf = JSON.parse(readFileSync(`${folder(pack)}/${name}.gltf`, "utf8")) as Gltf;
  const binary = readFileSync(`${folder(pack)}/${decodeURIComponent(gltf.buffers[0].uri)}`);
  const values = (index: number) => {
    const { bufferView, byteOffset = 0, count, type, componentType } = gltf.accessors[index];
    const start = (gltf.bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
    return Array.from({ length: count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[type] }, (_, i) =>
      componentType === 5126 ? binary.readFloatLE(start + i * 4) : componentType === 5123 ? binary.readUInt16LE(start + i * 2) : binary.readUInt32LE(start + i * 4));
  };
  const points: { place: number[]; normal: number[]; color: number[] }[] = [];
  const corners: number[] = [];
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    if (node.children && (node.translation || node.rotation || node.scale)) throw new Error(`${name}: iç içe yerleşim okunmaz.`);
    const { translation = [0, 0, 0], rotation = [0, 0, 0, 1], scale: stretch = [1, 1, 1] } = node;
    const matrix = new Matrix4().compose(new Vector3(...translation), new Quaternion(...rotation), new Vector3(...stretch));
    for (const { attributes, indices } of gltf.meshes[node.mesh].primitives) {
      const [places, normals, spots] = [attributes.POSITION, attributes.NORMAL, attributes.TEXCOORD_0].map(values);
      const first = points.length;
      for (let i = 0; i < places.length / 3; i++) {
        points.push({
          place: new Vector3().fromArray(places, i * 3).applyMatrix4(matrix).multiplyScalar(scale).toArray(),
          normal: new Vector3().fromArray(normals, i * 3).transformDirection(matrix).toArray(),
          color: paint(spots[i * 2], spots[i * 2 + 1]),
        });
      }
      corners.push(...values(indices).map((index) => first + index));
    }
  }
  // Modelin ortası (0, 0), tabanı yerdedir.
  const low = [0, 1, 2].map((axis) => Math.min(...points.map(({ place }) => place[axis])));
  const size = [0, 1, 2].map((axis) => Math.max(...points.map(({ place }) => place[axis])) - low[axis]);
  // Doku kalkınca aynı olan noktalar tek noktaya iner.
  const seen = new Map<string, number>();
  const [places, normals, colors] = [[], [], []] as number[][];
  const index = corners.map((corner) => {
    const { place, normal, color } = points[corner];
    const packed = [place.map((value, axis) => Math.round(((value - low[axis]) / (size[axis] || 1)) * 65535)), normal.map((value) => Math.round(value * 127)), color];
    const key = packed.join();
    let at = seen.get(key);
    if (at === undefined) {
      seen.set(key, (at = seen.size));
      places.push(...packed[0]);
      normals.push(...packed[1]);
      colors.push(...packed[2]);
    }
    return at;
  });
  if (seen.size > 65535) throw new Error(`${name} çok büyük.`);
  return { size: size.map((value) => Number(value.toFixed(3))), count: seen.size, index, places, normals, colors };
}

mkdirSync("public/modeller", { recursive: true });
const catalog: string[] = [];
for (const [set, sources] of Object.entries(SETS)) {
  const head: unknown[] = [];
  const parts: { places: number[]; index: number[]; normals: number[]; colors: number[] } = { places: [], index: [], normals: [], colors: [] };
  for (const { pack, scale, models } of sources) {
    const paint = await readPaint(pack);
    for (const [name, source] of Object.entries(models)) {
      const model = readModel(pack, source, scale, paint);
      head.push([name, model.count, model.index.length]);
      for (const part of ["places", "index", "normals", "colors"] as const) for (const value of model[part]) parts[part].push(value);
      catalog.push(`  ${name}: { set: "${set}", size: [${model.size.join(", ")}] },`);
    }
  }
  // Başlığın boyu, başlık, sonra sırayla yerler, köşe sıraları, yönler ve renkler.
  let title = JSON.stringify(head);
  title = title.padEnd(Math.ceil(title.length / 4) * 4);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(title.length);
  const file = gzipSync(
    Buffer.concat([length, Buffer.from(title), Buffer.from(Uint16Array.from(parts.places).buffer), Buffer.from(Uint16Array.from(parts.index).buffer), Buffer.from(Int8Array.from(parts.normals).buffer), Buffer.from(Uint8Array.from(parts.colors).buffer)]),
    { level: 9 },
  );
  writeFileSync(`public/modeller/${set}.bin`, file);
  console.log(`${set}: ${head.length} model, ${Math.round(file.length / 1024)} KB`);
}
writeFileSync(
  "src/games/stage3d/props/catalog.ts",
  `// Elle değiştirilmez; scripts/build-models.mts üretir. Modeller: KayKit, Kay Lousberg (CC0).\n/** Hazır modeller: durdukları dosya ve en, boy, derinlik ölçüleri */\nexport const MODELS = {\n${catalog.join("\n")}\n} as const satisfies Record<string, { set: string; size: readonly [number, number, number] }>;\n\nexport type ModelName = keyof typeof MODELS;\nexport type ModelSet = (typeof MODELS)[ModelName]["set"];\n`,
);
