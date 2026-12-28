/**
 * Yumuşak slime: birbirini iten tanecikler ve aralarındaki lifler. Kıvam (`firm`) her şeyi değiştirir:
 * 0 su gibi akar, 0.5 uzayan slime'dır, 1 oyun hamuru gibi verilen şekilde durur.
 * Bir birim, iki taneciğin dinlenme uzaklığıdır; y aşağı doğru büyür. Her adım saniyenin 60'ta biridir.
 */
export type Point = { x: number; y: number };

/** Boya oranları: kırmızı, sarı, mavi, siyah. Hepsi 0 ise slime beyazdır. */
export type Pigment = readonly [red: number, yellow: number, blue: number, black: number];

export type Topping = { kind: number; x: number; y: number; angle: number; seed: number; /** Kavanozdan düşerken hızı; slime'a konunca 0 */ fall: number };
export type Bubble = { x: number; y: number; size: number; grown: number };
type Grip = { x: number; y: number; members: { index: number; dx: number; dy: number; force: number }[] };

/** Kabın iç kenarı ve alt köşelerinin yuvarlaklığı */
export const WALL = 1.7;
export const CORNER = 5;
export const MAX = 420;
/** Slime sayılması için kapta olması gereken en az tanecik */
export const ENOUGH = 130;
export const MAX_TOPPINGS = 140;
/** Tutkal tek başına cıvıktır. */
export const START_FIRM = 0.25;
const GLUE: Pigment = [0, 0, 0, 0];
const WATER: Pigment = [0, 0, 0.07, 0];
/** Bir adımlık dökmenin kıvamı, köpüğü ve boyayı değiştirme payı */
const THICKEN = 0.0024;
const FLUFF = 0.007;
const TINT = 0.13;
const MAX_BUBBLES = 7;

const REACH = 2;
const BOND = 1.9;
const GRAVITY = 0.012;
const MIX = 0.3;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
/** Kıvama göre değer: sıvı, slime ve hamur hâli arasında geçiş */
const byFirm = (firm: number, liquid: number, slime: number, dough: number) =>
  firm < 0.5 ? mix(liquid, slime, firm * 2) : mix(slime, dough, firm * 2 - 1);

export class Slime {
  count = 0;
  readonly x = new Float32Array(MAX);
  readonly y = new Float32Array(MAX);
  /** Her taneciğin dört boyası art arda durur. */
  readonly pigment = new Float32Array(MAX * 4);
  /** Uçları a ve b olan lifler; uzun olanlar ince ip olarak çizilir. */
  readonly fibers: { a: number; b: number; rest: number }[] = [];
  readonly toppings: Topping[] = [];
  readonly bubbles: Bubble[] = [];
  readonly grips = new Map<number, Grip>();
  firm = START_FIRM;
  /** Köpük: 0 yok, 1 pofuduk */
  foam = 0;
  /** Sedefli damarlar: her taneciğin kendi parlaklığı vardır, uzayınca çizgi olur. */
  readonly pearl = new Float32Array(MAX);
  /** Bu adımda ne kadar hareket oldu */
  motion = 0;
  /** Kendiliğinden yüzeye çıkıp patlayan kabarcıklar; sahne okuyup boşaltır. */
  readonly popped: Bubble[] = [];

  width: number;
  height: number;
  private random: () => number;
  private vx = new Float32Array(MAX);
  private vy = new Float32Array(MAX);
  private oldX = new Float32Array(MAX);
  private oldY = new Float32Array(MAX);
  private density = new Float32Array(MAX);
  private near = new Float32Array(MAX);
  private tied = new Uint8Array(MAX * MAX);
  private pairs: number[] = [];
  private kneaded = 0;
  private portion = 0;

  constructor(width: number, height: number, random: () => number = Math.random) {
    this.width = width;
    this.height = height;
    this.random = random;
    this.reset();
  }

  /** Boş kap */
  reset() {
    this.count = 0;
    for (let i = 0; i < MAX; i++) this.pearl[i] = this.random() * 2 - 1;
    this.vx.fill(0);
    this.vy.fill(0);
    this.tied.fill(0);
    this.fibers.length = 0;
    this.toppings.length = 0;
    this.bubbles.length = 0;
    this.grips.clear();
    this.firm = START_FIRM;
    this.foam = 0;
    this.motion = 0;
    this.kneaded = 0;
    this.portion = 0;
  }

