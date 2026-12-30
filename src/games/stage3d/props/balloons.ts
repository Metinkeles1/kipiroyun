import { BoxGeometry, Color, CylinderGeometry } from "three";
import { dyed } from "../models";
import { joined } from "./plants";

/** Balonların dilim renkleri */
const PAIRS = [["#f0413a", "#fff3a0"], ["#8b4dff", "#ffd33d"], ["#16b89a", "#ffffff"]] as const;

/** Dilimli sıcak hava balonu: boyu 3 */
function createBalloon([one, two]: readonly [string, string]) {
  const colors = [new Color(one), new Color(two)];
  const stripes = (x: number, _y: number, z: number) => colors[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 11.99) % 2];
  const bag = dyed(new CylinderGeometry(0.98, 0.98, 1.7, 36, 12).translate(0, 0, 0), stripes);
  // Silindir yukarıda kubbeye, aşağıda ağza doğru daralır.
  const { position } = bag.attributes;
  for (let i = 0; i < position.count; i++) {
    const rise = position.getY(i) / 0.85;
    const width = rise > 0 ? Math.sqrt(Math.max(0, 1 - rise * rise)) : 1 - 0.72 * rise * rise;
    position.setXYZ(i, position.getX(i) * width, 1.95 + (rise > 0 ? rise * 0.98 : rise * 1.2), position.getZ(i) * width);
  }
  bag.computeVertexNormals();
  const ropes = [-1, 1].flatMap((x) => [-1, 1].map((z) => dyed(new BoxGeometry(0.03, 0.5, 0.03).translate(x * 0.2, 0.55, z * 0.2), "#5a3a26")));
  return joined([bag, ...ropes, dyed(new BoxGeometry(0.5, 0.36, 0.5).translate(0, 0.18, 0), "#b9774e"), dyed(new BoxGeometry(0.56, 0.08, 0.56).translate(0, 0.36, 0), "#8a5a3a")]);
}

export const createBalloons = () => PAIRS.map((colors, i) => [`balloon${i}`, createBalloon(colors)] as const);
/** Kaç ayrı renkte balon var: `balloon0`, `balloon1`… */
export const BALLOONS = PAIRS.length;
