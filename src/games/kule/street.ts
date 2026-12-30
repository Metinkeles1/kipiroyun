import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, type BufferGeometry } from "three";
import { dyed } from "../stage3d/models";
import type { ModelName } from "../stage3d/props/catalog";
import { joined } from "../stage3d/props/plants";
import type { PropField } from "../stage3d/props/PropField";

type Spot = [name: ModelName | "tree" | "pine", x: number, z: number, turn: number, y?: number];

const spread = (count: number, make: (i: number) => Spot) => Array.from({ length: count }, (_, i) => make(i));
const HOUSES: readonly ModelName[] = ["houseE", "houseC", "houseG", "houseB", "houseF", "houseA", "houseH", "houseD"];

/** Kulenin kurulduğu sokak: arkada iki sıra ev, önde yol. */
const SPOTS: readonly Spot[] = [
  ...spread(11, (i): Spot => ["road", (i - 5) * 4, 5.4, Math.PI / 2, -0.2]),
  ...spread(11, (i): Spot => ["pavement", (i - 5) * 4, 1.4, 0, -0.2]),
  ...spread(11, (i): Spot => ["pavement", (i - 5) * 4, -2.6, 0, -0.2]),
  ...spread(10, (i): Spot => [HOUSES[i % 8], (i - 4.5) * 4.3, -8.5, 0]),
  ...spread(12, (i): Spot => [HOUSES[(i * 3 + 1) % 8], (i - 5.5) * 4.6, -16, 0]),
  ...spread(8, (i): Spot => [i % 3 ? "tree" : "pine", (i - 3.5) * 5.2 + (i % 2), -5.5, i]),
  ...[-4.6, 5, -13, 13].map((x): Spot => ["streetlight", x, 3, -Math.PI / 2]),
  ...[-3.4, 3.6].map((x): Spot => ["bush", x, 1.3, 0]),
  ["bench", 4.6, 0.9, 0], ["hydrant", -4.4, 1.9, 0], ["boxBig", -3.4, -0.4, 0.4], ["boxSmall", -3.8, 0.1, 1],
];
const CARS = [["taxi", 0, 1], ["police", 17, -1], ["hatchback", 31, 1], ["wagon", 38, -1]] as const;
const WAY = 44;
/** Bulutların ve balonların arasındaki yükseklik */
const CLOUD_STEP = 2.6;
const BALLOON_STEP = 11;
/** Balonların dilim renkleri */
const BALLOONS = [["#f0413a", "#fff3a0"], ["#8b4dff", "#ffd33d"], ["#16b89a", "#ffffff"]] as const;
const noise = (i: number, salt: number) => Math.abs(Math.sin(i * salt) * 43758.5453) % 1;

export function createCloud() {
  const puff = (r: number, x: number, y: number, z: number) => dyed(new IcosahedronGeometry(r, 2).scale(1, 0.72, 0.8).translate(x, y, z), "#ffffff");
  return joined([puff(1.1, 0, 0.2, 0), puff(0.8, -1.1, 0, 0.1), puff(0.85, 1.1, 0.02, 0), puff(0.55, 1.9, -0.15, 0.1), puff(0.5, -1.8, -0.15, 0)]);
}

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

export const createBalloons = () => BALLOONS.map((colors, i) => [`balloon${i}`, createBalloon(colors)] as const);

export class Street extends Group {
  private readonly props: PropField<string>;
  private readonly spots = SPOTS.map(([name, x, z, turn, y = 0]) => ({ name, matrix: new Matrix4().makeRotationY(turn).setPosition(x, y, z) }));
  private readonly place = new Matrix4();
  private readonly lawn: Mesh<BufferGeometry, MeshLambertMaterial>;

  constructor(props: PropField<string>) {
    super();
    this.props = props;
    this.lawn = new Mesh(new CircleGeometry(150, 40).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: "#6fc04f" }));
    this.lawn.position.y = -0.12;
    this.lawn.receiveShadow = true;
    this.add(this.lawn);
  }

  /** `low` ile `high` arasında görünenleri çizer. */
  draw(clock: number, low: number, high: number, simple: boolean) {
    const { props, place } = this;
    this.lawn.visible = low < 1;
    if (low < 6) {
      for (const { name, matrix } of this.spots) props.put(name, matrix);
      for (const [name, from, way] of CARS) {
        const x = ((from + clock * 3.2) % WAY) - WAY / 2;
        props.put(name, place.makeRotationY((way * Math.PI) / 2).setPosition(x * way, -0.05, 5.4 + way * 0.75));
      }
    }
    for (let i = Math.max(5, Math.floor(low / CLOUD_STEP)); i * CLOUD_STEP < high; i++) {
      if (simple && i % 2) continue;
      const [a, b] = [noise(i, 12.9898), noise(i, 78.233)];
      const x = ((a * 36 + clock * (0.25 + b * 0.3)) % 36) - 18;
      const size = 0.8 + b * 0.9;
      props.put("cloud", place.makeScale(size, size, size).setPosition(x, i * CLOUD_STEP, -6.5 - b * 9));
    }
    for (let i = Math.max(1, Math.floor(low / BALLOON_STEP)); i * BALLOON_STEP < high; i++) {
      const [a, b] = [noise(i, 4.1414), noise(i, 9.7531)];
      // Kulenin bir sağından bir solundan süzülür.
      const x = (i % 2 ? 1 : -1) * (3.6 + a * 1.6 + Math.sin(clock * 0.3 + i) * 0.7);
      props.put(`balloon${i % BALLOONS.length}`, place.makeRotationY(clock * 0.2 + i).setPosition(x, i * BALLOON_STEP + b * 3 + Math.sin(clock * 0.8 + i * 2) * 0.35, -5 - b * 2));
    }
  }
}
