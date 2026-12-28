import type { Pigment, Slime } from "./slime.ts";

/** Kırmızı, sarı ve mavinin karışımları; sıra: beyaz, K, S, KS, M, KM, SM, KSM */
const CORNERS = [
  [250, 247, 255], [255, 36, 98], [255, 212, 20], [255, 122, 20],
  [20, 128, 255], [146, 58, 240], [40, 206, 90], [160, 90, 110],
];

/** Boyalar gerçek boya gibi karışır: sarı ile mavi yeşil, kırmızı ile sarı turuncu olur. */
export function toColor([red, yellow, blue, black]: Pigment): [number, number, number] {
  const color = [0, 0, 0];
  // Az boya da belli olsun diye karışım hızlı koyulaşır.
  const top = Math.max(red, yellow, blue, 0.0001);
  const lift = Math.min(1, top * 1.9) / top;
  for (let corner = 0; corner < 8; corner++) {
    const share = (corner & 1 ? red * lift : 1 - red * lift) * (corner & 2 ? yellow * lift : 1 - yellow * lift) * (corner & 4 ? blue * lift : 1 - blue * lift);
    for (let c = 0; c < 3; c++) color[c] += CORNERS[corner][c] * share;
  }
  // Karışınca solan renk yeniden canlandırılır.
  const gray = (color[0] + color[1] + color[2]) / 3;
  const light = 1 - Math.min(1, black * 1.3) * 0.82;
  const vivid = (value: number) => Math.max(0, Math.min(255, gray + (value - gray) * 1.35)) * light;
  return [vivid(color[0]), vivid(color[1]), vivid(color[2])];
}

/** Kenarlara vuran hafif mor ışık */
const SHEEN = [10, -14, 26];

const CELL = 0.36;
/** Ağ kaptan bu kadar göz geniştir; kenara dayanan slime'da çizgi oluşmaz. */
const PAD = 12;
const SPLAT = 1.75;
const EDGE = 0.55;
/** Parlama eğrileri hazır tutulur; her noktada üs alınmaz. */
const curve = (power: number) => Float32Array.from({ length: 257 }, (_, i) => (i / 256) ** power);
const SHARP = curve(70);
const SOFT = curve(9);

/**
 * Slime'ın jöle görüntüsünü hesaplar. Önce kaba bir ağda kalınlık ve renk bulunur, sonra her noktanın
 * eğimine göre ışık verilir. Ekran kartı istemez; eski telefon ve tahtalarda da aynı görünür.
 */
export class Gloss {
  readonly columns: number;
  readonly rows: number;
  private thick: Float32Array;
  private tall: Float32Array;
  private detail: Float32Array;
  private spare: Float32Array;
  private total: Float32Array;
  private paint: Float32Array;
  private pearl: Float32Array;
  private slopeX: Float32Array;
  private slopeY: Float32Array;
  private width: number;
  private height: number;
  private pixelWidth: number;
  private pixelHeight: number;

  /** Kabın birim ölçüsü ve görüntünün nokta sayısı */
  constructor(width: number, height: number, pixelWidth: number, pixelHeight: number) {
    this.width = width;
    this.height = height;
    this.pixelWidth = pixelWidth;
    this.pixelHeight = pixelHeight;
    this.columns = Math.ceil(width / CELL) + 2 * PAD;
    this.rows = Math.ceil(height / CELL) + 2 * PAD;
    const size = this.columns * this.rows;
    this.thick = new Float32Array(size);
    this.tall = new Float32Array(size);
    this.detail = new Float32Array(size);
    this.spare = new Float32Array(size);
    this.total = new Float32Array(size);
    this.paint = new Float32Array(size * 4);
    this.pearl = new Float32Array(size);
    this.slopeX = new Float32Array(size);
    this.slopeY = new Float32Array(size);
  }

  draw(slime: Slime, out: Uint8ClampedArray) {
    if (slime.count === 0) return void out.fill(0);
    this.spread(slime);
    this.shape(slime);
    this.light(slime, out);
  }

