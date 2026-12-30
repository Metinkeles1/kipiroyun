import { BackSide, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";
import { block, dyed, orb } from "../stage3d/models";
import { ink, toon } from "../stage3d/toon";
import type { Look } from "./looks";

/** Deliğin yeri ve yarıçapı (x, z, yarıçap); zemin burada çizilmez. */
export type Cut = { value: Vector3 };
export const DEPTH = 9;

/** Zemin boyasına deliği açar. */
export function cutGround<Paint extends Material>(paint: Paint, cut: Cut) {
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.cut = cut;
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec2 vFlat;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvFlat = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform vec3 cut;\nvarying vec2 vFlat;\nvoid main() {\nif (distance(vFlat, cut.xy) < cut.z) discard;");
  };
  paint.customProgramCacheKey = () => "cut";
  return paint;
}

const RING_PARTS = 72;

/** Obur: yerde gezen, gözlü bir ağız. Yarıçapı 1 birimdir, oyun ölçeğini verir. */
export class Mouth extends Group {
  private readonly lip = toon({ vertexColors: true });
  private readonly well = new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false });
  private readonly throat: Mesh<CylinderGeometry, MeshBasicMaterial>;
  private readonly ring: Mesh<TorusGeometry>;
  private readonly meter: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly eyes: { ball: Group; pupil: Group }[];
  private readonly face = new Group();
  private readonly gaze = new Vector3();
  private blink = 2;
  private gulp = 0;

  constructor() {
    super();
    this.throat = new Mesh(new CylinderGeometry(1, 0.9, 1, 48, 6, false), this.well);
    this.throat.position.y = -0.5;
    this.ring = new Mesh(new TorusGeometry(1.05, 0.1, 10, 60).rotateX(Math.PI / 2), this.lip);
    this.ring.castShadow = true;
    const line = new Mesh(this.ring.geometry, ink(0.028));

    const flat = (color: string, opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, side: DoubleSide, depthWrite: false });
    const back = new Mesh(new RingGeometry(1.24, 1.42, RING_PARTS), flat("#1d2350", 0.35));
    this.meter = new Mesh(new RingGeometry(1.265, 1.395, RING_PARTS), flat("#ffd33d", 1));
    for (const [mesh, y] of [[back, 0.05], [this.meter, 0.06]] as const) {
      // Tepeden başlar, saat yönünde dolar.
      mesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      mesh.scale.y = -1;
      mesh.position.y = y;
    }

    const white = toon({ color: "#ffffff" });
    const black = toon({ color: "#1d1a35" });
    this.eyes = [-1, 1].map((side) => {
      const ball = new Group();
      const pupil = new Group();
      const eye = orb(white, 0.27);
      const edge = new Mesh(new SphereGeometry(0.27, 20, 14), ink(0.028));
      const dot = orb(black, 0.15);
      dot.scale.z = 0.5;
      const spark = orb(white, 0.05, 0.055, 0.065, 0.075);
      pupil.add(dot, spark);
      ball.add(eye, edge, pupil);
      ball.position.set(side * 0.33, 0.34, -1.06);
      return { ball, pupil };
    });
    for (const side of [-1, 1]) this.face.add(block(white, 0.17, 0.2, 0.07, side * 0.12, -0.05, -0.93));
    this.face.add(...this.eyes.map(({ ball }) => ball));
    this.add(this.throat, this.ring, line, back, this.meter, this.face);
  }

  dress({ lip, dots, inside, deep }: Look) {
    // Dudakta şerit şerit ikinci renk vardır.
    const [main, second] = [new Color(lip), new Color(dots)];
    dyed(this.ring.geometry, (x, _y, z) => (Math.sin(Math.atan2(z, x) * 12) > 0.45 ? second : main));
    const [top, bottom] = [new Color(inside), new Color(deep)];
    dyed(this.throat.geometry, (_x, y) => top.clone().lerp(bottom, Math.min(1, (0.5 - y) * 3.2)));
    (this.throat.geometry.attributes.color as Float32BufferAttribute).needsUpdate = true;
  }

  /** Lokma yutunca dudak bir an büzülür. */
  chew(strength: number) {
    this.gulp = Math.min(1, Math.max(this.gulp, strength));
  }

  update(seconds: number, clock: number, at: { x: number; z: number; vx: number; vz: number; radius: number }, growth: number, camera: Vector3) {
    this.position.set(at.x, 0, at.z);
    this.gulp *= Math.exp(-seconds * 9);
    const wide = at.radius * (1 + Math.sin(clock * 34) * this.gulp * 0.06);
    this.scale.setScalar(wide);
    this.throat.scale.y = DEPTH / wide;
    this.throat.position.y = -DEPTH / wide / 2 + 0.02;
    this.meter.geometry.setDrawRange(0, Math.round(RING_PARTS * growth) * 6);

    // Gözler gidilen yöne bakar, arada kırpar.
    this.gaze.lerp(new Vector3(at.vx, 0, at.vz).multiplyScalar(0.13).clampLength(0, 1), 1 - Math.exp(-seconds * 8));
    this.blink -= seconds;
    if (this.blink < -0.14) this.blink = 1.6 + Math.random() * 2.6;
    const open = this.blink < 0 ? 0.12 : 1 + this.gulp * 0.12;
    this.eyes.forEach(({ ball, pupil }, i) => {
      ball.lookAt(camera);
      ball.scale.set(1, open, 1);
      pupil.position.set(this.gaze.x * 0.11, -this.gaze.z * 0.11, 0.215);
      ball.position.y = 0.34 + Math.sin(clock * 3.2 + i * 0.7) * 0.015 + this.gulp * 0.07;
    });
  }
}
