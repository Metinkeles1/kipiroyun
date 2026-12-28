import { BoxGeometry, CanvasTexture, Mesh, MeshLambertMaterial, SRGBColorSpace, SphereGeometry, type BufferGeometry, type Material } from "three";
import type { Ctx } from "../draw";

const paints = new Map<string, MeshLambertMaterial>();

/** Oyuncak gibi düz renk; aynı renk tek malzemeyi paylaşır. */
function paint(color: string) {
  let material = paints.get(color);
  if (!material) paints.set(color, (material = new MeshLambertMaterial({ color })));
  return material;
}

/** Sahne kapanınca paylaşılan malzemeler de bırakılır. */
export function forgetPaints() {
  for (const material of paints.values()) material.dispose();
  paints.clear();
}

export function solid(geometry: BufferGeometry, material: string | Material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, typeof material === "string" ? paint(material) : material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export const block = (color: string | Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) => solid(new BoxGeometry(w, h, d), color, x, y, z);
export const orb = (color: string | Material, r: number, x = 0, y = 0, z = 0) => solid(new SphereGeometry(r, 20, 14), color, x, y, z);

/** Tuvale çizilen doku */
export function drawn(width: number, height: number, draw: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