  private spread(slime: Slime) {
    const { thick, paint, total } = this;
    thick.fill(0);
    paint.fill(0);
    total.fill(0);
    this.pearl.fill(0);
    for (let i = 0; i < slime.count; i++) this.stamp(slime, slime.x[i], slime.y[i], i, SPLAT, 1);
    this.blur(thick, 1);
    this.blur(thick, 1);
    // Uzayan lifler, inceldikçe daralan ipler olarak çizilir.
    for (const { a, b } of slime.fibers) {
      const dx = slime.x[b] - slime.x[a];
      const dy = slime.y[b] - slime.y[a];
      const far = Math.hypot(dx, dy);
      if (far < 1.7) continue;
      // Ortası zaten dolu olan lif görünmez; çizilmez.
      const middle = Math.round((slime.y[a] + dy / 2) / CELL + PAD) * this.columns + Math.round((slime.x[a] + dx / 2) / CELL + PAD);
      if (thick[middle] > EDGE * 1.4) continue;
      const parts = Math.ceil(far / 0.45);
      const radius = Math.max(0.62, 1.25 - far * 0.1);
      for (let n = 1; n < parts; n++) {
        const t = n / parts;
        // Ortası sarkar ve en ince yeridir.
        const waist = 1 - 0.3 * Math.sin(Math.PI * t);
        this.stamp(slime, slime.x[a] + dx * t, slime.y[a] + dy * t, t < 0.5 ? a : b, radius * waist, 0.55);
      }
    }
    for (let at = 0; at < thick.length; at++) {
      if (total[at] < 1e-9) continue;
      const share = 1 / total[at];
      const [r, g, b] = toColor([paint[at * 4] * share, paint[at * 4 + 1] * share, paint[at * 4 + 2] * share, paint[at * 4 + 3] * share]);
      paint[at * 4] = r;
      paint[at * 4 + 1] = g;
      paint[at * 4 + 2] = b;
      this.pearl[at] *= share;
    }
  }

  private stamp(slime: Slime, x: number, y: number, owner: number, radius: number, power: number) {
    const { thick, paint, total, pearl, columns, rows } = this;
    const own = slime.pearl[owner];
    // Boya biraz daha geniş yayılır; kenardaki noktalar da renkli olur.
    const wide = (radius + 0.75) / CELL;
    const inner = (radius / CELL) ** 2;
    const cx = x / CELL + PAD;
    const cy = y / CELL + PAD;
    const p = owner * 4;
    const right = Math.min(columns - 1, Math.floor(cx + wide));
    const bottom = Math.min(rows - 1, Math.floor(cy + wide));
    for (let gy = Math.max(0, Math.ceil(cy - wide)); gy <= bottom; gy++) {
      for (let gx = Math.max(0, Math.ceil(cx - wide)); gx <= right; gx++) {
        const far = (gx - cx) ** 2 + (gy - cy) ** 2;
        const spread = 1 - far / (wide * wide);
        if (spread <= 0) continue;
        const at = gy * columns + gx;
        const q = 1 - far / inner;
        if (q > 0) thick[at] += q * q * q * power;
        const weight = spread * spread * spread * spread;
        total[at] += weight;
        pearl[at] += own * weight * weight;
        for (let c = 0; c < 4; c++) paint[at * 4 + c] += slime.pigment[p + c] * weight;
      }
    }
  }

  /** Kalınlıktan yükseklik ve eğim; parmağın bastığı yer çukurlaşır. */
  private shape(slime: Slime) {
    const { thick, tall, detail, columns, rows, slopeX, slopeY } = this;
    for (let at = 0; at < tall.length; at++) {
      const full = Math.max(0, thick[at] - EDGE * 0.6);
      tall[at] = full / (full + 0.8);
    }
    this.blur(tall, 1);
    detail.set(tall);
    // Geniş yumuşatma slime'ı yastık gibi kabartır; ince ayrıntı üstüne eklenir.
    for (const stride of [2, 3, 4, 4]) this.blur(tall, stride);
    for (let at = 0; at < tall.length; at++) tall[at] = detail[at] * 1.1 + tall[at] * 3.4;
    for (const { x, y } of slime.grips.values()) {
      const reach = 2.4 / CELL;
      const cx = x / CELL + PAD;
      const cy = y / CELL + PAD;
      for (let gy = Math.max(0, Math.ceil(cy - reach)); gy <= Math.min(rows - 1, cy + reach); gy++) {
        for (let gx = Math.max(0, Math.ceil(cx - reach)); gx <= Math.min(columns - 1, cx + reach); gx++) {
          const q = 1 - ((gx - cx) ** 2 + (gy - cy) ** 2) / (reach * reach);
          if (q > 0) tall[gy * columns + gx] -= 0.7 * q * q;
        }
      }
    }
    for (let gy = 1; gy < rows - 1; gy++) {
      for (let gx = 1; gx < columns - 1; gx++) {
        const at = gy * columns + gx;
        slopeX[at] = (tall[at - 1] - tall[at + 1]) / (2 * CELL);
        slopeY[at] = (tall[at - columns] - tall[at + columns]) / (2 * CELL);
      }
    }
  }

