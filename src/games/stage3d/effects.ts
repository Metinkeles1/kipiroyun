import { BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, RingGeometry, Vector3, type Camera, type Scene } from "three";

const COUNT = 220;
/** İzin en çok kaç noktası olduğu ve bir noktanın ömrü */
const TRAIL = 24;
const TRAIL_SECONDS = 0.32;
const RING_SECONDS = 0.38;
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; size: number; life: number; span: number; fall: number };

/** Uçuşan parçacıklar, top izi ve çarpma halkaları. Parçacıkların hepsi tek çizim komutuyla çizilir. */
export class Effects {
  private readonly mesh = new InstancedMesh(new BoxGeometry(1, 1, 0.35), new MeshBasicMaterial(), COUNT);
  private readonly bits: Bit[] = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, size: 0, life: 0, span: 1, fall: 0 }));
  private readonly dummy = new Object3D();
  private readonly calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private next = 0;
  private readonly ribbon = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false }));
  private trailed: { at: Vector3; age: number; size: number }[] = [];
  private readonly rings = Array.from({ length: 3 }, () => ({ mesh: new Mesh(new RingGeometry(0.8, 1, 36), new MeshBasicMaterial({ transparent: true, depthWrite: false })), age: 9, size: 1 }));

  constructor(scene: Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.count = COUNT;
    const color = new Color("#ffffff");
    for (let i = 0; i < COUNT; i++) this.mesh.setColorAt(i, color);
    this.ribbon.geometry.setAttribute("position", new BufferAttribute(new Float32Array(TRAIL * 6), 3));
    this.ribbon.geometry.setIndex(Array.from({ length: TRAIL - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    this.ribbon.frustumCulled = false;
    scene.add(this.mesh, this.ribbon, ...this.rings.map(({ mesh }) => mesh));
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

  /** Hızlı bir şeyin arkasında kalan, ucuna doğru incelen iz; uçuş boyunca her karede çağrılır. */
  trail(at: { x: number; y: number; z: number }, color: string, size: number) {
    if (this.calm.matches) return;
    this.ribbon.material.color.set(color);
    this.trailed.unshift({ at: new Vector3(at.x, at.y, at.z), age: 0, size });
    this.trailed.length = Math.min(this.trailed.length, TRAIL);
  }

  /** Çarpma anında açılıp kaybolan halka */
  ring({ x, y, z }: { x: number; y: number; z: number }, color: string, size = 1) {
    if (this.calm.matches) return;
    const ring = this.rings.reduce((oldest, item) => (item.age > oldest.age ? item : oldest));
    Object.assign(ring, { age: 0, size });
    ring.mesh.position.set(x, y, z);
    ring.mesh.material.color.set(color);
  }

  private drawTrail(seconds: number, camera: Camera) {
    for (const point of this.trailed) point.age += seconds;
    this.trailed = this.trailed.filter(({ age }) => age < TRAIL_SECONDS);
    const { trailed, ribbon } = this;
    ribbon.visible = trailed.length > 1;
    if (!ribbon.visible) return;
    const places = ribbon.geometry.attributes.position as BufferAttribute;
    trailed.forEach(({ at, age, size }, i) => {
      const along = trailed[Math.max(0, i - 1)].at.clone().sub(trailed[Math.min(trailed.length - 1, i + 1)].at);
      // Başı da incedir, uçan şeyin önünü kapatmaz.
      const wide = Math.min(1, age / 0.07) * (1 - age / TRAIL_SECONDS);
      const side = along.cross(camera.position.clone().sub(at)).normalize().multiplyScalar(size * wide);
      places.setXYZ(i * 2, at.x + side.x, at.y + side.y, at.z + side.z);
      places.setXYZ(i * 2 + 1, at.x - side.x, at.y - side.y, at.z - side.z);
    });
    places.needsUpdate = true;
    ribbon.geometry.setDrawRange(0, (trailed.length - 1) * 6);
  }

  update(seconds: number, camera: Camera) {
    this.drawTrail(seconds, camera);
    for (const ring of this.rings) {
      ring.age += seconds;
      const part = ring.age / RING_SECONDS;
      ring.mesh.visible = part < 1;
      ring.mesh.quaternion.copy(camera.quaternion);
      // Hızla açılır, yavaşlayarak silinir.
      ring.mesh.scale.setScalar(ring.size * (0.25 + 0.75 * (1 - (1 - Math.min(1, part)) ** 3)));
      ring.mesh.material.opacity = 0.9 * (1 - part) ** 1.5;
    }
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
