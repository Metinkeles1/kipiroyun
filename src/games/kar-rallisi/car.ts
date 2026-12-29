import { CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, SpotLight, TorusGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Beam, createHalo } from "../stage3d/Beam";
import { drawn, merged, solid } from "../stage3d/models";
import type { Paint } from "./looks";

const WHEEL = 0.37;
const AXLE = { x: 0.8, front: -1.28, back: 1.22 };

/** Üste doğru daralan yuvarlak kutu */
function shell(w: number, h: number, l: number, r: number, top: { w: number; front: number; back: number }) {
  const geometry = new RoundedBoxGeometry(w, h, l, 3, r);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const t = Math.max(0, Math.min(1, position.getY(i) / h + 0.5));
    const z = position.getZ(i);
    position.setX(i, position.getX(i) * (1 + (top.w - 1) * t));
    position.setZ(i, z * (1 + ((z < 0 ? top.front : top.back) - 1) * t));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Ralli arabası; burnu -z yönüne bakar. */
export class RallyCar extends Group {
  readonly wheels: Group[] = [];
  /** Yaylanan üst gövde */
  readonly body = new Group();
  readonly spot = new SpotLight("#fff1cf", 0, 60, 0.5, 0.7, 1.1);
  private readonly paint = new MeshStandardMaterial({ roughness: 0.24, metalness: 0.12, envMapIntensity: 1.25 });
  private readonly stripe = new MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 1 });
  private readonly rim = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 });
  private readonly tail = new MeshStandardMaterial({ color: "#c4121c", emissive: "#ff1a22", emissiveIntensity: 0.5, roughness: 0.3 });
  private readonly beams: Beam[] = [];
  private readonly glows = [createHalo(1.5, "#ff3a30"), createHalo(1.5, "#ff3a30")];

  constructor() {
    super();
    const glass = new MeshStandardMaterial({ color: "#152238", roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 });
    const dark = new MeshStandardMaterial({ color: "#20242f", roughness: 0.8 });
    const tyre = new MeshStandardMaterial({ color: "#191b20", roughness: 0.97, envMapIntensity: 0.3 });
    const lamp = new MeshStandardMaterial({ color: "#fff6d8", emissive: "#fff0c0", emissiveIntensity: 0.8, roughness: 0.2 });
    const flap = new MeshLambertMaterial({ color: "#20242f", side: DoubleSide });
    const parts = new Group();
    const put = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
      const part = solid(geometry, material, x, y, z);
      parts.add(part);
      return part;
    };
    put(shell(1.72, 0.5, 3.9, 0.17, { w: 0.95, front: 0.97, back: 0.98 }), this.paint, 0, 0.62, 0);
    // Kaput ve bagaj omuzları
    put(shell(1.56, 0.2, 1.35, 0.09, { w: 0.9, front: 0.86, back: 1 }), this.paint, 0, 0.9, -1.12);
    put(shell(1.6, 0.26, 1.0, 0.1, { w: 0.92, front: 1, back: 0.92 }), this.paint, 0, 0.92, 1.4);
    put(shell(1.5, 0.52, 2.1, 0.13, { w: 0.82, front: 0.52, back: 0.78 }), glass, 0, 1.17, 0.42);
    put(shell(1.3, 0.12, 1.42, 0.06, { w: 0.94, front: 0.94, back: 0.96 }), this.paint, 0, 1.45, 0.46);
    for (const side of [-1, 1]) {
      const pillar = put(new RoundedBoxGeometry(0.13, 0.6, 0.2, 2, 0.05), this.paint, side * 0.66, 1.18, 1.27);
      pillar.rotation.set(-0.42, 0, side * 0.24);
      const front = put(new RoundedBoxGeometry(0.07, 0.68, 0.08, 2, 0.03), this.paint, side * 0.66, 1.18, -0.37);
      front.rotation.set(0.72, 0, side * 0.2);
      put(new RoundedBoxGeometry(0.06, 0.48, 0.1, 2, 0.03), this.paint, side * 0.685, 1.17, 0.45).rotation.z = side * 0.26;
      for (const z of [AXLE.front, AXLE.back]) {
        // Çamurluk ve tekerlek boşluğu
        put(new CylinderGeometry(0.5, 0.5, 0.34, 22, 1, false, -Math.PI / 2, Math.PI), this.paint, side * 0.76, 0.42, z).rotation.set(0, 0, Math.PI / 2);
        put(new CylinderGeometry(0.43, 0.43, 0.24, 20), dark, side * 0.72, 0.41, z).rotation.z = Math.PI / 2;
      }
      put(new PlaneGeometry(0.28, 0.26), flap, side * 0.8, 0.27, 1.72);
      put(new RoundedBoxGeometry(0.4, 0.17, 0.1, 2, 0.05), this.tail, side * 0.58, 0.83, 1.92);
      put(new RoundedBoxGeometry(0.36, 0.17, 0.12, 2, 0.05), lamp, side * 0.56, 0.72, -1.93);
      put(new RoundedBoxGeometry(0.16, 0.13, 0.2, 2, 0.05), this.paint, side * 0.92, 1.05, -0.35);
      put(new RoundedBoxGeometry(0.07, 0.26, 0.24, 2, 0.02), dark, side * 0.52, 1.24, 1.74);
      put(new RoundedBoxGeometry(0.05, 0.24, 0.46, 2, 0.02), this.paint, side * 0.8, 1.43, 1.8);
      // Üstten geçen iki şerit
      put(new RoundedBoxGeometry(0.17, 0.02, 1.2, 1, 0.01), this.stripe, side * 0.17, 1.515, 0.46);
      put(new RoundedBoxGeometry(0.17, 0.03, 1.1, 1, 0.01), this.stripe, side * 0.17, 1.0, -1.12);
      put(new RoundedBoxGeometry(0.17, 0.03, 0.34, 1, 0.01), this.stripe, side * 0.17, 1.05, 1.62);
      put(new RoundedBoxGeometry(0.02, 0.13, 2.3, 1, 0.01), this.stripe, side * 0.858, 0.6, -0.03);
      put(new CylinderGeometry(0.05, 0.05, 0.14, 10), dark, side * 0.36, 0.36, 1.98).rotation.x = Math.PI / 2;
    }
    put(new RoundedBoxGeometry(1.6, 0.05, 0.4, 2, 0.02), this.paint, 0, 1.4, 1.8);
    put(new RoundedBoxGeometry(1.58, 0.2, 0.2, 3, 0.07), dark, 0, 0.45, 1.93);
    put(new RoundedBoxGeometry(1.58, 0.2, 0.2, 3, 0.07), dark, 0, 0.45, -1.93);
    put(new RoundedBoxGeometry(0.42, 0.1, 0.4, 2, 0.04), dark, 0, 1.54, 0.05);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) {
      put(new CylinderGeometry(0.115, 0.1, 0.1, 16), dark, x, 0.98, -1.86).rotation.x = Math.PI / 2;
      put(new CylinderGeometry(0.095, 0.095, 0.11, 16), lamp, x, 0.98, -1.87).rotation.x = Math.PI / 2;
    }
    const plate = new Mesh(new PlaneGeometry(0.56, 0.16), new MeshStandardMaterial({ roughness: 0.5, map: drawn(224, 64, (ctx) => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 224, 64);
      ctx.fillStyle = "#1f4fd0";
      ctx.fillRect(0, 0, 26, 64);
      ctx.fillStyle = "#1c2140";
      ctx.font = "800 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("KIPIR 07", 126, 34, 180);
    }) }));
    plate.position.set(0, 0.68, 1.965);
    this.body.add(merged(parts), plate);
    this.add(this.body);

    for (const z of [AXLE.front, AXLE.back]) {
      for (const side of [-1, 1]) {
        const wheel = new Group();
        const spin = new Group();
        const pieces = new Group();
        const tyreMesh = solid(new CylinderGeometry(WHEEL, WHEEL, 0.27, 24), tyre);
        const rim = solid(new CylinderGeometry(WHEEL * 0.6, WHEEL * 0.6, 0.285, 18), this.rim);
        pieces.add(tyreMesh, rim, solid(new TorusGeometry(WHEEL * 0.93, 0.045, 6, 24).rotateX(Math.PI / 2).translate(0, side * 0.12, 0), tyre));
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2;
          pieces.add(solid(new CylinderGeometry(0.05, 0.05, 0.3, 8).translate(Math.cos(angle) * 0.14, 0, Math.sin(angle) * 0.14), dark));
        }
        pieces.rotation.z = -Math.PI / 2;
        const holder = new Group();
        holder.add(pieces);
        spin.add(merged(holder));
        wheel.add(spin);
        wheel.position.set(side * AXLE.x, WHEEL, z);
        this.wheels.push(wheel);
        this.add(wheel);
      }
    }

    // Farlar: havada görünen hüzme, karda gerçek ışık
    for (const side of [-1, 1]) {
      const beam = new Beam(new Vector3(side * 0.5, 0.8, -1.95), new Vector3(side * 2.2, 0.1, -17), 2.6, 1.7, 0.8);
      this.beams.push(beam);
      this.body.add(beam);
    }
    this.glows.forEach((glow, i) => {
      glow.position.set(i ? 0.58 : -0.58, 0.83, 2.02);
      this.body.add(glow);
    });
    this.spot.position.set(0, 1.5, -1.6);
    this.spot.target.position.set(0, -1.2, -22);
    this.add(this.spot, this.spot.target);
  }

  dress({ body, stripe, rim }: Paint) {
    this.paint.color.set(body);
    // Karın yansıttığı ışık, güneşi arkasına alan gövdeyi biraz aydınlatır.
    this.paint.emissive.set(body).multiplyScalar(0.14);
    this.stripe.color.set(stripe);
    this.rim.color.set(rim);
  }

  /** Farların ve arka lambaların gücü; brake fren lambasını yakar. */
  shine(night: number, brake: number) {
    for (const beam of this.beams) beam.power = night;
    this.spot.intensity = night * 95;
    this.tail.emissiveIntensity = 0.5 + night * 1.2 + brake * 2;
    for (const glow of this.glows) (glow.material as MeshBasicMaterial).opacity = Math.min(1, night * 0.7 + brake * 0.5);
  }

  hideBeams() {
    for (const beam of this.beams) beam.visible = false;
  }

  roll(distance: number, steer: number) {
    this.wheels.forEach((wheel, i) => {
      wheel.children[0].rotation.x -= distance / WHEEL;
      if (i < 2) wheel.rotation.y = -steer * 0.5;
    });
  }
}
