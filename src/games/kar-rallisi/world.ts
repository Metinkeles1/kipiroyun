import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, Quaternion, SphereGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { block, drawn, dyed, merged, solid } from "../stage3d/models";
import { Ice } from "./lake";
import { RAMP, halfWidth, noise, part, type Road } from "./rules";
import { SNOW_SHADE, UP, roadPaint, snowPaint, trackPaint } from "./snow";

const CHUNK = 40;
const ROWS = 16;
const STEP = CHUNK / ROWS;
const CHUNKS = 7;
/** Kar yüzeyinin enine noktaları: yola yakın sık, uzakta seyrek */
const SPREAD = [-95, -66, -48, -37, -30, -25, -21, -17.5, -14.5, -12, -10, -8.3, -7, -6, -5, 0];
const ACROSS = [...SPREAD, ...SPREAD.slice(0, -1).reverse().map((u) => -u)];
const ROAD_ACROSS = [-1, -0.6, -0.2, 0.2, 0.6, 1];
const TREES = 170;
const POLES = 44;
const MEN = 16;

function grid(columns: number, colorSize: number) {
  const geometry = new BufferGeometry();
  const count = columns * (ROWS + 1);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(count * colorSize), colorSize));
  geometry.setIndex(Array.from({ length: ROWS * (columns - 1) }, (_, i) => {
    const at = Math.floor(i / (columns - 1)) * columns + (i % (columns - 1));
    return [at, at + 1, at + columns, at + 1, at + columns + 1, at + columns];
  }).flat());
  return geometry;
}

/** Çam: üst üste etekler, her eteğin üstünde kar */
function pine(layers: number, lean: number) {
  const parts: BufferGeometry[] = [dyed(new CylinderGeometry(0.16, 0.24, 1.3, 7).translate(0, 0.6, 0), "#5a3d2b")];
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const [r, h, y] = [1.75 * (1 - t * 0.78), 1.7 - t * 0.5, 1 + i * 0.95];
    const skirt = new ConeGeometry(r, h, 11, 2);
    const snow = new ConeGeometry(r * 0.86, h * 0.82, 11, 1, true);
    for (const [geometry, amount] of [[skirt, 0.2], [snow, 0.3]] as const) {
      const { position } = geometry.attributes;
      for (let k = 0; k < position.count; k++) {
        const angle = Math.round((Math.atan2(position.getZ(k), position.getX(k)) / Math.PI) * 5.5);
        const wave = 1 + (noise(angle * 3.1 + 40, i * 5 + lean) - 0.5) * amount * 2;
        if (position.getY(k) < 0) {
          position.setXYZ(k, position.getX(k) * wave, position.getY(k) - (Math.abs(angle) % 2) * 0.13, position.getZ(k) * wave);
        }
      }
    }
    skirt.translate(lean * i * 0.03, y + h / 2, 0);
    snow.translate(lean * i * 0.03, y + h * 0.62 + 0.05, 0);
    // Eteğin altı karanlıktır (ambient occlusion).
    parts.push(dyed(skirt, (_x, height) => new Color("#0e3a33").lerp(new Color("#2f7a57"), part((height - y) / h))));
    parts.push(dyed(snow, (_x, height) => new Color("#a9c1e6").lerp(new Color("#ffffff"), part((height - y - 0.15) / (h * 0.6)))));
  }
  const whole = mergeGeometries(parts.map((geometry) => geometry.toNonIndexed()));
  whole.computeVertexNormals();
  return whole;
}

