import { AdditiveBlending, BufferAttribute, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, RingGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry } from "three";
import { dyed } from "../stage3d/models";
import { joined } from "../stage3d/props/plants";

/** Kırdaki kaya, saman ve karlı dağ */
export const createRock = () => joined([dyed(new IcosahedronGeometry(0.46, 0).scale(1, 0.72, 1).translate(0, 0.24, 0), "#b5aa9a"), dyed(new IcosahedronGeometry(0.27, 0).translate(0.45, 0.14, 0.15), "#a0958a")]);
export const createHay = () => joined([dyed(new CylinderGeometry(0.42, 0.42, 0.62, 16).rotateZ(Math.PI / 2).translate(0, 0.42, 0), "#f2c64a"), dyed(new CylinderGeometry(0.3, 0.3, 0.64, 16).rotateZ(Math.PI / 2).translate(0, 0.42, 0), "#d9a52f")]);
export const createPeak = () => joined([
  dyed(new ConeGeometry(1.25, 2.1, 7).translate(0, 1.05, 0), "#8f9bb0"), dyed(new ConeGeometry(0.54, 0.9, 7).translate(0, 1.67, 0), "#ffffff"),
  dyed(new ConeGeometry(0.7, 1.15, 6).rotateY(0.5).translate(0.62, 0.57, 0.45), "#a5b0c2"), dyed(new ConeGeometry(0.28, 0.46, 6).rotateY(0.5).translate(0.62, 0.93, 0.45), "#ffffff"),
]);

export function createSimit() {
  const seeds = Array.from({ length: 16 }, (_, i) => {
    const [a, lift] = [(i / 16) * Math.PI * 2, (i % 3) * 0.05 - 0.05];
    return dyed(new SphereGeometry(0.035, 5, 4).translate(Math.cos(a) * 0.4, Math.sin(a) * 0.4 + lift, i % 2 ? 0.14 : -0.14), "#fff0c4");
  });
  return joined([dyed(new TorusGeometry(0.4, 0.15, 10, 24), "#e08a2c"), ...seeds]);
}

/** Yolu gösteren yeşil ok; yere paralel durur, ucu +z yönüdür. */
export function createPointer() {
  const outline = (grow: number) => {
    const shape = new Shape();
    const points = [[0, 1.05 + grow * 1.5], [0.72 + grow * 1.6, 0.18 - grow * 0.6], [0.28 + grow, 0.18 - grow * 0.6], [0.28 + grow, -0.62 - grow], [-0.28 - grow, -0.62 - grow], [-0.28 - grow, 0.18 - grow * 0.6], [-0.72 - grow * 1.6, 0.18 - grow * 0.6]];
    points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    return new ShapeGeometry(shape).rotateX(Math.PI / 2);
  };
  const pointer = new Group();
  const back = new Mesh(outline(0.13), new MeshBasicMaterial({ color: "#ffffff", side: DoubleSide }));
  const front = new Mesh(outline(0), new MeshBasicMaterial({ color: "#1fc04b", side: DoubleSide }));
  front.position.y = 0.03;
  pointer.add(back, front);
  return pointer;
}

/** Hedef ilin üstündeki ışık sütunu ve yerde açılan halka */
export class Beacon extends Group {
  private readonly pillar: Mesh<CylinderGeometry, MeshBasicMaterial>;
  private readonly wave = new Mesh(new RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#2fe05f", transparent: true, depthWrite: false }));

  constructor() {
    super();
    const shape = new CylinderGeometry(1.75, 1.75, 9, 32, 1, true).translate(0, 4.5, 0);
    const { position } = shape.attributes;
    // Işık yukarıda kaybolur.
    shape.setAttribute("color", new BufferAttribute(Float32Array.from({ length: position.count * 4 }, (_, i) => (i % 4 < 3 ? 1 : position.getY(Math.floor(i / 4)) > 1 ? 0 : 1)), 4));
    this.pillar = new Mesh(shape, new MeshBasicMaterial({ color: "#58ff86", transparent: true, opacity: 0.5, vertexColors: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
    this.wave.position.y = 0.09;
    this.add(this.pillar, this.wave);
  }

  update(clock: number, calm: boolean) {
    const part = calm ? 0.5 : (clock * 0.8) % 1;
    this.wave.scale.setScalar(1.4 + part * 1.5);
    this.wave.material.opacity = calm ? 0.9 : 1 - part;
    this.pillar.material.opacity = 0.42 + (calm ? 0 : Math.sin(clock * 4) * 0.1);
  }
}
