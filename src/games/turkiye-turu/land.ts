import { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, ShapeUtils, Vector2, type Material } from "three";
import { provinces } from "../turkiye-haritasi/provinces.ts";
import { dyed } from "../stage3d/models";
import { joined } from "../stage3d/props/plants";
import { bridges, cities, fields, lakes, outlines, roads, toWorld, type Spot } from "./map";

/** Bölge sırasıyla toprağın rengi: yeşil Karadeniz, sarı bozkır, sıcak güneydoğu */
const GROUND = ["#66b84c", "#8fbf4c", "#e6b44c", "#dba95a", "#3fa750", "#9fb873", "#dd9250"];
const SEA = -0.38;

/** Parçalar tek şekilde toplanır; renk noktalardadır. */
class Sheet {
  private readonly places: number[] = [];
  private readonly colors: number[] = [];

  triangle(points: readonly (readonly [number, number, number])[], color: Color) {
    for (const point of points) {
      this.places.push(...point);
      this.colors.push(color.r, color.g, color.b);
    }
  }

  area(ring: Spot[], y: number, color: Color) {
    const flat = ring.map(({ x, z }) => new Vector2(x, z));
    for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) {
      const corners = [a, b, c].map((i) => [ring[i].x, y, ring[i].z] as const);
      const up = (corners[1][2] - corners[0][2]) * (corners[2][0] - corners[0][0]) - (corners[1][0] - corners[0][0]) * (corners[2][2] - corners[0][2]);
      this.triangle(up > 0 ? corners : [corners[0], corners[2], corners[1]], color);
    }
  }

  /** Çizgi boyunca giden yassı şerit; köşelerde uçları birbirine değer. */
  ribbon(points: Spot[], width: number, y: number, color: Color, closed = false) {
    const count = points.length;
    const sides = points.map((at, i) => {
      const [before, after] = closed ? [points[(i + count - 1) % count], points[(i + 1) % count]] : [points[Math.max(0, i - 1)], points[Math.min(count - 1, i + 1)]];
      const length = Math.hypot(after.x - before.x, after.z - before.z) || 1;
      const [nx, nz] = [((after.z - before.z) / length) * (width / 2), (-(after.x - before.x) / length) * (width / 2)];
      return [[at.x + nx, y, at.z + nz], [at.x - nx, y, at.z - nz]] as const;
    });
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const [[a, b], [c, d]] = [sides[i], sides[(i + 1) % count]];
      this.triangle([a, b, c], color);
      this.triangle([b, d, c], color);
    }
  }

  disc({ x, z }: Spot, r: number, y: number, color: Color) {
    const edge = (i: number) => [x + Math.cos((i / 28) * Math.PI * 2) * r, y, z + Math.sin((i / 28) * Math.PI * 2) * r] as const;
    for (let i = 0; i < 28; i++) this.triangle([[x, y, z], edge(i + 1), edge(i)], color);
  }

  wall(a: Spot, b: Spot, top: number, bottom: number, color: Color) {
    this.triangle([[a.x, top, a.z], [b.x, top, b.z], [a.x, bottom, a.z]], color);
    this.triangle([[b.x, top, b.z], [b.x, bottom, b.z], [a.x, bottom, a.z]], color);
  }

  build(up = true) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.places), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.colors), 3));
    if (up) geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(this.places, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    else geometry.computeVertexNormals();
    return geometry;
  }
}

const corner = (lon: number, lat: number) => toWorld(6 + (lon - 25.66) * 51.6, 6 + (42.1 - lat) * 66.4);
/** Komşu ülkelerin toprağı: soluk ve ayrıntısız; Türkiye'nin altında kalır. */
const NEIGHBOURS = [
  [[41.4, 41.45], [41.7, 42.2], [41.2, 43.2], [39.5, 44], [55, 44], [55, 28], [35.4, 28], [35.75, 35.4], [36, 35.95], [36.6, 36.9], [40, 37.6], [43.6, 38.8], [42.6, 41.2]],
  [[28.1, 41.95], [27.9, 42.6], [28.6, 43.6], [29.5, 46], [10, 46], [10, 39.4], [22.6, 39.4], [23.4, 40.3], [24.4, 40.85], [26.1, 40.78], [26.9, 41.4]],
].map((ring) => ring.map(([lon, lat]) => corner(lon, lat)));