function snowman() {
  const ball = (r: number, y: number) => dyed(new SphereGeometry(r, 16, 12).translate(0, y, 0), (_x, h) => new Color("#b9cdec").lerp(new Color("#ffffff"), part((h - y) / r + 0.7)));
  const dot = (x: number, y: number, z: number, r = 0.045) => dyed(new SphereGeometry(r, 8, 6).translate(x, y, z), "#20243a");
  return mergeGeometries([
    ball(0.62, 0.5), ball(0.46, 1.25), ball(0.35, 1.87),
    dot(-0.13, 1.97, 0.31), dot(0.13, 1.97, 0.31), dot(0, 1.42, 0.43), dot(0, 1.2, 0.46),
    dyed(new ConeGeometry(0.06, 0.36, 8).rotateX(Math.PI / 2).translate(0, 1.86, 0.48), "#ff7a1a"),
    dyed(new CylinderGeometry(0.33, 0.36, 0.14, 14).translate(0, 1.62, 0), "#e2262b"),
    dyed(new BoxGeometry(0.14, 0.42, 0.08).translate(0.17, 1.4, 0.4), "#e2262b"),
    dyed(new CylinderGeometry(0.36, 0.36, 0.05, 16).translate(0, 2.13, 0), "#23285c"),
    dyed(new CylinderGeometry(0.24, 0.26, 0.34, 16).translate(0, 2.3, 0), "#23285c"),
    dyed(new CylinderGeometry(0.265, 0.265, 0.08, 16).translate(0, 2.18, 0), "#ffd33d"),
    ...[-1, 1].map((side) => dyed(new CylinderGeometry(0.025, 0.04, 0.8, 6).rotateZ(side * -1.1).translate(side * 0.75, 1.5, 0), "#6b4a30")),
  ].map((geometry) => geometry.toNonIndexed()));
}

/** Ufuktaki karlı sıradağlar; kamerayla birlikte gider. Etekleri havanın sisine karışır. */
function createMountains() {
  const [around, up] = [200, 9];
  const haze = new Color();
  const geometry = new CylinderGeometry(1, 1, 1, around, up, true);
  const { position } = geometry.attributes;
  const colors: number[] = [];
  const color = new Color();
  const ridge = (value: number) => 1 - Math.abs(value * 2 - 1);
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) + 0.5;
    const step = i % (around + 1) % around;
    // Çember kapandığı için rastgele yüzey de çember üstünde okunur.
    const [sin, cos] = [Math.sin((step / around) * Math.PI * 2), Math.cos((step / around) * Math.PI * 2)];
    const read = (scale: number, shift = 0) => noise(sin * scale + 50 + shift, cos * scale + 50 + shift * 1.7);
    const peak = 4 + ridge(read(4)) * 13 + ridge(read(11)) * 8 + read(34) * 3;
    // Sırtlar yukarıdan aşağı çatallanır.
    const fold = ridge(read(13, t * 1.6)) * 8 + ridge(read(31, t * 3)) * 4;
    const r = 96 - t * 6 - fold * (1 - t * 0.75);
    position.setXYZ(i, sin * r, -10 + t * (peak + 10), cos * r);
    color.set("#4f6ea6").lerp(new Color("#e6eefb"), part((t - 0.42) * 2.6 + (read(40, t * 9) - 0.5) * 1.5));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  const material = new MeshLambertMaterial({ vertexColors: true, fog: false, depthWrite: false, side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.haze = { value: haze };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float high;").replace("#include <begin_vertex>", "#include <begin_vertex>\nhigh = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float high; uniform vec3 haze;")
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, haze, mix(0.95, 0.3, smoothstep(0.0, 17.0, high)));\n#include <opaque_fragment>");
  };
  const mesh = new Mesh(flat, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.5;
  return { mesh, haze };
}

/** Kontrol noktasının kemeri */
function gateArch() {
  const group = new Group();
  const parts = new Group();
  const [red, white] = ["#e2262b", "#f7faff"];
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) parts.add(solid(new CylinderGeometry(0.42, 0.42, 0.86, 14), i % 2 ? white : red, side * 6.6, 0.4 + i * 0.86, 0));
  parts.add(block("#f7faff", 13.9, 0.24, 0.72, 0, 6.5, 0));
  group.add(merged(parts));
  const face = drawn(1024, 128, (ctx) => {
    ctx.fillStyle = "#23285c";
    ctx.fillRect(0, 0, 1024, 128);
    for (const x of [0, 864]) for (let i = 0; i < 20; i++) {
      ctx.fillStyle = (i + Math.floor(i / 5)) % 2 ? "#ffffff" : "#23285c";
      ctx.fillRect(x + (i % 5) * 32, Math.floor(i / 5) * 32, 32, 32);
    }
    ctx.fillStyle = "#ffd33d";
    ctx.font = "900 104px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KONTROL", 512, 70);
  });
  const banner = new Mesh(new BoxGeometry(13.7, 1.5, 0.5), new MeshLambertMaterial({ map: face, emissive: "#ffffff", emissiveMap: face, emissiveIntensity: 0.55 }));
  banner.position.y = 5.65;
  banner.castShadow = true;
  group.add(banner);
  return group;
}

