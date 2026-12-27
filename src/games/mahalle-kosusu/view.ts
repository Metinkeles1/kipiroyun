import type { Ctx } from "../draw";

/** Kahramanın kameraya uzaklığı ve en yakın çizilen yer */
export const DEPTH = 5.5;
const NEAR = 1.4;
export const FAR = 72;

export function mix(from: string, to: string, part: number) {
  const at = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(at(from, i) + (at(to, i) - at(from, i)) * part)).join(" ")})`;
}

/** Üç boyutlu noktaları tahtaya düşüren kamera. x yana, y yukarı, z kahramandan ileri. */
export class View {
  readonly unit: number;
  readonly horizon: number;
  private readonly height: number;
  camera = 0;
  /** Uçarken kameranın yükselişi */
  lift = 0;
  private readonly ctx: Ctx;
  private readonly center: number;

  constructor(ctx: Ctx, width: number, height: number) {
    this.ctx = ctx;
    this.center = width / 2;
    this.unit = Math.min(width * 0.142, height * 0.105);
    this.horizon = height * 0.3;
    this.height = (height * 0.53) / this.unit;
  }

  /** z uzaklığındaki bir birimin piksel boyu */
  scale(z: number) {
    return (this.unit * DEPTH) / Math.max(NEAR, z + DEPTH);
  }

  at(x: number, y: number, z: number): [number, number] {
    const scale = this.scale(z);
    return [this.center + (x - this.camera) * scale, this.horizon + (this.height + this.lift - y) * scale];
  }

  quad(color: string, ...points: [number, number, number][]) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y, z] of points) ctx.lineTo(...this.at(x, y, z));
    ctx.closePath();
    ctx.fill();
  }

  /** Yerde yatan dörtgen */
  floor(color: string, x1: number, x2: number, z1: number, z2: number, y = 0) {
    this.quad(color, [x1, y, z1], [x2, y, z1], [x2, y, z2], [x1, y, z2]);
  }

  /** Yol boyunca uzanan duvar parçası */
  wall(color: string, x: number, y1: number, y2: number, z1: number, z2: number) {
    this.quad(color, [x, y1, z1], [x, y2, z1], [x, y2, z2], [x, y1, z2]);
  }

  /** Kameraya dönük resim; alt kenarının ortası verilen noktadadır. */
  sprite(image: CanvasImageSource, x: number, y: number, z: number, width: number, height: number) {
    const scale = this.scale(z);
    const [px, py] = this.at(x, y, z);
    this.ctx.drawImage(image, px - (width * scale) / 2, py - height * scale, width * scale, height * scale);
  }
}
