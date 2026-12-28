import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, Uint16BufferAttribute, Vector3 } from "three";
import { boneIndex, restPlaces as at, type BoneName } from "./skeleton";

type HairStyle = "short" | "curly" | "long";
/** Kişinin görünüşü. Yeni karakter için yalnızca bu bilgiler yazılır. */
export type Look = {
  skin: string;
  hair: string;
  style?: HairStyle;
  shirt: string;
  /** Yaka, kol ağzı ve çorap çizgisi */
  trim: string;
  shorts: string;
  socks: string;
  shoes: string;
  /** Uzun kol rengi; yoksa kol çıplaktır. */
  sleeve?: string;
  /** Eldiven; yoksa el ten rengidir. */
  gloves?: string;
  /** Çatık kaş */
  fierce?: boolean;
};

type Weights = readonly (readonly [BoneName, number])[];
/** Gövdeyi oluşturan halka: ortası, iki yarıçapı, rengi ve bağlı olduğu kemikler */
type Ring = readonly [center: Vector3, a: number, b: number, color: string, weights: Weights];

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const [X, Y, Z] = [v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)];
const mix = (a: BoneName, b: BoneName, part: number): Weights => [[a, 1 - part], [b, part]];

/** Aynı rengin koyusu; burun ve yanak için */
const shade = (color: string, by: string, part: number) => `#${new Color(color).lerp(new Color(by), part).getHexString()}`;

class Sculpture {
  private readonly places: number[] = [];
  private readonly colors: number[] = [];
  private readonly bones: number[] = [];
  private readonly weights: number[] = [];
  private readonly faces: number[] = [];
  private readonly color = new Color();
  private readonly detail: number;

  constructor(detail: number) {
    this.detail = detail;
  }

  private corner({ x, y, z }: Vector3, color: string, weights: Weights) {
    this.places.push(x, y, z);
    this.color.set(color);
    this.colors.push(this.color.r, this.color.g, this.color.b);
    for (let i = 0; i < 4; i++) {
      this.bones.push(weights[i] ? boneIndex[weights[i][0]] : 0);
      this.weights.push(weights[i]?.[1] ?? 0);
    }
    return this.places.length / 3 - 1;
  }

  private round(count: number) {
    return Math.max(5, Math.round(count * this.detail));
  }

  /** Halkaları birleştirip iki ucunu kapatır: gövde, kol, bacak. */
  loft(rings: Ring[], a: Vector3, b: Vector3, count = 16) {
    const sides = this.round(count);
    const { faces } = this;
    const start = faces.length;
    const ring = ([center, ra, rb, , weights]: Ring, color: string) =>
      Array.from({ length: sides }, (_, i) => {
        const angle = (i / sides) * Math.PI * 2;
        return this.corner(center.clone().addScaledVector(a, Math.cos(angle) * ra).addScaledVector(b, Math.sin(angle) * rb), color, weights);
      });
    const cap = ([center, , , color, weights]: Ring) => this.corner(center, color, weights);
    const [first, last] = [cap(rings[0]), cap(rings[rings.length - 1])];
    let before = ring(rings[0], rings[0][3]);
    for (let i = 0; i < sides; i++) faces.push(first, before[i], before[(i + 1) % sides]);
    for (let k = 1; k < rings.length; k++) {
      // Renk değişince köşeler ayrılır, iki renk birbirine karışmaz.
      if (rings[k][3] !== rings[k - 1][3]) before = ring(rings[k - 1], rings[k][3]);
      const now = ring(rings[k], rings[k][3]);
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        faces.push(before[i], now[i], before[j], before[j], now[i], now[j]);
      }
      before = now;
    }
    for (let i = 0; i < sides; i++) faces.push(last, before[(i + 1) % sides], before[i]);
    // Yüzler hangi yöne örülürse örülsün dışarı bakar.
    if (rings[rings.length - 1][0].clone().sub(rings[0][0]).dot(a.clone().cross(b)) > 0) {
      for (let i = start; i < faces.length; i += 3) [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];
    }
  }

  /** Yumurta biçimli parça: baş, el, göz. `shape` noktaları kaydırabilir. */
  blob(center: Vector3, size: Vector3, color: string, bone: BoneName, turn = new Euler(), count = 16, shape?: (point: Vector3) => void) {
    const sides = this.round(count);
    const sphere = new SphereGeometry(1, sides, Math.max(4, Math.round(sides * 0.7)));
    const matrix = new Matrix4().compose(center, new Quaternion().setFromEuler(turn), size);
    const places = sphere.attributes.position;
    const base = this.places.length / 3;
    const point = new Vector3();
    for (let i = 0; i < places.count; i++) {
      point.fromBufferAttribute(places, i);
      shape?.(point);
      this.corner(point.applyMatrix4(matrix), color, [[bone, 1]]);
    }
    for (const index of sphere.index!.array) this.faces.push(base + index);
    sphere.dispose();
  }

  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.places, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(this.bones, 4));
    geometry.setAttribute("skinWeight", new Float32BufferAttribute(this.weights, 4));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function addTorso(body: Sculpture, { shirt, trim, shorts, skin }: Look) {
  const [hip, neck] = [at.pelvis.y, at.neck_01.y];
  const h = (part: number) => v(0, hip + (neck - hip) * part, -0.012);
  body.loft([
    [h(-0.3), 0.05, 0.05, shorts, [["pelvis", 1]]], [h(-0.24), 0.12, 0.1, shorts, [["pelvis", 1]]], [h(-0.08), 0.158, 0.125, shorts, [["pelvis", 1]]], [h(0.12), 0.15, 0.12, shorts, mix("pelvis", "spine_01", 0.4)],
  ], X, Z, 20);
  body.loft([
    [h(-0.02), 0.13, 0.1, trim, mix("pelvis", "spine_01", 0.2)], [h(-0.04), 0.168, 0.137, trim, mix("pelvis", "spine_01", 0.2)], [h(0.02), 0.166, 0.136, trim, mix("pelvis", "spine_01", 0.3)],
    [h(0.021), 0.166, 0.136, shirt, mix("pelvis", "spine_01", 0.3)], [h(0.25), 0.153, 0.124, shirt, mix("spine_01", "spine_02", 0.5)], [h(0.48), 0.16, 0.125, shirt, mix("spine_02", "spine_03", 0.5)],
    [h(0.7), 0.174, 0.125, shirt, [["spine_03", 1]]], [h(0.86), 0.162, 0.112, shirt, [["spine_03", 1]]], [h(0.96), 0.115, 0.088, shirt, [["spine_03", 1]]],
    [h(1), 0.07, 0.068, trim, mix("spine_03", "neck_01", 0.4)], [h(1.03), 0.06, 0.058, trim, mix("spine_03", "neck_01", 0.5)],
  ], X, Z, 24);
  body.loft([[h(0.95), 0.052, 0.052, skin, [["spine_03", 1]]], [h(1.25), 0.05, 0.05, skin, [["neck_01", 1]]], [h(1.4), 0.05, 0.05, skin, [["Head", 1]]]], X, Z, 12);
}