function createRamp() {
  const side = 0.35;
  const geometry = new BufferGeometry();
  const [w, l, h] = [RAMP.half + side, RAMP.long, RAMP.tall];
  const [a, b, c, d, e, f] = [[-w, -0.05, 0], [w, -0.05, 0], [-w, -0.3, -l], [w, -0.3, -l], [-RAMP.half, h, -l], [RAMP.half, h, -l]];
  const faces = [[a, b, f], [a, f, e], [c, e, f], [c, f, d], [a, e, c], [b, d, f]];
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(faces.flat(2)), 3));
  const flat = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array([...flat.flat(), ...Array(24).fill(0.01)]), 2));
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ roughness: 0.55, envMapIntensity: 0.5, side: DoubleSide, map: drawn(256, 512, (ctx) => {
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, "#ffffff");
    base.addColorStop(1, "#c5d8f0");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = "#ff5a2a";
    ctx.lineWidth = 34;
    ctx.lineJoin = "miter";
    for (const y of [110, 230, 350]) {
      ctx.beginPath();
      ctx.moveTo(50, y + 62);
      ctx.lineTo(128, y);
      ctx.lineTo(206, y + 62);
      ctx.stroke();
    }
    ctx.fillStyle = "#ff5a2a";
    ctx.fillRect(0, 0, 256, 22);
  }) }));
}

function arrowSign() {
  const group = new Group();
  const face = drawn(256, 128, (ctx) => {
    ctx.fillStyle = "#e2262b";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 26;
    for (const x of [40, 110, 180]) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x + 40, 64);
      ctx.lineTo(x, 110);
      ctx.stroke();
    }
  });
  const board = new Mesh(new PlaneGeometry(2.4, 1.2), new MeshLambertMaterial({ map: face, emissive: "#ffffff", emissiveMap: face, emissiveIntensity: 0.15, side: DoubleSide }));
  board.position.y = 1.5;
  board.castShadow = true;
  group.add(board, block("#8a93ad", 0.12, 1.5, 0.08, -0.8, 0.5, -0.06), block("#8a93ad", 0.12, 1.5, 0.08, 0.8, 0.5, -0.06));
  return group;
}

/** Arabanın karda bıraktığı iki iz; kabartısı lastik dişidir (normal map). */
class Tracks {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly marks: { x: number; y: number; z: number; sx: number; sz: number; far: number; alpha: number }[][] = [[], []];
  private far = 0;

  constructor(private readonly length = 84) {
    const geometry = new BufferGeometry();
    const count = length * 4;
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 4]] as const) geometry.setAttribute(name, new BufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage));
    for (let i = 0; i < count; i++) geometry.attributes.normal.setY(i, 1);
    geometry.setIndex([0, 1].flatMap((lane) => Array.from({ length: length - 1 }, (_, i) => {
      const at = (lane * length + i) * 2;
      return [at, at + 1, at + 2, at + 1, at + 3, at + 2];
    }).flat()));
    this.mesh = new Mesh(geometry, trackPaint());
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1;
  }

  clear() {
    this.marks.forEach((marks) => (marks.length = 0));
    this.draw();
  }

  /** Her iz noktası iki tekerleğin yeridir; alpha 0 ise iz kopar. */
  press(wheels: readonly Vector3[], side: { x: number; z: number }, moved: number, alpha: number) {
    this.far += moved;
    this.marks.forEach((marks, lane) => {
      const { x, y, z } = wheels[lane];
      const last = marks[1];
      const mark = { x, y: y + 0.035, z, sx: side.x * 0.17, sz: side.z * 0.17, far: this.far, alpha };
      // Baştaki nokta tekerlekle gider, iz biraz uzayınca yerine sabitlenir.
      if (!last || Math.hypot(last.x - x, last.z - z) > 0.55) marks.unshift(mark);
      else marks[0] = mark;
      marks.length = Math.min(marks.length, this.length);
    });
    this.draw();
  }

  private draw() {
    const { position, uv, color } = this.mesh.geometry.attributes;
    this.marks.forEach((marks, lane) => {
      for (let i = 0; i < this.length; i++) {
        const mark = marks[Math.min(i, marks.length - 1)];
        const at = (lane * this.length + i) * 2;
        for (const side of [0, 1]) {
          const sign = side ? 1 : -1;
          position.setXYZ(at + side, (mark?.x ?? 0) + (mark?.sx ?? 0) * sign, mark?.y ?? -50, (mark?.z ?? 0) + (mark?.sz ?? 0) * sign);
          uv.setXY(at + side, side, ((mark?.far ?? 0) * 1.6) % 1000);
          color.setXYZW(at + side, 1, 1, 1, i < marks.length ? (mark.alpha * Math.min(1, (this.length - i) / 25)) : 0);
        }
      }
    });
    for (const attribute of [position, uv, color]) attribute.needsUpdate = true;
  }
}

