import { AdditiveBlending, CircleGeometry, Color, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, Shape, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MODELS, type ModelName } from "../stage3d/props/catalog";
import type { Models } from "../stage3d/props/load";
import { propPaint } from "../stage3d/props/PropField";
import { drawn } from "../stage3d/models";
import { cutGround, type Cut } from "./mouth";
import { HALF, TILE, type Thing, type Tile, type Yard } from "./rules";

/** Karoların kaldırım yüksekliği; oyunda yer 0'dır. */
const CURB = 0.2;

const ROOFS: Partial<Record<ModelName, string>> = { houseA: "#d9603f", houseB: "#3f9fa3", houseC: "#e3a02f", houseD: "#b84d4a", houseE: "#4a86d8", houseF: "#d2703a", houseG: "#3f9a70", houseH: "#8566c4" };

/** Oyun yukarıdan görünür: evlerin gri çatılarını ayrı ayrı boyar. */
export function paintRoofs(models: Models) {
  for (const [name, roof] of Object.entries(ROOFS) as [ModelName, string][]) {
    const { position, normal, color } = models.get(name)!.attributes;
    const tall = MODELS[name].size[1];
    const paint = new Color(roof);
    for (let i = 0; i < color.count; i++) {
      const [r, g, b] = [color.getX(i), color.getY(i), color.getZ(i)];
      const grey = Math.max(r, g, b) - Math.min(r, g, b) < 0.16;
      if (!grey || normal.getY(i) < 0.9 || position.getY(i) < tall * 0.55) continue;
      // Duvarın üstü çatıdan açık kalır.
      const shade = position.getY(i) > tall - 0.05 ? 1.15 : 0.95;
      color.setXYZ(i, paint.r * shade, paint.g * shade, paint.b * shade);
    }
  }
}

function slab(half: number, radius: number, thick: number) {
  const shape = new Shape();
  const edge = half - radius;
  shape.absarc(edge, edge, radius, 0, Math.PI / 2);
  shape.absarc(-edge, edge, radius, Math.PI / 2, Math.PI);
  shape.absarc(-edge, -edge, radius, Math.PI, Math.PI * 1.5);
  shape.absarc(edge, -edge, radius, Math.PI * 1.5, Math.PI * 2);
  return new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
}

/** Adaların kaldırım renkleri */
const PAVING: Record<Exclude<Yard, "park">, string> = { flats: "#d8b98c", cafe: "#e08f6c", bazaar: "#e8b551", furniture: "#bd8455", parking: "#7583a6" };

/** Mahallenin zemini: denizin ortasında kumlu, çimenli bir ada; üstünde yollar ve park. */
export class Town extends Group {
  private readonly models: Models;
  private streets: Mesh<BufferGeometry>;
  private readonly sea: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly glow = new InstancedMesh(new CircleGeometry(2.3, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, color: "#ffcf7a" }), 32);

  constructor(models: Models, cut: Cut) {
    super();
    this.models = models;
    const grassy = drawn(256, 256, (ctx) => {
      ctx.fillStyle = "#71c04c";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 3 ? "rgb(104 190 74 / 0.55)" : "rgb(170 230 110 / 0.5)";
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4 + Math.random() * 5);
      }
    });
    const flat = (geometry: BufferGeometry, color: string, y: number) => {
      const mesh = new Mesh(geometry, cutGround(new MeshLambertMaterial({ color }), cut));
      mesh.position.y = y;
      mesh.receiveShadow = true;
      return mesh;
    };
    this.sea = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), cutGround(new MeshStandardMaterial({ color: "#2fb4e0", roughness: 0.35 }), cut));
    this.sea.position.y = -1.1;
    const lawn = new Mesh(new PlaneGeometry(TILE * 3, TILE * 3).rotateX(-Math.PI / 2), cutGround(new MeshLambertMaterial({ map: grassy }), cut));
    lawn.receiveShadow = true;
    this.streets = new Mesh<BufferGeometry>(undefined, cutGround(propPaint(), cut));
    this.streets.position.y = -CURB;
    this.streets.receiveShadow = true;
    this.glow.material.map = drawn(64, 64, (ctx) => {
      const light = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      light.addColorStop(0, "#ffffff");
      light.addColorStop(1, "#000000");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 64, 64);
    });
    this.glow.frustumCulled = false;
    this.add(this.sea, flat(slab(HALF + 4.4, 5, 0.6), "#8fe3ee", -1.62), flat(slab(HALF + 3.4, 4.4, 1), "#eec27a", -1.25), flat(slab(HALF + 1.7, 3, 0.4), "#74c04c", -0.47), this.streets, lawn, this.glow);
  }

  /** Yeni mahallenin yollarını döşer. */
  lay(tiles: readonly Tile[]) {
    const matrix = new Matrix4();
    const parts = tiles.filter(({ name }) => name !== "grass").map(({ name, x, z, turn, yard }) => {
      const part = this.models.get(name as ModelName)!.clone().applyMatrix4(matrix.makeRotationY(turn).setPosition(x, 0, z));
      if (!yard || yard === "park") return part;
      // Karolar dama gibi bir açık bir koyudur, kenar çizgisi görünür kalır.
      const { color } = part.attributes;
      const paving = new Color(PAVING[yard]).multiplyScalar((x + z) % (TILE * 2) ? 1 : 0.9);
      const light = Math.max(...color.array);
      for (let i = 0; i < color.count; i++) {
        const shade = color.getX(i) / light;
        color.setXYZ(i, paving.r * shade, paving.g * shade, paving.b * shade);
      }
      return part;
    });
    this.streets.geometry.dispose();
    this.streets.geometry = mergeGeometries(parts);
  }

  /** Ayaktaki sokak lambaları gece yere ışık düşürür. */
  shine(things: readonly Thing[], lamps: number) {
    this.glow.visible = lamps > 0.05;
    if (!this.glow.visible) return;
    this.glow.material.opacity = lamps * 0.6;
    const matrix = new Matrix4();
    this.glow.count = 0;
    for (const { name, fall, x, z } of things) {
      if (name === "streetlight" && fall < 0 && this.glow.count < 32) this.glow.setMatrixAt(this.glow.count++, matrix.setPosition(new Vector3(x, 0.05, z)));
    }
    this.glow.instanceMatrix.needsUpdate = true;
  }

  /** Deniz havanın rengini alır. */
  tint(sky: Color, part: number) {
    this.sea.material.color.set("#23b0e6").lerp(sky, 0.25).multiplyScalar(part);
  }
}
