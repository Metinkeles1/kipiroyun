import { createRandom } from "../../lib/random.ts";

/** Yolun bir parçası. Yol hep ileri gider: `d` ileri uzaklık, `x` yana kayma, `slope` yana kaymanın eğimidir. */
type Section = { from: number; length: number; x: number; slope: number; nextSlope: number; y: number; nextY: number; lake: boolean };
export type Tree = { d: number; x: number; size: number; kind: number };
export type Thing = { d: number; u: number };
export type Snowman = Thing & { hit: boolean };
export type Lake = { from: number; to: number; x: number; y: number };
export type Gate = { d: number; number: number };
export type Turn = { d: number; side: number };

export const GRAVITY = 15;
export const RAMP = { long: 9, tall: 1.15, half: 2.6 };
/** Buzun sürülebilen yarı eni */
export const ICE_HALF = 22;
const LEAD = 70;
const [SMALLEST, MOST] = [0.32, 0.85];

const ease = (t: number) => t * t * (3 - 2 * t);
export const part = (value: number) => Math.max(0, Math.min(1, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Arabanın o uzaklıktaki en yüksek hızı (metre/saniye) ve yolun yarı eni */
export const topSpeed = (d: number) => 27 + 10 * part(d / 5000);
export const halfWidth = (d: number) => 5.4 - 1.1 * part(d / 4000);

/** Her cihazda aynı, yumuşak rastgele yüzey: 0 ile 1 arası */
export function noise(x: number, y: number) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const dice = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const [tx, ty] = [ease(x - ix), ease(y - iy)];
  return mix(mix(dice(ix, iy), dice(ix + 1, iy), tx), mix(dice(ix, iy + 1), dice(ix + 1, iy + 1), tx), ty);
}

/** Tohumdan kurulan, araba ilerledikçe uzayan sonsuz yol. Arkada kalan silinir. */
export class Road {
  readonly trees: Tree[] = [];
  readonly snowmen: Snowman[] = [];
  readonly ramps: Thing[] = [];
  readonly lakes: Lake[] = [];
  readonly gates: Gate[] = [];
  readonly turns: Turn[] = [];
  private readonly sections: Section[] = [];
  private readonly random: () => number;
  private count = 0;
  private sinceLake = 0;
  private side = 1;
  private gateCount = 0;
  private nextGate = 0;

  constructor(seed: number) {
    this.random = createRandom(seed);
    this.add(-80, 80 + LEAD, 0, 0);
    this.nextGate = this.gap(0);
    this.grow(0);
  }

  /** İki kontrol noktasının arası */
  gap(number: number) {
    return 270 + Math.min(130, number * 7);
  }

  private get end() {
    const last = this.sections[this.sections.length - 1];
    return last.from + last.length;
  }

  /** Yolu ilerisi görünecek kadar uzatır, arkasını bırakır. */
  grow(d: number) {
    while (this.end < d + 320) this.next();
    const behind = d - 70;
    while (this.sections[0].from + this.sections[0].length < behind) this.sections.shift();
    for (const list of [this.trees, this.snowmen, this.ramps, this.gates, this.turns] as { d: number }[][]) {
      let old = 0;
      while (old < list.length && list[old].d < behind) old++;
      if (old) list.splice(0, old);
    }
    while (this.lakes.length && this.lakes[0].to < behind) this.lakes.shift();
  }

  private next() {
    const { random, end } = this;
    const speed = topSpeed(end);
    const hard = part(end / 3500);
    this.count++;
    if (++this.sinceLake > 5) {
      // Göle düz girilir.
      this.sinceLake = 0;
      this.add(end, speed * 2.4, 0, 0);
      return this.add(this.end, 170, 0, 0, true);
    }
    const length = speed * mix(3.2, 2, hard) * (0.9 + random() * 0.4);
    // Virajlar çoğunlukla bir sağa bir sola döner.
    if (random() < 0.8) this.side = -this.side;
    const slope = this.count < 2 ? 0 : this.side * mix(SMALLEST, MOST, random() * mix(0.55, 1, hard));
    this.add(end, length, slope, (random() - 0.5) * length * 0.13);
  }

  private add(from: number, length: number, nextSlope: number, climb: number, lake = false) {
    const last = this.sections[this.sections.length - 1];
    const start = last ? { x: this.x(from), slope: last.nextSlope, y: last.nextY } : { x: 0, slope: 0, y: 0 };
    this.sections.push({ from, length, ...start, nextSlope, nextY: start.y + climb, lake });
    if (lake) this.lakes.push({ from, to: from + length, x: start.x, y: start.y });
    this.furnish(this.sections[this.sections.length - 1]);
  }

  /** Bölümün ağaçlarını, kardan adamlarını, rampasını ve kontrol noktalarını yerleştirir. */
  private furnish({ from, length, slope, nextSlope, lake }: Section) {
    const { random } = this;
    const to = from + length;
    for (let d = from; d < to; d += 5) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const at = Math.min(to - 0.01, d + random() * 5);
          const away = halfWidth(at) + 4.5 + random() ** 1.6 * 46;
          const [size, kind, keep] = [0.75 + random() * 0.75, Math.floor(random() * 2), random()];
          const shore = lake || this.nearLake(at) ? ICE_HALF + 9 : 0;
          if (away < shore || keep > 0.82) continue;
          this.trees.push({ d: at, x: this.x(at) + side * away * Math.hypot(1, this.slope(at)), size, kind });
        }
      }
    }
    this.trees.sort((a, b) => a.d - b.d);
    if (from > 0) {
      const step = lake ? 24 : 34;
      for (let d = from + step / 2; d < to - 8; d += step) {
        if (random() > (lake ? 0.95 : 0.55)) continue;
        this.side = lake ? -this.side : this.side;
        this.snowmen.push({ d, u: lake ? this.side * (4 + random() * 3) : (random() < 0.5 ? -1 : 1) * (halfWidth(d) - 1.3), hit: false });
      }
      if (!lake && from > 150 && Math.abs(nextSlope - slope) < 0.75 && random() < 0.5) {
        const d = from + length * 0.5;
        this.ramps.push({ d, u: (random() - 0.5) * 3 });
        // Rampanın çevresi boş kalır.
        for (let i = this.snowmen.length - 1; i >= 0; i--) if (Math.abs(this.snowmen[i].d - d) < 26) this.snowmen.splice(i, 1);
      }
      if (Math.abs(nextSlope - slope) > 0.75) for (const t of [0.35, 0.5, 0.65]) this.turns.push({ d: from + length * t, side: Math.sign(nextSlope - slope) });
    }
    while (this.nextGate < to) {
      this.gates.push({ d: this.nextGate, number: ++this.gateCount });
      this.nextGate += this.gap(this.gateCount);
    }
  }

  private find(d: number) {
    const { sections } = this;
    for (let i = sections.length - 1; i > 0; i--) if (sections[i].from <= d) return sections[i];
    return sections[0];
  }

  x(d: number) {
    const { from, length, x, slope, nextSlope } = this.find(d);
    const t = part((d - from) / length);
    return x + slope * (d - from) + (nextSlope - slope) * length * (t ** 3 - t ** 4 / 2) + (d - from > length ? (nextSlope - slope) * (d - from - length) : 0);
  }

  slope(d: number) {
    const { from, length, slope, nextSlope } = this.find(d);
    return mix(slope, nextSlope, ease(part((d - from) / length)));
  }

  heading(d: number) {
    return Math.atan(this.slope(d));
  }

  y(d: number) {
    const { from, length, y, nextY } = this.find(d);
    return mix(y, nextY, ease(part((d - from) / length)));
  }

  /** Yolun ortasından dik uzaklık; sağ artıdır. */
  u(x: number, d: number) {
    return (x - this.x(d)) / Math.hypot(1, this.slope(d));
  }

  /** u uzaklığındaki noktanın x yeri */
  at(d: number, u: number) {
    return this.x(d) + u * Math.hypot(1, this.slope(d));
  }

  lakeAt(d: number) {
    return this.lakes.find(({ from, to }) => d >= from && d <= to) ?? null;
  }

  private nearLake(d: number) {
    return this.lakes.some(({ from, to }) => d > from - 14 && d < to + 14);
  }

  /** Karın yüksekliği: yolun yanında tümsekler, uzakta yamaçlar, gölde çukur. */
  ground(d: number, x: number) {
    const u = Math.abs(this.u(x, d));
    const away = part((u - halfWidth(d) - 0.6) / 13);
    const far = Math.max(0, u - 16);
    const land = this.y(d) + ease(away) * (0.5 + noise(x * 0.11, d * 0.11) * 2.4) + far * (0.06 + 0.22 * noise(x * 0.018 + 9, d * 0.018)) + part((u - halfWidth(d)) / 1.4) * noise(x * 0.6, d * 0.6) * 0.35;
    const lake = this.lakes.find(({ from, to }) => d > from - 1 && d < to + 1);
    if (!lake) return land;
    // Kıyı çizgisi düz değildir.
    const shore = ICE_HALF + 3 + noise(d * 0.07, x > lake.x ? 3 : 7) * 6;
    const inside = part(Math.min(d - lake.from, lake.to - d) / 9) * part((shore + 5 - u) / 7);
    return mix(land, lake.y - 0.9, ease(inside));
  }

  /** Arabanın bastığı yükseklik */
  drive(d: number, x: number) {
    if (this.lakeAt(d)) return this.y(d);
    const u = this.u(x, d);
    const base = Math.abs(u) < halfWidth(d) ? this.y(d) : this.ground(d, x);
    const ramp = this.ramps.find((item) => d >= item.d - RAMP.long && d <= item.d && Math.abs(u - item.u) < RAMP.half);
    return base + (ramp ? ((d - ramp.d + RAMP.long) / RAMP.long) * RAMP.tall : 0);
  }
}