function addArm(body: Sculpture, look: Look, side: "l" | "r", fine: boolean) {
  const { shirt, trim, skin, sleeve = skin, gloves } = look;
  const [upper, lower, hand] = [`upperarm_${side}`, `lowerarm_${side}`, `hand_${side}`] as const;
  const out = side === "l" ? 1 : -1;
  const a = (part: number) => at[upper].clone().lerp(at[lower], part);
  const f = (part: number) => at[lower].clone().lerp(at[hand], part);
  const [onUpper, onLower, onHand]: Weights[] = [[[upper, 1]], [[lower, 1]], [[hand, 1]]];
  body.loft([
    [a(0.25), 0.042, 0.042, sleeve, onUpper], [a(0.6), 0.043, 0.043, sleeve, onUpper], [a(0.88), 0.04, 0.04, sleeve, mix(upper, lower, 0.25)], [a(1), 0.04, 0.04, sleeve, mix(upper, lower, 0.5)],
    [f(0.13), 0.041, 0.041, sleeve, mix(upper, lower, 0.8)], [f(0.45), 0.04, 0.04, sleeve, onLower], [f(0.85), 0.031, 0.031, sleeve, onLower], [f(1), 0.029, 0.029, skin, mix(lower, hand, 0.5)],
  ], Y, Z, 12);
  body.loft([
    [a(-0.28), 0.05, 0.055, shirt, mix("spine_03", upper, 0.3)], [a(-0.12), 0.075, 0.078, shirt, mix("spine_03", upper, 0.5)], [a(0.08), 0.076, 0.076, shirt, mix("spine_03", upper, 0.85)],
    [a(0.4), 0.07, 0.07, shirt, onUpper], [a(0.62), 0.071, 0.071, shirt, onUpper], [a(0.621), 0.071, 0.071, trim, onUpper], [a(0.74), 0.071, 0.071, trim, onUpper], [a(0.73), 0.05, 0.05, trim, onUpper],
  ], Y, Z, 14);

  const size = gloves ? 1.45 : 1;
  const color = gloves ?? skin;
  const palm = at[hand];
  const place = (x: number, y: number, z: number) => palm.clone().add(v(out * x * size, y, z * size));
  if (gloves) body.loft([[f(0.8), 0.036, 0.036, trim, onLower], [f(0.801), 0.05, 0.05, trim, onLower], [f(1.02), 0.046, 0.046, trim, onHand]], Y, Z, 12);
  body.blob(place(0.05, 0, 0.004), v(0.058, 0.03, 0.043).multiplyScalar(size), color, hand);
  if (!fine) return body.blob(place(0.095, 0, 0), v(0.036, 0.016, 0.04).multiplyScalar(size), color, hand);
  for (let i = 0; i < 4; i++) body.blob(place([0.094, 0.098, 0.098, 0.086][i], 0, 0.032 - i * 0.021), v(0.032, 0.0145, 0.0125).multiplyScalar(size), color, hand, undefined, 10);
  body.blob(place(0.045, -0.004, 0.052), v(0.032, 0.015, 0.015).multiplyScalar(size), color, hand, new Euler(0, -out * 0.7, 0), 10);
}

