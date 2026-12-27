/** Uzunluk birimi yaklaşık yarım şerittir; z yol boyunca, x yana, y yukarı. Süreler saniyedir. */
export const LANE = 2;
export const STEP = 1 / 120;
export const JUMP_SECONDS = 0.66;
export const JUMP_HEIGHT = 2.3;
export const SLIDE_SECONDS = 0.62;
export const SHIFT_SECONDS = 0.15;
export const FLY_HEIGHT = 5;
export const REGION_LENGTH = 450;

/** low üstünden zıplanır, high altından kayılır, wall ve bus yandan geçilir. */
export type ObstacleKind = "low" | "high" | "wall" | "bus";
export type Lane = -1 | 0 | 1;
export type Obstacle = { kind: ObstacleKind; lane: Lane; z: number; length: number; look: number };
export type Coin = { lane: Lane; z: number; y: number };
export type PowerKind = "magnet" | "shield" | "kite";
export type Power = { kind: PowerKind; lane: Lane; z: number };
export type Street = { obstacles: Obstacle[]; coins: Coin[]; powers: Power[]; next: number; row: number; nextPower: number };

export const LANES: readonly Lane[] = [-1, 0, 1];
const LENGTHS: Record<ObstacleKind, number> = { low: 0.8, high: 0.5, wall: 1.4, bus: 7 };
export const LOW_HEIGHT = 0.85;

/** Koşu yavaş başlar, yaklaşık bir buçuk dakikada en yüksek hıza çıkar. */
export const speedAt = (z: number) => Math.min(27, 12 + Math.max(0, z) / 110);

export const startStreet = (): Street => ({ obstacles: [], coins: [], powers: [], next: 32, row: 0, nextPower: 150 });

/** Sıradaki engel sırası. En az bir şerit hep açık veya atlanabilir kalır; sıra bitince şerit değiştirecek süre vardır. */
export function addRow(street: Street, random: () => number) {
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const { row, next: z } = street;
  const speed = speedAt(z);
  const open = pick(LANES);
  const others = LANES.filter((lane) => lane !== open);
  // İlk sıralar tek engelle öğretir: önce kaçma, sonra zıplama, sonra kayma.
  const kinds: [Lane, ObstacleKind][] =
    row < 2 ? [[0, "wall"]]
    : row < 4 ? LANES.map((lane) => [lane, "low"])
    : row < 6 ? LANES.map((lane) => [lane, "high"])
    : others.filter((_, i) => i === 0 || random() < Math.min(0.9, 0.45 + row * 0.012)).map((lane) => [lane, pick(["wall", "wall", "bus", "bus", "low", "high"] as const)]);
  if (row >= 8 && random() < Math.min(0.6, 0.2 + row * 0.01)) kinds.push([open, pick(["low", "high"] as const)]);
  let end = z;
  for (const [lane, kind] of kinds) {
    street.obstacles.push({ kind, lane, z, length: LENGTHS[kind], look: Math.floor(random() * 3) });
    end = Math.max(end, z + LENGTHS[kind]);
  }

  // Altınlar geçilebilen şeridi gösterir.
  const path = row < 2 ? pick([-1, 1] as const) : row < 6 ? 0 : open;
  const onPath = kinds.find(([lane]) => lane === path)?.[1];
  if (random() < 0.75 || row < 6) {
    for (let i = -3; i <= 3; i++) {
      // Kavis, zıplayışın yolunu izler.
      const reach = (speed * JUMP_SECONDS) / 2;
      const dz = onPath === "low" ? (i / 3.4) * reach : i * 1.5;
      const y = onPath === "low" ? JUMP_HEIGHT * (1 - (dz / reach) ** 2) + 0.7 : 0.7;
      street.coins.push({ lane: path, z: z + 0.4 + dz, y });
    }
  }
  const gap = speed * (Math.max(0.78, 1.45 - row * 0.012) + random() * 0.35);
  if (z >= street.nextPower) {
    street.powers.push({ kind: pick(["magnet", "shield", "kite"] as const), lane: pick(LANES), z: end + gap * 0.5 });
    street.nextPower = z + speed * (14 + random() * 8);
  }
  street.next = end + gap;
  street.row++;
}

export type Body = { x: number; y: number; z: number; sliding: boolean };
/** Hafif sürtünme çarpma sayılmaz. */
export function hits({ x, y, z, sliding }: Body, { kind, lane, z: from, length }: Obstacle) {
  if (z < from - 0.25 || z > from + length + 0.15 || Math.abs(x - lane * LANE) > 1.05) return false;
  if (kind === "low") return y < LOW_HEIGHT;
  if (kind === "high") return !sliding && y < 4;
  return y < 4;
}
