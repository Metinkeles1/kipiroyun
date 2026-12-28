import { BoxGeometry, Color, InstancedMesh, MeshBasicMaterial, Object3D, type Scene } from "three";

const COUNT = 220;
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; size: number; life: number; span: number; fall: number };

/** Uçuşan parçacıklar; hepsi tek çizim komutuyla çizilir. */
export class Effects {
  private readonly mesh = new InstancedMesh(new BoxGeometry(1, 1, 0.35), new MeshBasicMaterial(), COUNT);
  private readonly bits: Bit[] = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, size: 0, life: 0, span: 1, fall: 0 }));
  private readonly dummy = new Object3D();
  private readonly calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private next = 0;

  constructor(scene: Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.count = COUNT;
    const color = new Color("#ffffff");
    for (let i = 0; i < COUNT; i++) this.mesh.setColorAt(i, color);
    scene.add(this.mesh);
  }

  private add(color: string, bit: Omit<Bit, "span" | "spin">) {
    if (this.calm.matches) return;
    const i = this.next++ % COUNT;
    this.bits[i] = { ...bit, span: bit.life, spin: (Math.random() - 0.5) * 14 };
    this.mesh.setColorAt(i, new Color(color));
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** Bir noktadan her yana saçılır. */
  burst({ x, y, z }: { x: number; y: number; z: number }, colors: readonly string[], count: number, power = 3, size = 0.1) {
    for (let i = 0; i < count; i++) {
      const [angle, up] = [Math.random() * Math.PI * 2, Math.random() * 1.4 - 0.4];
      const speed = power * (0.4 + Math.random() * 0.6);
      this.add(colors[i % colors.length], { x, y, z, vx: Math.cos(angle) * speed, vy: up * speed, vz: Math.sin(angle) * speed, size: size * (0.6 + Math.random() * 0.8), life: 0.5 + Math.random() * 0.5, fall: 7 });
    }
  }

  /** Yukarıdan yağan kâğıtlar; `wide` genişliğe, `z` çevresine dağılır. */
  confetti(colors: readonly string[], count: number, wide: number, high: number, z: number) {
    for (let i = 0; i < count; i++) {
      this.add(colors[i % colors.length], { x: (Math.random() - 0.5) * wide, y: high + Math.random() * 2, z: z + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 1.4, vy: -1.4 - Math.random(), vz: 0, size: 0.13, life: 1.6 + Math.random(), fall: 0.6 });
    }
  }

  /** Hızlı bir şeyin arkasında kalan iz */
  trail({ x, y, z }: { x: number; y: number; z: number }, color: string, size: number) {
    this.add(color, { x, y, z, vx: 0, vy: 0, vz: 0, size, life: 0.3, fall: 0 });
  }

  update(seconds: number) {
    const { dummy, mesh } = this;
    this.bits.forEach((bit, i) => {
      if (bit.life > 0) {
        bit.life -= seconds;
        bit.vy -= bit.fall * seconds;
        bit.x += bit.vx * seconds;
        bit.y = Math.max(0.04, bit.y + bit.vy * seconds);
        bit.z += bit.vz * seconds;
      }
      const part = Math.max(0, bit.life / bit.span);
      dummy.position.set(bit.x, bit.y, bit.z);
      dummy.rotation.set(bit.life * bit.spin, bit.life * bit.spin * 0.7, 0);
      dummy.scale.setScalar(bit.size * Math.min(1, part * 2));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