/** Yolun çevresindeki bütün dünya. Araba ilerledikçe arkadaki parçalar öne taşınır; hiçbir şey yeniden yaratılmaz. */
export class World {
  readonly group = new Group();
  readonly ice = new Ice();
  readonly tracks = new Tracks();
  readonly mountains = createMountains();
  private readonly snow = snowPaint();
  private readonly roadPaint = roadPaint();
  private readonly chunks = Array.from({ length: CHUNKS }, () => {
    const land = new Mesh(grid(ACROSS.length, 3), this.snow);
    const road = new Mesh(grid(ROAD_ACROSS.length, 4), this.roadPaint);
    land.receiveShadow = road.receiveShadow = true;
    land.frustumCulled = road.frustumCulled = false;
    this.group.add(land, road);
    return { land, road, index: NaN };
  });
  private readonly wood = new MeshLambertMaterial({ vertexColors: true });
  private readonly trees = [pine(4, 1), pine(5, -1)].map((shape) => new InstancedMesh(shape, this.wood, TREES));
  private readonly shade = new InstancedMesh(new CircleGeometry(1, 20).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#27457e", transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: drawn(64, 64, (ctx) => {
    const soft = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, "rgb(255 255 255 / 0.62)");
    soft.addColorStop(0.45, "rgb(255 255 255 / 0.36)");
    soft.addColorStop(1, "rgb(255 255 255 / 0)");
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 64, 64);
  }) }), TREES * 2);
  private readonly men = new InstancedMesh(snowman(), this.wood, MEN);
  private readonly poles = new InstancedMesh(
    mergeGeometries([0, 1, 2, 3].map((i) => dyed(new CylinderGeometry(0.05, 0.05, 0.42, 7).translate(0, 0.1 + i * 0.42, 0), i % 2 ? "#ffffff" : "#ff4a2a"))),
    new MeshLambertMaterial({ vertexColors: true }),
    POLES,
  );
  private readonly gates = [gateArch(), gateArch()];
  private readonly ramps = [createRamp(), createRamp(), createRamp()];
  private readonly signs = Array.from({ length: 6 }, arrowSign);
  private readonly dummy = new Object3D();
  private planted = NaN;
  private road: Road | null = null;

  constructor() {
    for (const mesh of [...this.trees, this.men, this.poles, this.shade]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.group.add(mesh);
    }
    for (const mesh of [...this.trees, this.men, this.poles]) mesh.castShadow = mesh.receiveShadow = true;
    this.shade.renderOrder = 1;
    this.group.add(this.ice, this.tracks.mesh, this.mountains.mesh, ...this.gates, ...this.ramps, ...this.signs);
    for (const ramp of this.ramps) ramp.receiveShadow = true;
  }

  /** Yavaş telefonda ağaç gölgeleri çizilmez. */
  simplify() {
    for (const mesh of this.trees) mesh.castShadow = false;
  }

  /** Dünyayı arabanın çevresine toplar. */
  follow(road: Road, d: number) {
    if (this.road !== road) {
      this.road = road;
      this.planted = NaN;
      this.tracks.clear();
      for (const chunk of this.chunks) chunk.index = NaN;
    }
    const first = Math.floor((d - 14) / CHUNK);
    for (let index = first; index < first + CHUNKS; index++) {
      const chunk = this.chunks[((index % CHUNKS) + CHUNKS) % CHUNKS];
      if (chunk.index === index) continue;
      chunk.index = index;
      this.shape(road, chunk, index * CHUNK);
    }
    const tick = Math.floor(d / 8);
    if (tick === this.planted) return;
    this.planted = tick;
    this.plant(road, d);
  }

  private shape(road: Road, { land, road: strip }: { land: Mesh; road: Mesh }, from: number) {
    const columns = ACROSS.length;
    const { position, normal, uv, color } = land.geometry.attributes;
    const [side, along, tone] = [new Vector3(), new Vector3(), new Color()];
    // Yan parçalarla birleşen kenarda da doğru olsun diye normaller yüzeyden ölçülür.
    for (let row = 0; row <= ROWS; row++) {
      const d = from + row * STEP;
      ACROSS.forEach((u, column) => {
        const i = row * columns + column;
        const x = road.at(d, u);
        const y = road.ground(d, x);
        side.set(1.6, road.ground(d, x + 0.8) - road.ground(d, x - 0.8), 0);
        along.set(0, road.ground(d + 0.8, x) - road.ground(d - 0.8, x), -1.6);
        side.cross(along).normalize();
        position.setXYZ(i, x, y, -d);
        normal.setXYZ(i, side.x, side.y, side.z);
        uv.setXY(i, x / 10, (d - from) / 10);
        // Çukurlar gölgeli, tepeler aydınlıktır (ambient occlusion).
        const hollow = (road.ground(d, x + 3) + road.ground(d, x - 3)) / 2 - y;
        tone.set("#ffffff").lerp(SNOW_SHADE, part(0.08 + hollow * 0.45));
        color.setXYZ(i, tone.r, tone.g, tone.b);
      });
    }
    const flat = strip.geometry.attributes;
    for (let row = 0; row <= ROWS; row++) {
      const d = from + row * STEP;
      const half = halfWidth(d) + 0.9;
      const lake = road.lakes.find((item) => d > item.from - 2 && d < item.to + 2);
      const alpha = lake ? 1 - part(Math.min(d - lake.from + 2, lake.to + 2 - d) / 5) : 1;
      ROAD_ACROSS.forEach((t, column) => {
        const i = row * ROAD_ACROSS.length + column;
        flat.position.setXYZ(i, road.at(d, t * half), road.y(d) + 0.02, -d);
        flat.normal.setXYZ(i, 0, 1, 0);
        flat.uv.setXY(i, (t + 1) / 2, (d - from) / 10);
        flat.color.setXYZW(i, 1, 1, 1, alpha);
      });
    }
    for (const attribute of [position, normal, uv, color, ...Object.values(flat)]) attribute.needsUpdate = true;
  }

  private plant(road: Road, d: number) {
    const { dummy } = this;
    const counts = [0, 0];
    let shades = 0;
    const [tilt, lay, size, place] = [new Quaternion(), new Matrix4(), new Vector3(), new Vector3()];
    const darken = (at: number, x: number, r: number) => {
      if (shades >= TREES * 2) return;
      const y = road.lakeAt(at) ? Math.max(road.y(at), road.ground(at, x)) : road.ground(at, x);
      const lean = road.lakeAt(at) ? UP : new Vector3(road.ground(at, x - 1) - road.ground(at, x + 1), 2, road.ground(at + 1, x) - road.ground(at - 1, x)).normalize();
      this.shade.setMatrixAt(shades++, lay.compose(place.set(x, y + 0.03, -at), tilt.setFromUnitVectors(UP, lean), size.setScalar(r)));
    };
    for (const tree of road.trees) {
      if (tree.d < d - 20 || tree.d > d + 235 || counts[tree.kind] >= TREES) continue;
      dummy.position.set(tree.x, road.ground(tree.d, tree.x) - 0.25, -tree.d);
      dummy.rotation.set(0, tree.x * 7, 0);
      dummy.scale.set(tree.size, tree.size * (0.95 + ((tree.x * 13) % 1) * 0.15), tree.size);
      dummy.updateMatrix();
      this.trees[tree.kind].setMatrixAt(counts[tree.kind]++, dummy.matrix);
      if (tree.d < d + 120) darken(tree.d, tree.x, tree.size * 2.7);
    }
    this.trees.forEach((mesh, i) => {
      mesh.count = counts[i];
      mesh.instanceMatrix.needsUpdate = true;
    });
    dummy.scale.setScalar(1);

    let poles = 0;
    for (let at = Math.ceil((d - 14) / 11) * 11; at < d + 180 && poles < POLES - 1; at += 11) {
      const lake = road.lakeAt(at);
      if (road.lakes.some((item) => at > item.from - 3 && at < item.to + 3) && !lake) continue;
      for (const side of [-1, 1]) {
        const u = side * (lake ? 8.5 : halfWidth(at) + 0.75);
        dummy.position.set(road.at(at, u), lake ? lake.y : road.ground(at, road.at(at, u)), -at);
        dummy.rotation.set(0, 0, side * -0.06);
        dummy.updateMatrix();
        this.poles.setMatrixAt(poles++, dummy.matrix);
      }
    }
    this.poles.count = poles;
    this.poles.instanceMatrix.needsUpdate = true;

    this.stand(road, d, darken);
    this.shade.count = shades;
    this.shade.instanceMatrix.needsUpdate = true;

    const near = <Item extends { d: number }>(list: readonly Item[], meshes: Object3D[], put: (item: Item, mesh: Object3D) => void) => {
      const seen = list.filter((item) => item.d > d - 16 && item.d < d + 230);
      meshes.forEach((mesh, i) => {
        mesh.visible = seen[i] !== undefined;
        if (seen[i]) put(seen[i], mesh);
      });
    };
    near(road.gates, this.gates, (gate, mesh) => {
      mesh.position.set(road.x(gate.d), road.y(gate.d), -gate.d);
      mesh.rotation.y = -road.heading(gate.d);
    });
    near(road.ramps, this.ramps, ({ d: at, u }, mesh) => {
      const from = at - RAMP.long;
      mesh.position.set(road.at(from, u), road.y(from) + 0.03, -from);
      mesh.rotation.set(Math.atan2(road.y(at) - road.y(from), RAMP.long), -Math.atan2(road.at(at, u) - road.at(from, u), RAMP.long), 0, "YXZ");
    });
    near(road.turns, this.signs, ({ d: at, side }, mesh) => {
      const x = road.at(at, -side * (halfWidth(at) + 2.2));
      mesh.position.set(x, road.ground(at, x), -at);
      mesh.rotation.y = -road.heading(at);
      mesh.scale.x = side;
    });
    this.ice.show(road.lakes.find((lake) => lake.to > d - 14 && lake.from < d + 190));
  }

  /** Kardan adamlar; devrilen hemen kaybolur. */
  stand(road: Road, d: number, darken?: (at: number, x: number, r: number) => void) {
    const { dummy, men } = this;
    let count = 0;
    for (const man of road.snowmen) {
      if (man.hit || man.d < d - 12 || man.d > d + 200 || count >= MEN) continue;
      const x = road.at(man.d, man.u);
      dummy.position.set(x, road.y(man.d), -man.d);
      dummy.rotation.set(0, Math.sin(man.d) * 0.5, 0);
      dummy.updateMatrix();
      men.setMatrixAt(count++, dummy.matrix);
      darken?.(man.d, x, 1.1);
    }
    men.count = count;
    men.instanceMatrix.needsUpdate = true;
  }

  release() {
    this.ice.release();
    for (const mesh of [...this.trees, this.men, this.poles, this.shade]) mesh.dispose();
    for (const { normalMap, roughnessMap } of [this.snow, this.roadPaint, this.tracks.mesh.material]) {
      normalMap?.dispose();
      roughnessMap?.dispose();
    }
  }
}