  /** Ekran dönünce slime yeni kabın dibine oturur. */
  resize(width: number, height: number) {
    const dx = (width - this.width) / 2;
    const dy = height - this.height;
    for (let i = 0; i < this.count; i++) {
      this.x[i] += dx;
      this.y[i] += dy;
    }
    for (const thing of [...this.toppings, ...this.bubbles]) {
      thing.x += dx;
      thing.y += dy;
    }
    this.width = width;
    this.height = height;
    this.grips.clear();
  }

  /** Parmak bir avuç tutar; sıvı parmaktan akar, hamur koca parça olarak gelir. */
  grab(id: number, { x, y }: Point) {
    const radius = byFirm(this.firm, 1.8, 2.9, 3.3);
    const strength = byFirm(this.firm, 0.14, 0.42, 0.5);
    const members: Grip["members"] = [];
    for (let i = 0; i < this.count; i++) {
      const dx = this.x[i] - x;
      const dy = this.y[i] - y;
      const near = 1 - Math.hypot(dx, dy) / radius;
      if (near > 0) members.push({ index: i, dx: dx * 0.75, dy: dy * 0.75, force: strength * (0.35 + 0.65 * near) });
    }
    this.grips.set(id, { x, y, members });
    return members.length > 0;
  }

  move(id: number, { x, y }: Point) {
    const grip = this.grips.get(id);
    if (grip) Object.assign(grip, { x, y });
  }

  release(id: number) {
    this.grips.delete(id);
  }

  /** Tutkal akıtır; kap doluysa false döner. */
  glue(x: number, y: number) {
    return this.stream(x, y, GLUE, 0.8);
  }

  /** Su kaba damla damla akar, slime cıvıklaşır, rengi biraz açılır. */
  water(x: number, y: number) {
    this.firm = Math.max(0, this.firm - THICKEN);
    for (let at = 0; at < this.count * 4; at++) this.pigment[at] *= 0.9994;
    return this.stream(x, y, WATER, 0.35);
  }

  /** Nişasta suyu çeker, slime katılaşır. */
  starch() {
    if (this.count > 0) this.firm = Math.min(1, this.firm + THICKEN);
  }

  fluff() {
    if (this.count > 0) this.foam = Math.min(1, this.foam + FLUFF);
  }

  /** Boya, döküldüğü yerin üstünü boyar; karıştırınca yayılır. Beyaz öteki boyaları açar. */
  tint(x: number, dye: Pigment) {
    const y = this.top(x) + 1;
    const { pigment } = this;
    const strength = dye.reduce((sum, value) => sum + value, 0);
    for (let i = 0; i < this.count; i++) {
      const near = 1 - Math.hypot(this.x[i] - x, this.y[i] - y) / 3.4;
      // Boyanın azı bütün karışıma sızar; dökmeye devam ettikçe renk koyulaşır.
      const share = TINT * (0.05 + Math.max(0, near) * 2);
      let sum = 0;
      for (let c = 0; c < 4; c++) sum += pigment[i * 4 + c] = strength === 0 ? pigment[i * 4 + c] * (1 - share) : pigment[i * 4 + c] + dye[c] * share;
      if (sum > 1) for (let c = 0; c < 4; c++) pigment[i * 4 + c] /= sum;
    }
  }

  /** Kaşık: önündeki slime'ı sürükler ve bütün karışımın rengini eşitler. */
  stir(x: number, y: number, dx: number, dy: number) {
    const speed = Math.min(1, Math.hypot(dx, dy));
    if (speed < 0.01 || this.count === 0) return;
    let touched = 0;
    for (let i = 0; i < this.count; i++) {
      const near = 1 - Math.hypot(this.x[i] - x, this.y[i] - y) / 3.2;
      if (near <= 0) continue;
      touched++;
      const drag = Math.min(1, near * 1.6) * byFirm(this.firm, 0.5, 0.42, 0.3);
      this.vx[i] += (Math.max(-0.7, Math.min(0.7, dx)) - this.vx[i]) * drag;
      this.vy[i] += (Math.max(-0.7, Math.min(0.7, dy)) - this.vy[i]) * drag;
    }
    if (touched < 4) return;
    const mean = this.mean();
    const share = 0.022 * speed + 0.004;
    for (let i = 0; i < this.count; i++) for (let c = 0; c < 4; c++) this.pigment[i * 4 + c] += (mean[c] - this.pigment[i * 4 + c]) * share;
  }

  /** Bütün slime'ın ortalama boyası */
  mean(): Pigment {
    const mean: [number, number, number, number] = [0, 0, 0, 0];
    for (let i = 0; i < this.count; i++) for (let c = 0; c < 4; c++) mean[c] += this.pigment[i * 4 + c] / this.count;
    return mean;
  }

