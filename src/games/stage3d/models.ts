import { BoxGeometry, CanvasTexture, CapsuleGeometry, Group, Mesh, MeshLambertMaterial, SRGBColorSpace, SphereGeometry, type BufferGeometry, type Material } from "three";
import type { Ctx } from "../draw";

const paints = new Map<string, MeshLambertMaterial>();

/** Oyuncak gibi düz renk; aynı renk tek malzemeyi paylaşır. */
export function paint(color: string) {
  let material = paints.get(color);
  if (!material) paints.set(color, (material = new MeshLambertMaterial({ color })));
  return material;
}

/** Sahne kapanınca paylaşılan malzemeler de bırakılır. */
export function forgetPaints() {
  for (const material of paints.values()) material.dispose();
  paints.clear();
}

export function solid(geometry: BufferGeometry, material: string | Material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, typeof material === "string" ? paint(material) : material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export const block = (color: string | Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) => solid(new BoxGeometry(w, h, d), color, x, y, z);
export const orb = (color: string | Material, r: number, x = 0, y = 0, z = 0) => solid(new SphereGeometry(r, 20, 14), color, x, y, z);
export const pill = (color: string | Material, r: number, length: number, x = 0, y = 0, z = 0) => solid(new CapsuleGeometry(r, length, 4, 12), color, x, y, z);

/** Tuvale çizilen doku */
export function drawn(width: number, height: number, draw: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export type Outfit = { shirt: string; shorts: string; socks: string; shoes: string; skin: string; hair: string; /** Eldiven rengi; yoksa el ten rengidir. */ gloves?: string };

/** Kolu bacağı oynayan oyuncak insan: ayakları (0, 0, 0)'da, yüzü +z'ye bakar, boyu yaklaşık 1,3'tür. */
export class Person extends Group {
  readonly legs: [Group, Group];
  readonly arms: [Group, Group];
  readonly head = new Group();
  readonly shirt: Mesh[];

  constructor({ shirt, shorts, socks, shoes, skin, hair, gloves }: Outfit) {
    super();
    const limb = (x: number, y: number, ...parts: Mesh[]) => {
      const pivot = new Group();
      pivot.position.set(x, y, 0);
      pivot.add(...parts);
      this.add(pivot);
      return pivot;
    };
    const leg = (x: number) => {
      const shoe = orb(shoes, 0.095, 0, -0.37, 0.045);
      shoe.scale.set(1, 0.75, 1.5);
      return limb(x, 0.44, pill(shorts, 0.1, 0.08, 0, -0.07), pill(socks, 0.068, 0.2, 0, -0.23), shoe);
    };
    const sleeves: Mesh[] = [];
    const arm = (side: number) => {
      const sleeve = pill(shirt, 0.082, 0.08, 0, -0.06);
      sleeves.push(sleeve);
      return limb(side * 0.24, 0.82, sleeve, pill(skin, 0.06, 0.16, 0, -0.2), orb(gloves ?? skin, gloves ? 0.115 : 0.075, 0, -0.35));
    };
    this.legs = [leg(-0.105), leg(0.105)];
    this.arms = [arm(-1), arm(1)];
    const body = pill(shirt, 0.2, 0.2, 0, 0.68);
    body.scale.z = 0.78;
    const belt = pill(shorts, 0.19, 0.04, 0, 0.5);
    belt.scale.z = 0.8;
    this.add(body, belt);
    this.shirt = [body, ...sleeves];

    const cap = solid(new SphereGeometry(0.245, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.03, -0.02);
    cap.rotation.x = -0.35;
    this.head.position.set(0, 1.09, 0);
    this.head.add(orb(skin, 0.23), cap);
    for (const side of [-1, 1]) this.head.add(orb("#23285c", 0.032, side * 0.085, 0.01, 0.212), orb(skin, 0.05, side * 0.225, -0.01, 0));
    this.add(this.head);
  }

  dress(color: string) {
    for (const mesh of this.shirt) mesh.material = paint(color);
  }

  /** Koşarken kol ve bacaklar; stride radyandır, strength 0 ise durur. */
  run(stride: number, strength: number) {
    const swing = Math.sin(stride) * strength;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.set(-swing, 0, -0.25);
    this.arms[1].rotation.set(swing, 0, 0.25);
  }

  /** Kolları yana doğru kaldırır: 0 aşağıda, 1 başının üstünde. */
  raise(left: number, right = left) {
    this.arms[0].rotation.set(0, 0, -0.25 - left * 2.7);
    this.arms[1].rotation.set(0, 0, 0.25 + right * 2.7);
  }
}
