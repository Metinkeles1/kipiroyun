import { BoxGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, NoColorSpace, SRGBColorSpace, SphereGeometry, type BufferGeometry, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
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

/** Kabartı dokusu (normal map): çizimin açık yerleri yüksek, koyu yerleri alçaktır. */
export function embossed(size: number, strength: number, draw: (ctx: Ctx) => void) {
  return Object.assign(
    drawn(size, size, (ctx) => {
      draw(ctx);
      const image = ctx.getImageData(0, 0, size, size);
      const high = Float32Array.from({ length: size * size }, (_, i) => image.data[i * 4] / 255);
      const at = (x: number, y: number) => high[((y + size) % size) * size + ((x + size) % size)];
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const [dx, dy] = [(at(x - 1, y) - at(x + 1, y)) * strength, (at(x, y + 1) - at(x, y - 1)) * strength];
          const length = Math.hypot(dx, dy, 1);
          image.data.set([(dx / length + 1) * 127.5, (dy / length + 1) * 127.5, (1 / length + 1) * 127.5, 255], (y * size + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
    }),
    { colorSpace: NoColorSpace },
  );
}

/** Kımıldamayan parçaları boyasına göre birleştirir: aynı görüntü, az çizim komutu. */
export function merged(group: Object3D) {
  const result = new Group();
  const lots = new Map<Material, BufferGeometry[]>();
  group.updateMatrixWorld(true);
  group.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const geometry = (part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()).applyMatrix4(part.matrixWorld);
    lots.set(part.material, [...(lots.get(part.material) ?? []), geometry]);
  });
  for (const [material, list] of lots) result.add(solid(mergeGeometries(list), material));
  return result;
}

/** Şeklin bütün noktalarını tek renge boyar; birleştirilen şekiller tek boya kullanır. */
export function dyed(geometry: BufferGeometry, color: string | ((x: number, y: number, z: number) => Color)) {
  const { position } = geometry.attributes;
  const one = typeof color === "string" ? new Color(color) : null;
  const colors = Array.from({ length: position.count }, (_, i) => (one ?? (color as (x: number, y: number, z: number) => Color)(position.getX(i), position.getY(i), position.getZ(i))).toArray()).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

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
