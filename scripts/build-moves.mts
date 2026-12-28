// Universal Animation Library'deki (Quaternius, CC0) hareketlerden gerekenleri küçültüp yazar.
// Yeni hareket: MOVES listesine ekle, paketi https://quaternius.com/packs/universalanimationlibrary.html adresinden indir ve çalıştır:
// node scripts/build-moves.mts <UAL1_Standard.glb yolu>
import { readFileSync, writeFileSync } from "node:fs";

/** Oyundaki ad → paketteki ad */
const MOVES = { idle: "Idle_Loop", jog: "Jog_Fwd_Loop", sit: "Sitting_Idle_Loop", sitTalk: "Sitting_Talking_Loop", dance: "Dance_Loop" };
const FPS = 15;
const FILE = "src/games/stage3d/people/moves.ts";
// Parmak kemikleri alınmaz; elimiz tek parçadır.
const KEEP = /^(pelvis|spine_0\d|neck_01|Head|(clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball)_[lr])$/;

type Node = { name: string; children?: number[]; translation?: number[]; rotation?: number[] };
const path = process.argv[2];
if (!path) throw new Error("Paketteki UAL1_Standard.glb dosyasının yolunu yaz.");
const file = readFileSync(path);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8"));
const binary = file.subarray(28 + jsonLength);
const nodes = gltf.nodes as Node[];

function read(index: number) {
  const { bufferView, byteOffset = 0, count, type, componentType } = gltf.accessors[index];
  if (componentType !== 5126) throw new Error("Yalnızca ondalıklı veri okunur.");
  const view = gltf.bufferViews[bufferView];
  const width = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type as "SCALAR"]!;
  const stride = view.byteStride ?? width * 4;
  const start = (view.byteOffset ?? 0) + byteOffset;
  return Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, j) => binary.readFloatLE(start + i * stride + j * 4)));
}

const parents = new Map(nodes.flatMap((node, i) => (node.children ?? []).map((child) => [child, i] as const)));
const order: number[] = [];
const visit = (index: number) => {
  if (KEEP.test(nodes[index].name)) order.push(index);
  for (const child of nodes[index].children ?? []) visit(child);
};
visit(nodes.findIndex(({ name }) => name === "root"));
const round = (values: number[]) => values.map((value) => Number(value.toFixed(4)));
const root = nodes.find(({ name }) => name === "root")!;
const bones = order.map((index) => {
  const { name, translation = [0, 0, 0], rotation = [0, 0, 0, 1] } = nodes[index];
  return [name, order.indexOf(parents.get(index)!), round(translation), round(rotation)];
});

/** İki kare arasındaki değer; dönüşte kısa yoldan gidilir. */
function at(times: number[][], values: number[][], time: number, turn: boolean) {
  const next = times.findIndex(([value]) => value >= time);
  if (next <= 0) return next === 0 ? values[0] : values.at(-1)!;
  const part = (time - times[next - 1][0]) / (times[next][0] - times[next - 1][0]);
  const [a, b] = [values[next - 1], values[next]];
  const sign = turn && a.reduce((sum, value, i) => sum + value * b[i], 0) < 0 ? -1 : 1;
  const mixed = a.map((value, i) => value + (b[i] * sign - value) * part);
  const length = turn ? Math.hypot(...mixed) : 1;
  return mixed.map((value) => value / length);
}

const moves = Object.entries(MOVES).map(([name, source]) => {
  const animation = gltf.animations.find((item: { name: string }) => item.name === source);
  if (!animation) throw new Error(`${source} pakette yok.`);
  const tracks = new Map<string, { times: number[][]; values: number[][] }>();
  let seconds = 0;
  for (const { sampler, target } of animation.channels) {
    if (!order.includes(target.node) || !(target.path === "rotation" || (target.path === "translation" && nodes[target.node].name === "pelvis"))) continue;
    const { input, output, interpolation } = animation.samplers[sampler];
    if (interpolation === "CUBICSPLINE") throw new Error("Bu ara değer türü okunmaz.");
    const track = { times: read(input), values: read(output) };
    seconds = Math.max(seconds, track.times.at(-1)![0]);
    tracks.set(`${target.node}-${target.path}`, track);
  }
  const frames = Math.max(2, Math.round(seconds * FPS) + 1);
  // Her karede kalçanın yeri (1/8000 metre) ve bütün kemiklerin dönüşü (1/32767) yazılır.
  const data = new Int16Array(frames * (3 + order.length * 4));
  let cursor = 0;
  for (let frame = 0; frame < frames; frame++) {
    const time = (frame / (frames - 1)) * seconds;
    const place = tracks.get(`${order[0]}-translation`);
    for (const value of place ? at(place.times, place.values, time, false) : nodes[order[0]].translation!) data[cursor++] = Math.round(value * 8000);
    for (const index of order) {
      const track = tracks.get(`${index}-rotation`);
      for (const value of track ? at(track.times, track.values, time, true) : nodes[index].rotation ?? [0, 0, 0, 1]) data[cursor++] = Math.round(value * 32767);
    }
  }
  return `  ${name}: { seconds: ${Number(seconds.toFixed(3))}, frames: ${frames}, data: "${Buffer.from(data.buffer).toString("base64")}" },`;
});

writeFileSync(
  FILE,
  `// Bu dosyayı scripts/build-moves.mts yazar; elle değiştirilmez. İskelet ve hareketler: Quaternius, Universal Animation Library (CC0).
/** Kökün dönüşü; paketin yukarı yönünü bizimkine çevirir. */
export const ROOT = ${JSON.stringify(round(root.rotation ?? [0, 0, 0, 1]))} as const;
/** Ad, bağlı olduğu kemiğin sırası, yeri ve dönüşü */
export const BONES = [
${bones.map((bone) => `  ${JSON.stringify(bone)},`).join("\n")}
] as const;
export const MOVES = {
${moves.join("\n")}
} as const;
`,
);
console.log(`${moves.length} hareket yazıldı: ${Math.round(readFileSync(FILE).length / 1024)} KB.`);
