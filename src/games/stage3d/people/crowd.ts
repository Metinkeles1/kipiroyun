import { Frustum, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Object3D, Sphere, type BufferGeometry, type Camera } from "three";
import { Person, frameOf } from "./Person";
import type { Look } from "./body";
import { sample } from "./frames";
import { cheer, wave } from "./poses";

export type Seat = { x: number; y: number; z: number; turn: number };
/** Oturan, kollarını kaldıran ve el sallayan hâl */
const [SITTING, CHEERING, WAVING] = [0, 1, 2];
type Fan = Seat & { look: number; joy: number };

/** Oturan seyirciler: her görünüş üç hâlde bir kez hazırlanır, yalnızca ekranda görünen kopyaları çizilir. */
export class Crowd extends Group {
  private readonly meshes: InstancedMesh[][];
  private readonly fans: Fan[];
  private readonly dummy = new Object3D();
  private readonly view = new Frustum();
  private readonly around = new Sphere();
  private clock = 0;
  private joy = 0;

  /** `tint` kalabalığı soldurur; göz öndeki oyuncuda kalır. */
  constructor(seats: Seat[], looks: readonly Look[], { size = 1, tint = "#ffffff" } = {}) {
    super();
    this.dummy.scale.setScalar(size);
    const used = looks.map(() => 0);
    this.fans = seats.map((seat) => {
      const look = Math.floor(Math.random() * looks.length);
      used[look]++;
      return { ...seat, look, joy: Math.random() };
    });
    this.meshes = looks.map((look, i) => {
      const person = new Person(look, 0.22);
      const states: BufferGeometry[] = [sample(i % 2 ? "sit" : "sitTalk", i * 0.4), frameOf(cheer), frameOf(wave)].map((frame) => person.bake(frame));
      person.dispose();
      const material = new MeshLambertMaterial({ vertexColors: true, color: tint });
      return states.map((geometry) => {
        const mesh = new InstancedMesh(geometry, material, Math.max(1, used[i]));
        mesh.frustumCulled = false;
        this.add(mesh);
        return mesh;
      });
    });
  }

  /** Herkes ayağa kalkar, sonra yavaş yavaş oturur. */
  cheer() {
    this.joy = 1.35;
  }

  update(seconds: number, camera: Camera) {
    this.clock += seconds;
    this.joy = Math.max(0, this.joy - seconds * 0.5);
    const { dummy, clock, view, around } = this;
    view.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const mesh of this.meshes.flat()) mesh.count = 0;
    this.fans.forEach((fan, i) => {
      around.center.set(fan.x, fan.y + 0.7, fan.z);
      around.radius = 1.1;
      if (!view.intersectsSphere(around)) return;
      const excited = this.joy > fan.joy * 0.9 + 0.1;
      // Sakin zamanda da arada biri kalkıp el sallar.
      const waving = Math.sin(clock * 0.45 + i * 2.7) > 0.965;
      const mood = excited ? (i % 4 === 0 ? WAVING : CHEERING) : waving ? WAVING : SITTING;
      const hop = excited ? Math.abs(Math.sin(clock * (6.5 + (i % 5) * 0.5) + i)) * 0.22 : 0;
      const sway = mood === SITTING ? Math.sin(clock * 1.3 + i * 1.7) * 0.05 : Math.sin(clock * 7 + i) * 0.09;
      dummy.position.set(fan.x, fan.y + hop, fan.z);
      dummy.rotation.set(0, fan.turn + Math.sin(i * 7.3) * 0.15, sway);
      dummy.updateMatrix();
      const mesh = this.meshes[fan.look][mood];
      mesh.setMatrixAt(mesh.count++, dummy.matrix);
    });
    for (const mesh of this.meshes.flat()) mesh.instanceMatrix.needsUpdate = true;
  }
}
