import { DynamicDrawUsage, Group, InstancedMesh, MeshStandardMaterial, type BufferGeometry, type Material, type Matrix4 } from "three";

/** Hazır modellerin ortak boyası: renk noktalardan gelir. */
export const propPaint = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.4 });

/** Çok sayıda modeli az komutla çizer: aynı adlı modeller tek seferde çizilir. Her karede `begin`, `put`, `done` çağrılır. */
export class PropField<Name extends string> extends Group {
  private readonly shapes: ReadonlyMap<Name, BufferGeometry>;
  private readonly paint: Material;
  private readonly lots = new Map<Name, InstancedMesh>();

  constructor(shapes: ReadonlyMap<Name, BufferGeometry>, paint: Material) {
    super();
    this.shapes = shapes;
    this.paint = paint;
  }

  begin() {
    for (const lot of this.lots.values()) lot.count = 0;
  }

  put(name: Name, matrix: Matrix4) {
    let lot = this.lots.get(name);
    if (!lot || lot.count === lot.instanceMatrix.count) lot = this.widen(name, lot);
    lot.setMatrixAt(lot.count++, matrix);
  }

  /** Yer kalmayınca iki kat yer açar. */
  private widen(name: Name, old?: InstancedMesh) {
    const lot = new InstancedMesh(this.shapes.get(name)!, this.paint, old ? old.count * 2 : 16);
    lot.instanceMatrix.setUsage(DynamicDrawUsage);
    lot.castShadow = lot.receiveShadow = true;
    // Görünmeyenleri oyun kendisi ayıklar.
    lot.frustumCulled = false;
    lot.count = 0;
    if (old) {
      lot.instanceMatrix.array.set(old.instanceMatrix.array);
      lot.count = old.count;
      this.remove(old);
      old.dispose();
    }
    this.lots.set(name, lot);
    this.add(lot);
    return lot;
  }

  done() {
    for (const lot of this.lots.values()) {
      lot.visible = lot.count > 0;
      lot.instanceMatrix.needsUpdate = true;
    }
  }
}