  private blur(field: Float32Array, stride: number) {
    const { spare, columns, rows } = this;
    const far = stride * columns;
    spare.fill(0);
    for (let gy = 0; gy < rows; gy++) {
      for (let at = gy * columns + stride, end = (gy + 1) * columns - stride; at < end; at++) spare[at] = (field[at - stride] + 2 * field[at] + field[at + stride]) / 4;
    }
    for (let at = far, end = field.length - far; at < end; at++) field[at] = (spare[at - far] + 2 * spare[at] + spare[at + far]) / 4;
  }

  private light(slime: Slime, out: Uint8ClampedArray) {
    const { thick, paint, pearl, slopeX, slopeY, columns, rows, pixelWidth, pixelHeight } = this;
    const stepX = this.width / pixelWidth / CELL;
    const stepY = this.height / pixelHeight / CELL;
    // Sıvı saydam ve ıslak, hamur mat, köpük pastel görünür.
    const wet = Math.max(0, 1 - slime.firm * 2.4);
    const dry = Math.max(0, slime.firm * 2 - 1);
    const gleam = (1 - 0.75 * dry) * (1 - 0.7 * slime.foam);
    const milk = 0.34 * slime.foam + 0.1 * dry;
    const solid = 1 - 0.3 * wet;
    for (let py = 0, o = 0; py < pixelHeight; py++) {
      const fy = (py + 0.5) * stepY + PAD;
      const gy = Math.min(rows - 2, fy | 0);
      const ty = fy - gy;
      const row = gy * columns;
      const depthTint = 1.05 - 0.16 * (py / pixelHeight);
      for (let px = 0; px < pixelWidth; px++, o += 4) {
        const fx = (px + 0.5) * stepX + PAD;
        const gx = Math.min(columns - 2, fx | 0);
        const tx = fx - gx;
        const a = row + gx;
        const c = a + columns;
        const wa = (1 - tx) * (1 - ty);
        const wb = tx * (1 - ty);
        const wc = (1 - tx) * ty;
        const wd = tx * ty;
        const depth = thick[a] * wa + thick[a + 1] * wb + thick[c] * wc + thick[c + 1] * wd;
        const cover = (depth - EDGE) * 6 + 0.5;
        if (cover <= 0) {
          out[o + 3] = 0;
          continue;
        }
        const sx = slopeX[a] * wa + slopeX[a + 1] * wb + slopeX[c] * wc + slopeX[c + 1] * wd;
        const sy = slopeY[a] * wa + slopeY[a + 1] * wb + slopeY[c] * wc + slopeY[c + 1] * wd;
        const nz = 1 / Math.sqrt(1 + sx * sx + sy * sy);
        const nx = sx * nz;
        const ny = sy * nz;
        const tilt = 1 - nz;
        // Üst kenar gökyüzünü yansıtır, alt kenardan içeri giren ışık parlar: jöle görünümü.
        const sky = Math.max(0, -ny);
        const glow = Math.max(0, ny);
        const spot = Math.max(0, nx * -0.33 + ny * -0.5 + nz * 0.8);
        const side = Math.max(0, nx * 0.5 + ny * 0.42 + nz * 0.757);
        const vein = pearl[a] * wa + pearl[a + 1] * wb + pearl[c] * wc + pearl[c + 1] * wd;
        // Kenarda ışık içeri sızar ve renk açılır; ortası koyu ve dolgundur.
        const thin = Math.min(1, tilt * 1.7);
        const shade = (1.02 - 0.24 * tilt + 0.46 * glow * tilt + Math.max(-0.2, vein) * 0.16 * gleam) * depthTint;
        const shine = gleam * (235 * SHARP[(spot * 256) | 0] + 80 * SOFT[(spot * 256) | 0] * tilt + 90 * SHARP[(side * 256) | 0] * tilt) + 95 * sky * tilt;
        for (let k = 0; k < 3; k++) {
          let base = paint[a * 4 + k] * wa + paint[(a + 1) * 4 + k] * wb + paint[c * 4 + k] * wc + paint[(c + 1) * 4 + k] * wd;
          base += (255 - base) * (milk + 0.16 * thin);
          out[o + k] = base * shade + shine + SHEEN[k] * tilt;
        }
        // Saydam sıvının kenarı daha dolu görünür.
        out[o + 3] = Math.min(1, cover) * Math.min(1, solid + tilt * 0.5) * 255;
      }
    }
  }
}