  private stream(x: number, y: number, pigment: Pigment, rate: number) {
    if (this.count >= MAX) return false;
    this.portion += rate;
    if (this.portion < 1) return true;
    this.portion -= 1;
    const i = this.count++;
    this.x[i] = x + (this.random() - 0.5) * 0.7;
    this.y[i] = y;
    this.vx[i] = 0;
    this.vy[i] = 0.3;
    this.pigment.set(pigment, i * 4);
    return true;
  }

  /** Verilen x'te slime'ın en üst noktası; malzemeler buraya düşer. */
  top(x: number) {
    let top = this.height - WALL;
    for (let i = 0; i < this.count; i++) if (Math.abs(this.x[i] - x) < 0.9) top = Math.min(top, this.y[i]);
    return top;
  }

  /** Kavanozdan bir süs düşer, slime'ın içine karışır. */
  sprinkle(kind: number, x: number, y: number) {
    this.toppings.push({ kind, x: x + (this.random() - 0.5) * 2.4, y, angle: this.random() * 6.28, seed: this.random(), fall: 0.25 });
    if (this.toppings.length > MAX_TOPPINGS) this.toppings.shift();
  }

  /** Dokunulan yerdeki kabarcığı patlatır. */
  pop({ x, y }: Point): Bubble | null {
    const index = this.bubbles.findIndex((bubble) => bubble.grown > 0.5 && Math.hypot(bubble.x - x, bubble.y - y) < bubble.size + 0.8);
    return index < 0 ? null : this.burst(index);
  }

  step() {
    const { x, y, vx, vy, oldX, oldY } = this;
    this.findPairs();
    this.shareSpeed();
    const drag = byFirm(this.firm, 0.995, 0.985, 0.95);
    for (let i = 0; i < this.count; i++) {
      oldX[i] = x[i];
      oldY[i] = y[i];
      vy[i] += GRAVITY;
      x[i] += vx[i] *= drag;
      y[i] += vy[i] *= drag;
    }
    this.pullFibers();
    this.relax();
    this.follow();
    this.stayInside();
    let moved = 0;
    for (let i = 0; i < this.count; i++) {
      vx[i] = Math.max(-0.8, Math.min(0.8, x[i] - oldX[i]));
      vy[i] = Math.max(-0.8, Math.min(0.8, y[i] - oldY[i]));
      moved += Math.hypot(vx[i], vy[i]);
    }
    this.motion = moved / Math.max(1, this.count);
    this.dropToppings();
    this.carry(this.toppings);
    this.liftBubbles();
  }

  private dropToppings() {
    for (let t = this.toppings.length - 1; t >= 0; t--) {
      const topping = this.toppings[t];
      if (topping.fall === 0) continue;
      topping.fall += GRAVITY;
      topping.y += topping.fall;
      topping.angle += 0.08;
      // Her süs başka derinliğe girer.
      const floor = this.top(topping.x);
      const bed = floor + 0.6 + topping.seed * Math.max(0, this.height - WALL - floor - 1);
      if (topping.y >= bed) topping.fall = 0;
      else if (topping.y > floor) topping.fall *= 0.82;
      if (this.count === 0 && topping.y > this.height - WALL) this.toppings.splice(t, 1);
    }
  }

  /** Birbirine yakın tanecikler; kareli ağ sayesinde hepsi hepsine bakmaz. */
  private findPairs() {
    const { x, y, pairs } = this;
    const columns = Math.ceil(this.width / REACH) + 2;
    const cells = new Map<number, number[]>();
    pairs.length = 0;
    for (let i = 0; i < this.count; i++) {
      const cell = Math.floor(x[i] / REACH) + 1 + (Math.floor(y[i] / REACH) + 1) * columns;
      for (const next of [cell - columns - 1, cell - columns, cell - columns + 1, cell - 1, cell, cell + 1, cell + columns - 1, cell + columns, cell + columns + 1]) {
        for (const j of cells.get(next) ?? []) {
          const dx = x[i] - x[j];
          const dy = y[i] - y[j];
          if (dx * dx + dy * dy < REACH * REACH) pairs.push(j, i);
        }
      }
      const own = cells.get(cell);
      if (own) own.push(i);
      else cells.set(cell, [i]);
    }
  }