function addLeg(body: Sculpture, { shorts, trim, skin, socks, shoes }: Look, side: "l" | "r") {
  const [thigh, calf, foot, ball] = [`thigh_${side}`, `calf_${side}`, `foot_${side}`, `ball_${side}`] as const;
  const t = (part: number) => at[thigh].clone().lerp(at[calf], part);
  const c = (part: number) => at[calf].clone().lerp(at[foot], part);
  const [onThigh, onCalf, onFoot]: Weights[] = [[[thigh, 1]], [[calf, 1]], [[foot, 1]]];
  body.loft([
    [t(0.3), 0.066, 0.066, skin, onThigh], [t(0.7), 0.062, 0.062, skin, onThigh], [t(0.88), 0.056, 0.058, skin, mix(thigh, calf, 0.25)], [t(1), 0.054, 0.058, skin, mix(thigh, calf, 0.5)],
    [c(0.14), 0.052, 0.054, skin, mix(thigh, calf, 0.8)], [c(0.2), 0.054, 0.056, trim, onCalf], [c(0.201), 0.06, 0.062, trim, onCalf], [c(0.32), 0.062, 0.066, trim, onCalf],
    [c(0.321), 0.061, 0.065, socks, onCalf], [c(0.5), 0.06, 0.066, socks, onCalf], [c(0.8), 0.047, 0.049, socks, onCalf], [c(1), 0.045, 0.047, socks, mix(calf, foot, 0.6)],
  ], X, Z, 14);
  body.loft([
    [t(-0.12), 0.07, 0.08, shorts, mix("pelvis", thigh, 0.35)], [t(0.02), 0.088, 0.1, shorts, mix("pelvis", thigh, 0.55)], [t(0.25), 0.088, 0.096, shorts, mix("pelvis", thigh, 0.9)], [t(0.55), 0.092, 0.098, shorts, onThigh],
    [t(0.551), 0.092, 0.098, trim, onThigh], [t(0.68), 0.094, 0.1, trim, onThigh], [t(0.67), 0.066, 0.066, trim, onThigh],
  ], X, Z, 16);
  const { x, y, z } = at[foot];
  const floor = y - 0.075;
  const onToe = mix(foot, ball, 0.8);
  const slice = (forward: number, high: number, wide: number, tall: number, color: string, weights = onFoot): Ring => [v(x, floor + high, z + forward), wide, tall, color, weights];
  body.loft([
    slice(-0.052, 0.045, 0.02, 0.02, shoes), slice(-0.045, 0.045, 0.042, 0.046, shoes), slice(0, 0.052, 0.052, 0.056, shoes), slice(0.05, 0.045, 0.054, 0.046, shoes),
    slice(0.1, 0.036, 0.057, 0.036, shoes, onToe), slice(0.15, 0.031, 0.052, 0.03, shoes, onToe), slice(0.182, 0.027, 0.03, 0.02, shoes, onToe),
  ], X, Y, 16);
  body.loft([
    slice(-0.06, 0.006, 0.03, 0.008, "#ffffff"), slice(-0.05, 0.006, 0.048, 0.011, "#ffffff"), slice(0.04, 0.006, 0.056, 0.011, "#ffffff"),
    slice(0.12, 0.006, 0.061, 0.011, "#ffffff", onToe), slice(0.18, 0.007, 0.044, 0.01, "#ffffff", onToe), slice(0.194, 0.008, 0.02, 0.006, "#ffffff", onToe),
  ], X, Y, 14);
}

/** Saçın alında ve ensede bittiği yükseklik; z öne bakar. */
const HAIRLINE: Record<HairStyle, (z: number) => number> = {
  short: (z) => (z > 0.35 ? 0.55 : z > -0.05 ? 0.12 : -0.5),
  curly: (z) => (z > 0.35 ? 0.48 : z > -0.1 ? 0.05 : -0.45),
  long: (z) => (z > 0.35 ? 0.5 : z > 0 ? -0.05 : -0.75),
};

