import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry, type BufferGeometry, Color } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dyed } from "../models";

/** Parçaları birleştirir; hazır modellerle aynı boyayı kullanır. */
export function joined(parts: BufferGeometry[]) {
  const shape = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)).map((part) => part.deleteAttribute("uv")));
  return shape;
}

/** Üstü aydınlık, altı koyu yaprak rengi */
const leafy = (low: string, high: string, bottom: number, top: number) => {
  const [from, to] = [new Color(low), new Color(high)];
  return (_x: number, y: number) => from.clone().lerp(to, Math.max(0, Math.min(1, (y - bottom) / (top - bottom))));
};

const trunk = (radius: number, height: number) => dyed(new CylinderGeometry(radius * 0.75, radius, height, 7).translate(0, height / 2, 0), "#8a5a3a");

/** Yuvarlak ağaç: boyu 2,3 */
export function createTree() {
  const leaf = leafy("#2c8f5a", "#8fdc5c", 0.7, 2.3);
  const ball = (r: number, x: number, y: number, z: number) => dyed(new IcosahedronGeometry(r, 2).translate(x, y, z), leaf);
  return joined([trunk(0.14, 0.95), ball(0.6, 0, 1.5, 0), ball(0.42, -0.36, 1.2, 0.14), ball(0.4, 0.36, 1.25, 0.1), ball(0.38, 0.05, 1.9, -0.06)]);
}

/** Çam: boyu 2,7 */
export function createPine() {
  const leaf = leafy("#17705a", "#5cc983", 0.4, 2.7);
  return joined([trunk(0.12, 0.6), ...[[0.66, 1, 0.45], [0.52, 0.95, 1.02], [0.36, 0.95, 1.7]].map(([r, h, y]) => dyed(new ConeGeometry(r, h, 9).translate(0, y + h / 2, 0), leaf))]);
}

/** Küçük çiçek: boyu 0,34 */
export function createFlower(petal: string) {
  const petals = Array.from({ length: 5 }, (_, i) => dyed(new SphereGeometry(0.062, 6, 5).translate(Math.cos((i / 5) * Math.PI * 2) * 0.078, 0.27, Math.sin((i / 5) * Math.PI * 2) * 0.078), petal));
  return joined([dyed(new CylinderGeometry(0.016, 0.02, 0.26, 5).translate(0, 0.13, 0), "#3fa556"), dyed(new SphereGeometry(0.05, 6, 5).translate(0, 0.285, 0), "#ffd33d"), ...petals]);
}