  /** Komşular hızlarını paylaşır (kıvam); farklı hızda gidenlerin boyası da karışır. */
  private shareSpeed() {
    const { pairs, x, y, vx, vy, pigment, tied, fibers } = this;
    const viscosity = byFirm(this.firm, 0.015, 0.14, 0.3);
    const sticky = this.firm > 0.14;
    // Sıvıda boya kendiliğinden yayılır.
    const seep = byFirm(this.firm, 0.006, 0.0008, 0);
    for (let p = 0; p < pairs.length; p += 2) {
      const i = pairs[p];
      const j = pairs[p + 1];
      const far = Math.hypot(x[i] - x[j], y[i] - y[j]);
      const near = 1 - far / REACH;
      const dvx = vx[j] - vx[i];
      const dvy = vy[j] - vy[i];
      const share = viscosity * near;
      vx[i] += dvx * share;
      vy[i] += dvy * share;
      vx[j] -= dvx * share;
      vy[j] -= dvy * share;
      if (sticky && far < BOND && !tied[i * MAX + j]) {
        tied[i * MAX + j] = 1;
        fibers.push({ a: i, b: j, rest: Math.max(0.85, far) });
      }
      const blend = Math.min(0.12, seep + MIX * near * (Math.abs(dvx) + Math.abs(dvy)));
      if (blend < 0.0008) continue;
      for (let c = 0; c < 4; c++) {
        const change = (pigment[j * 4 + c] - pigment[i * 4 + c]) * blend;
        pigment[i * 4 + c] += change;
        pigment[j * 4 + c] -= change;
      }
    }
  }

  /** Lifler çekince uzar ve yeni boyuna alışır; slime'da uzun ip olur, hamurda çabuk kopar. */
  private pullFibers() {
    const { x, y, fibers, tied, firm } = this;
    const strength = byFirm(firm, 0, 0.034, 0.42);
    const give = byFirm(firm, 0.3, 0.05, 0.3);
    const flow = byFirm(firm, 0.6, 0.085, 0.02);
    const longest = firm < 0.14 ? 0 : byFirm(firm, 2, 7.5, 2.7);
    for (let f = fibers.length - 1; f >= 0; f--) {
      const fiber = fibers[f];
      const { a, b } = fiber;
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const far = Math.hypot(dx, dy) || 0.001;
      if (far > longest) {
        tied[a * MAX + b] = 0;
        fibers[f] = fibers[fibers.length - 1];
        fibers.pop();
        continue;
      }
      const high = fiber.rest * (1 + give);
      const low = fiber.rest * (1 - give);
      if (far > high) fiber.rest += flow * (far - high);
      else if (far < low) fiber.rest = Math.max(0.8, fiber.rest - flow * (low - far));
      const pull = (strength * 0.5 * (far - fiber.rest)) / far;
      x[a] += dx * pull;
      y[a] += dy * pull;
      x[b] -= dx * pull;
      y[b] -= dy * pull;
    }
  }

  /** Sıkışan yer iter, seyrelen yer hafifçe çeker; hacmi korur. */
  private relax() {
    const { pairs, x, y, density, near } = this;
    const goal = 2.7 - this.foam * 0.75;
    const cling = byFirm(this.firm, 0.012, 0.03, 0.02);
    for (let round = 0; round < 2; round++) {
      density.fill(0);
      near.fill(0);
      for (let p = 0; p < pairs.length; p += 2) {
        const i = pairs[p];
        const j = pairs[p + 1];
        const q = 1 - Math.hypot(x[j] - x[i], y[j] - y[i]) / REACH;
        if (q <= 0) continue;
        density[i] += q * q;
        density[j] += q * q;
        near[i] += q * q * q;
        near[j] += q * q * q;
      }
      for (let p = 0; p < pairs.length; p += 2) {
        const i = pairs[p];
        const j = pairs[p + 1];
        const dx = x[j] - x[i];
        const dy = y[j] - y[i];
        const far = Math.hypot(dx, dy) || 0.001;
        const q = 1 - far / REACH;
        if (q <= 0) continue;
        const crowd = density[i] + density[j] - 2 * goal;
        const push = (crowd > 0 ? 0.07 : cling) * crowd * q + 0.07 * (near[i] + near[j]) * q * q;
        const share = (Math.max(-0.05, Math.min(0.3, push)) * 0.5) / far;
        x[i] -= dx * share;
        y[i] -= dy * share;
        x[j] += dx * share;
        y[j] += dy * share;
      }
    }
  }

  private follow() {
    const { x, y } = this;
    const slip = byFirm(this.firm, 2.4, 12, 9);
    for (const grip of this.grips.values()) {
      grip.members = grip.members.filter(({ index, dx, dy, force }) => {
        const toX = grip.x + dx - x[index];
        const toY = grip.y + dy - y[index];
        const far = Math.hypot(toX, toY);
        const pull = force * Math.min(1, 1.5 / (far || 1));
        x[index] += toX * pull;
        y[index] += toY * pull;
        return far < slip;
      });
    }
  }