function addHead(body: Sculpture, { skin, hair, style = "short", fierce }: Look, fine: boolean, tiny: boolean) {
  const middle = at.Head.clone().add(v(0, 0.165, 0.012));
  const put = (x: number, y: number, z: number, size: Vector3, color: string, turn?: Euler, count = 12) => body.blob(middle.clone().add(v(x, y, z)), size, color, "Head", turn, count);
  put(0, 0, 0, v(0.172, 0.18, 0.168), skin, undefined, 28);
  put(0, -0.075, 0.02, v(0.135, 0.1, 0.135), skin, undefined, 22);
  for (const side of [-1, 1]) {
    put(side * 0.168, -0.012, -0.005, v(0.026, 0.042, 0.034), skin);
    if (!fine) {
      put(side * 0.06, 0, 0.155, v(0.024, 0.034, 0.02), "#2a1a22", undefined, 8);
      continue;
    }
    put(side * 0.063, 0.002, 0.142, v(0.037, 0.047, 0.026), "#ffffff", new Euler(0, side * 0.32, 0), 16);
    put(side * 0.06, -0.002, 0.161, v(0.0225, 0.031, 0.013), "#3a2417", new Euler(0, side * 0.3, 0), 14);
    put(side * 0.06 + 0.007, 0.011, 0.1715, v(0.007, 0.0085, 0.005), "#ffffff", undefined, 8);
    put(side * 0.066, 0.066, 0.151, v(0.036, 0.0085, 0.011), hair, new Euler(0, side * 0.38, side * (fierce ? 0.32 : -0.12)), 10);
    put(side * 0.103, -0.055, 0.122, v(0.024, 0.014, 0.008), shade(skin, "#ff4d4d", 0.35), new Euler(0, side * 0.65, 0), 10);
  }
  if (fine) {
    put(0, -0.03, 0.17, v(0.017, 0.014, 0.016), shade(skin, "#a0401a", 0.25), undefined, 10);
    put(0, -0.0765, 0.152, v(0.026, 0.0055, 0.007), "#ffffff", undefined, 10);
  }
  put(0, -0.082, 0.1455, v(0.034, 0.0135, 0.011), "#8a2b3a");

  // Saç, başın biraz büyüğüdür; çizgisinin altında başın içine girip kaybolur.
  body.blob(middle.clone().add(v(0, 0.004, -0.004)), v(0.172, 0.18, 0.168), hair, "Head", undefined, 28, (point) => {
    // Ensede uca doğru incelir, kutu gibi kesilmez; alında dolgun kalır.
    const over = (point.y - HAIRLINE[style](point.z)) / 0.4;
    const full = point.z > 0 ? 1 : Math.min(1, over);
    point.multiplyScalar(over < 0 ? 0.86 : 1.015 + full * 0.065);
  });
  // Kalabalıktaki küçücük başlarda tutam çizilmez, saç yuvarlak kalır.
  if (tiny) {
    const full = style === "short" ? 0.9 : 1.1;
    put(0, 0.06, -0.035, v(0.185 * full, 0.155 * full, 0.17 * full), hair, undefined, 24);
  } else if (style === "long") {
    put(0, -0.08, -0.12, v(0.13, 0.17, 0.07), hair, undefined, 16);
    for (const side of [-1, 1]) put(side * 0.09, 0.115, 0.115, v(0.085, 0.04, 0.045), hair, new Euler(0.5, side * 0.4, -side * 0.45), 14);
  } else if (style === "short") {
    for (const [x, y, z, turn] of [[-0.1, 0.135, 0.1, 0.6], [-0.045, 0.16, 0.125, 0.3], [0.02, 0.168, 0.13, -0.1], [0.085, 0.145, 0.112, -0.5], [0, 0.195, 0.03, 0], [-0.07, 0.185, 0.02, 0.35], [0.07, 0.187, 0.02, -0.35]]) {
      put(x, y, z, v(0.05, 0.036, 0.066), hair, new Euler(-0.35, 0, turn));
    }
  } else {
    const count = fine ? 46 : 18;
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / count) * 1.15;
      const [r, angle] = [Math.sqrt(Math.max(0, 1 - y * y)), i * 2.4];
      const [x, z] = [Math.cos(angle) * r, Math.sin(angle) * r];
      if (y < HAIRLINE.curly(z)) continue;
      const size = fine ? 0.045 : 0.07;
      put(x * 0.178, y * 0.188 + 0.01, z * 0.172 - 0.004, v(size, size, size), hair, undefined, 10);
    }
  }
}

/** Görünüşü tek parça gövdeye çevirir. detail 1 en yakındaki kişi, 0,6 uzaktaki kişi, 0,22 kalabalık içindir. */
export function buildBody(look: Look, detail = 1) {
  const body = new Sculpture(detail);
  const fine = detail > 0.5;
  addTorso(body, look);
  for (const side of ["l", "r"] as const) {
    addArm(body, look, side, fine);
    addLeg(body, look, side);
  }
  addHead(body, look, fine, detail < 0.3);
  return body.finish();
}
