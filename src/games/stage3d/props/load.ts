import { BufferAttribute, BufferGeometry, Color, SRGBColorSpace } from "three";
import type { ModelName, ModelSet } from "./catalog";
import { MODELS } from "./catalog";

export type Models = Map<ModelName, BufferGeometry>;

/** Hazır modelleri indirir. Renk noktalardadır, doku yoktur: hepsi tek boyayla (`propPaint`) çizilir. */
export async function loadModels(...sets: ModelSet[]): Promise<Models> {
  const lists = await Promise.all(sets.map(loadSet));
  return new Map(lists.flat());
}

async function loadSet(set: ModelSet) {
  const response = await fetch(`/modeller/${set}.bin`);
  if (!response.ok || !response.body) throw new Error(`${set} modelleri inmedi.`);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const start = 4 + new DataView(data).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, start - 4))) as [ModelName, points: number, corners: number][];
  const [points, corners] = [1, 2].map((field) => head.reduce((sum, model) => sum + (model[field] as number), 0));
  const places = new Uint16Array(data, start, points * 3);
  const index = new Uint16Array(data, start + points * 6, corners);
  const normals = new Int8Array(data, start + points * 6 + corners * 2, points * 3);
  const colors = new Uint8Array(data, start + points * 9 + corners * 2, points * 3);
  const color = new Color();
  let [from, corner] = [0, 0];
  return head.map(([name, count, length]) => {
    const { size } = MODELS[name];
    const [place, paint] = [new Float32Array(count * 3), new Float32Array(count * 3)];
    for (let i = 0; i < count * 3; i++) place[i] = (places[from * 3 + i] / 65535 - (i % 3 === 1 ? 0 : 0.5)) * size[i % 3];
    for (let i = 0; i < count; i++) {
      const at = (from + i) * 3;
      color.setRGB(colors[at] / 255, colors[at + 1] / 255, colors[at + 2] / 255, SRGBColorSpace).toArray(paint, i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(place, 3));
    geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(normals.subarray(from * 3, (from + count) * 3), (value) => value / 127), 3));
    geometry.setAttribute("color", new BufferAttribute(paint, 3));
    geometry.setIndex(new BufferAttribute(index.slice(corner, corner + length), 1));
    from += count;
    corner += length;
    return [name, geometry] as const;
  });
}