  /** Kabın yanları düz, alt köşeleri yuvarlaktır. */
  private stayInside() {
    const { x, y, oldX, oldY } = this;
    const left = WALL + CORNER;
    const right = this.width - WALL - CORNER;
    const low = this.height - WALL - CORNER;
    const hold = byFirm(this.firm, 0.02, 0.93, 0.5);
    const stuck = byFirm(this.firm, 0, 0.93, 0);
    for (let i = 0; i < this.count; i++) {
      x[i] = Math.max(WALL, Math.min(this.width - WALL, x[i]));
      y[i] = Math.max(WALL, Math.min(this.height - WALL, y[i]));
      const cx = x[i] < left ? left : x[i] > right ? right : x[i];
      if (y[i] > low && cx !== x[i]) {
        const dx = x[i] - cx;
        const dy = y[i] - low;
        const far = Math.hypot(dx, dy);
        if (far > CORNER) {
          x[i] = cx + (dx / far) * CORNER;
          y[i] = low + (dy / far) * CORNER;
        }
      }
      // Slime kabın dibine yapışır; çekince kalkmak yerine uzar.
      if (y[i] > this.height - WALL - 0.9) {
        x[i] += (oldX[i] - x[i]) * hold;
        if (y[i] < oldY[i]) y[i] += (oldY[i] - y[i]) * stuck;
      }
    }
  }

  /** Süsler ve kabarcıklar altlarındaki parçalarla birlikte gider. */
  private carry(things: { x: number; y: number; angle?: number; fall?: number }[]) {
    if (this.motion < 0.0004 || this.count === 0) return;
    const { x, y, oldX, oldY } = this;
    for (const thing of things) {
      if (thing.fall) continue;
      let sum = 0;
      let dx = 0;
      let dy = 0;
      let turn = 0;
      let nearest = 0;
      let best = Infinity;
      for (let i = 0; i < this.count; i++) {
        const ax = oldX[i] - thing.x;
        const ay = oldY[i] - thing.y;
        const far = ax * ax + ay * ay;
        if (far < best) {
          best = far;
          nearest = i;
        }
        if (far > 2.2) continue;
        const weight = (1 - far / 2.2) ** 2;
        const mx = x[i] - oldX[i];
        const my = y[i] - oldY[i];
        sum += weight;
        dx += mx * weight;
        dy += my * weight;
        turn += (ax * my - ay * mx) * weight;
      }
      if (sum > 0) {
        thing.x += dx / sum;
        thing.y += dy / sum;
        if (thing.angle !== undefined) thing.angle += turn / sum;
      }
      if (best > 0.5) {
        thing.x += (x[nearest] - thing.x) * 0.2;
        thing.y += (y[nearest] - thing.y) * 0.2;
      }
    }
  }

  /** Yoğurdukça ve su döktükçe içine hava girer; kabarcık kıvama göre yükselir, yüzeyde patlar. */
  private liftBubbles() {
    this.kneaded += this.motion > 0.02 ? this.motion : 0;
    if (this.kneaded > 2.2 && this.bubbles.length < MAX_BUBBLES && this.count > ENOUGH) {
      this.kneaded = 0;
      const i = Math.floor(this.random() * this.count);
      if (this.density[i] > 2) this.bubbles.push({ x: this.x[i], y: this.y[i], size: 0.35 + this.random() * 0.65, grown: 0 });
    }
    this.carry(this.bubbles);
    const rise = byFirm(this.firm, 0.06, 0.012, 0.001);
    for (let b = this.bubbles.length - 1; b >= 0; b--) {
      const bubble = this.bubbles[b];
      bubble.grown = Math.min(1, bubble.grown + 0.03);
      bubble.y -= rise * (0.6 + bubble.size * 0.6);
      if (bubble.grown === 1 && bubble.y < this.top(bubble.x) + bubble.size * 0.5) this.popped.push(this.burst(b));
    }
  }

  private burst(index: number): Bubble {
    const [bubble] = this.bubbles.splice(index, 1);
    for (let i = 0; i < this.count; i++) {
      const dx = this.x[i] - bubble.x;
      const dy = this.y[i] - bubble.y;
      const far = Math.hypot(dx, dy);
      if (far < 0.01 || far > 3) continue;
      const push = (0.2 * bubble.size * (1 - far / 3)) / far;
      this.vx[i] += dx * push;
      this.vy[i] += dy * push;
    }
    return bubble;
  }
}