/** Denizin ve göllerin boyası: üstünden ışık çizgileri kayar. */
function waterPaint(clock: { value: number }, color: string) {
  const paint = new MeshLambertMaterial({ color });
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec2 vSpot;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform float clock;\nvarying vec2 vSpot;\nvoid main() {").replace("#include <color_fragment>", `#include <color_fragment>
  float wave = sin(vSpot.x * 1.1 + sin(vSpot.y * 0.8 + clock * 0.7) * 1.6 + clock * 0.4) * sin(vSpot.y * 2.3 + sin(vSpot.x * 0.6 - clock * 0.5) * 1.3);
  diffuseColor.rgb += vec3(0.2, 0.26, 0.24) * smoothstep(0.72, 0.95, wave);`);
  };
  return paint;
}

/** Türkiye: kara, il sınırları, yollar, meydanlar, göller, deniz ve köprüler. Tek seferde kurulur, bir daha değişmez. */
export class Land extends Group {
  private readonly clock = { value: 0 };

  constructor(font: string) {
    super();
    const [ground, flat, cliff] = [new Sheet(), new Sheet(), new Sheet()];
    const [white, sand, foam, shallow] = ["#ffffff", "#f3dfae", "#dff8ff", "#62d4ee"].map((color) => new Color(color));
    const paint = new Color();
    outlines.forEach((rings, i) => {
      const { region, plate } = provinces[i];
      // Yan yana iller ayrılsın diye tonları biraz oynar.
      paint.set(GROUND[region]).offsetHSL(0, 0, (((plate * 7) % 5) - 2) * 0.014);
      const edge = paint.clone().lerp(white, 0.55);
      for (const ring of rings) {
        ground.area(ring, 0, paint);
        ground.ribbon(ring, 0.16, 0.012, edge, true);
        flat.ribbon(ring, 5, SEA + 0.02, shallow, true);
        flat.ribbon(ring, 2.1, SEA + 0.05, foam, true);
        flat.ribbon(ring, 1.1, -0.16, sand, true);
        ring.forEach((a, n) => cliff.wall(a, ring[(n + 1) % ring.length], 0, -0.3, sand));
      }
    });
    for (const ring of NEIGHBOURS) flat.area(ring, -0.1, paint.set("#ddd8c8"));
    // Kırdaki ekili tarlalar
    const crops = [["#f3d25e", "#e6bd45"], ["#8fcf5a", "#79bd4b"], ["#d99a5b", "#c98847"]].map((pair) => pair.map((color) => new Color(color)));
    for (const { x, z, turn, wide, deep, kind } of fields) {
      const place = (dx: number, dz: number) => ({ x: x + dx * Math.cos(turn) + dz * Math.sin(turn), z: z - dx * Math.sin(turn) + dz * Math.cos(turn) });
      for (let row = 0; row < 6; row++) {
        const dz = ((row + 0.5) / 6 - 0.5) * deep;
        ground.ribbon([place(-wide / 2, dz), place(wide / 2, dz)], deep / 6, 0.014, crops[kind][row % 2]);
      }
    }
    for (const ring of lakes) ground.ribbon(ring, 1, 0.016, sand, true);
    const [curb, tar, dash, square] = ["#f0e2c0", "#8490ab", "#ffffff", "#f4ead2"].map((color) => new Color(color));
    for (const { path } of roads) {
      ground.ribbon(path, 1.95, 0.022, curb);
      ground.ribbon(path, 1.6, 0.03, tar);
      path.slice(1).forEach((to, i) => {
        const from = path[i];
        const length = Math.hypot(to.x - from.x, to.z - from.z);
        for (let d = 2.4; d < length - 2.6; d += 1.5) {
          const [a, b] = [d, d + 0.7].map((far) => ({ x: from.x + ((to.x - from.x) * far) / length, z: from.z + ((to.z - from.z) * far) / length }));
          ground.ribbon([a, b], 0.1, 0.038, dash);
        }
      });
    }
    for (const city of cities) {
      ground.disc(city, 1.95, 0.045, curb.clone().multiplyScalar(0.86));
      ground.disc(city, 1.75, 0.052, square);
    }
    const paper = () => new MeshLambertMaterial({ vertexColors: true });
    const soil = this.lay(ground.build(), paper());
    soil.receiveShadow = true;
    this.lay(flat.build(), paper());
    this.lay(cliff.build(false), new MeshLambertMaterial({ vertexColors: true, side: 2 }));

    const sea = this.lay(new PlaneGeometry(900, 700).rotateX(-Math.PI / 2), waterPaint(this.clock, "#2ba6e0"));
    sea.position.y = SEA;
    const pools = new Sheet();
    for (const ring of lakes) pools.area(ring, 0.026, white);
    this.lay(pools.build(), waterPaint(this.clock, "#38b4e4"));

    for (const { from, to } of bridges) this.addBridge(from, to);
    this.addNames(font);
  }

  private lay(geometry: BufferGeometry, material: Material) {
    const mesh = new Mesh(geometry, material);
    this.add(mesh);
    return mesh;
  }

  /** Kırmızı kuleli asma köprü */
  private addBridge(from: Spot, to: Spot) {
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const part = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) => dyed(new BoxGeometry(w, h, d).translate(x, y, z), color);
    const parts = [part("#5a6480", length, 0.16, 1.9, 0, 0.01, 0), part("#ffffff", length, 0.02, 0.09, 0, 0.1, 0)];
    for (const z of [-0.98, 0.98]) {
      parts.push(part("#ffffff", length, 0.16, 0.08, 0, 0.16, z));
      for (const x of [-0.3, 0.3]) parts.push(part("#f0413a", 0.2, 3.4, 0.2, x * length, 1.3, z));
      // Halat kuleden kuleye sarkar.
      const cable = (t: number) => ({ x: t * length, y: Math.abs(t) > 0.3 ? 3 - ((Math.abs(t) - 0.3) / 0.2) * 2.8 : 0.9 + (t / 0.3) ** 2 * 2.1 });
      for (let i = 0; i < 20; i++) {
        const [a, b] = [cable(i / 20 - 0.5), cable((i + 1) / 20 - 0.5)];
        parts.push(dyed(new CylinderGeometry(0.035, 0.035, Math.hypot(b.x - a.x, b.y - a.y) + 0.03, 5).rotateZ(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2).translate((a.x + b.x) / 2, (a.y + b.y) / 2, z), "#ffffff"));
        if (i % 2) parts.push(part("#e8edf6", 0.025, a.y, 0.025, a.x, a.y / 2, z));
      }
    }
    for (const x of [-0.3, 0.3]) parts.push(part("#f0413a", 0.2, 0.2, 2.1, x * length, 2.8, 0));
    const bridge = this.lay(joined(parts), new MeshLambertMaterial({ vertexColors: true }));
    bridge.castShadow = true;
    bridge.position.set((from.x + to.x) / 2, 0.03, (from.z + to.z) / 2);
    bridge.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
  }

  /** İl adları meydanların önünde yere yazılıdır; hepsi tek resimdedir. */
  private addNames(font: string) {
    const [columns, rows, wide, high] = [3, 27, 340, 75];
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [columns * wide, rows * high];
    const ctx = canvas.getContext("2d")!;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const [places, spots, index] = [[], [], []] as number[][];
    provinces.forEach(({ name }, i) => {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      ctx.font = `800 54px ${font}`;
      ctx.strokeStyle = "#23285c";
      ctx.lineWidth = 13;
      const [x, y] = [(column + 0.5) * wide, (row + 0.53) * high];
      ctx.strokeText(name, x, y, wide - 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(name, x, y, wide - 18);
      const { x: cx, z } = cities[i];
      const [halfWide, near, far] = [3.2, z + 3.55, z + 2.15];
      places.push(cx - halfWide, 0.08, far, cx + halfWide, 0.08, far, cx - halfWide, 0.08, near, cx + halfWide, 0.08, near);
      const [u, v] = [column / columns, 1 - row / rows];
      spots.push(u, v, u + 1 / columns, v, u, v - 1 / rows, u + 1 / columns, v - 1 / rows);
      index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(spots), 2));
    geometry.setIndex(index);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    this.lay(geometry, new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })).renderOrder = 2;
  }

  update(clock: number) {
    this.clock.value = clock;
  }
}
