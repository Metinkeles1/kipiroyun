/**
 * Kedinin yol bulma yöntemi ganlvtech/phaser-catch-the-cat projesinden uyarlanmıştır.
 * MIT License, Copyright (c) 2021 Ganlv. Lisans metni: public/lisanslar.txt
 */
import type { DayKey } from "../../lib/day.ts";
import { difficulty } from "../../lib/level.ts";
import { createRandom, dailySeed } from "../../lib/random.ts";

export const SIZE = 9;
export const LEVELS = 30;
const CELLS = SIZE * SIZE;
export const START = Math.floor(CELLS / 2);

/** Petek düzeni: tek numaralı sıralar yarım hücre sağdadır. */
export const neighbors = Array.from({ length: CELLS }, (_, cell) => {
  const [column, row] = [cell % SIZE, Math.floor(cell / SIZE)];
  const shift = row % 2;
  return [[-1, 0], [1, 0], [shift - 1, -1], [shift, -1], [shift - 1, 1], [shift, 1]]
    .map(([dx, dy]) => [column + dx, row + dy])
    .filter(([x, y]) => x >= 0 && x < SIZE && y >= 0 && y < SIZE)
    .map(([x, y]) => y * SIZE + x);
});
/** Hücrenin ortası; birim bir hücre genişliğidir. */
const ROW = 0.866;
export const HEIGHT = (SIZE - 1) * ROW + 1;
export const spot = (cell: number) => {
  const row = Math.floor(cell / SIZE);
  return { x: (cell % SIZE) + (row % 2) / 2 + 0.5, y: row * ROW + 0.5 };
};

/**
 * Dokunulan noktanın hücresi, dışarıdaysa -1. Kedinin üstüne çalı dikilmez; bu yüzden kedinin
 * yalnızca tam ortası kediye sayılır, kenarına dokunmak o yöndeki komşu hücreyi seçer.
 */
export function pickCell(cat: number, x: number, y: number): number {
  const reach = (cell: number) => Math.hypot(spot(cell).x - x, spot(cell).y - y);
  let best = -1;
  for (let cell = 0; cell < CELLS; cell++) {
    if (cell === cat && reach(cell) > 0.22) continue;
    if (reach(cell) < (best === -1 ? 0.85 : reach(best))) best = cell;
  }
  return best;
}
export const isEdge = (cell: number) => neighbors[cell].length < 6;

export type State = { walls: readonly boolean[]; cat: number };
export type Outcome = "playing" | "caught" | "escaped";

/** Her hücrenin kenara uzaklığı ve oraya giden en kısa yol sayısı; ulaşılmayan hücre Infinity. */
export function measure(walls: readonly boolean[]) {
  const distance = Array<number>(CELLS).fill(Infinity);
  const routes = Array<number>(CELLS).fill(0);
  const queue: number[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    if (walls[cell] || !isEdge(cell)) continue;
    distance[cell] = 0;
    routes[cell] = 1;
    queue.push(cell);
  }
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    for (const near of neighbors[cell]) {
      if (walls[near]) continue;
      if (distance[near] === Infinity) {
        distance[near] = distance[cell] + 1;
        queue.push(near);
      }
      if (distance[near] === distance[cell] + 1) routes[near] += routes[cell];
    }
  }
  return { distance, routes };
}

export function outcome({ walls, cat }: State): Outcome {
  if (isEdge(cat)) return "escaped";
  return measure(walls).distance[cat] === Infinity ? "caught" : "playing";
}

/** Kedi en yakın kenara koşar; seçenek çoksa önünde daha çok yol olanı seçer. */
function run(walls: readonly boolean[], cat: number) {
  const map = measure(walls);
  if (map.distance[cat] === Infinity) return { cat, map };
  let to = -1;
  for (const near of neighbors[cat]) {
    if (map.distance[near] === map.distance[cat] - 1 && (to === -1 || map.routes[near] > map.routes[to])) to = near;
  }
  return { cat: to, map };
}

/** Çalı diker, ardından kedi bir adım atar. Kural dışı hamlede null. */
export function play({ walls, cat }: State, cell: number): State | null {
  if (!(cell >= 0 && cell < CELLS) || walls[cell] || cell === cat) return null;
  const next = [...walls];
  next[cell] = true;
  return { walls: next, cat: run(next, cat).cat };
}

const BEAM = 8;

/** Kediyi en çok `limit` çalıyla yakalayan hamleleri arar; bulamazsa null. */
export function solve(start: State, limit = 14): number[] | null {
  let beam = [{ state: start, moves: [] as number[] }];
  for (let turn = 0; turn < limit; turn++) {
    const options: { state: State; moves: number[]; value: number }[] = [];
    for (const { state, moves } of beam) {
      for (let cell = 0; cell < CELLS; cell++) {
        if (state.walls[cell] || cell === state.cat) continue;
        const walls = [...state.walls];
        walls[cell] = true;
        const { cat, map } = run(walls, state.cat);
        if (map.distance[cat] === Infinity) return [...moves, cell];
        if (isEdge(cat)) continue;
        const value = map.distance[cat] * 4 - Math.log2(map.routes[cat]);
        options.push({ state: { walls, cat }, moves: [...moves, cell], value });
      }
    }
    options.sort((a, b) => b.value - a.value);
    beam = options.slice(0, BEAM);
    if (beam.length === 0) return null;
  }
  return null;
}

export type Garden = { start: State; best: number };

/** Yalnızca kedinin yakalanabildiği bahçe çıkar; ilk bölümlerde birkaç çalı yeter. */
export function createGarden(day: DayKey): Garden {
  const bushes = difficulty(day, [8, 13, 12, 11, 11, 10, 9], [18, 16, 15, 14, 13, 12, 11, 10, 9, 8], LEVELS);
  const limit = difficulty(day, [13, 7, 8, 9, 9, 10, 11], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], LEVELS);
  for (let attempt = 0; ; attempt++) {
    const random = createRandom(dailySeed(day, 1300 + attempt));
    const walls = Array<boolean>(CELLS).fill(false);
    for (let left = bushes; left > 0; ) {
      const cell = Math.floor(random() * CELLS);
      if (walls[cell] || cell === START) continue;
      walls[cell] = true;
      left--;
    }
    const start = { walls, cat: START };
    if (outcome(start) !== "playing") continue;
    const moves = solve(start, limit);
    if (moves && moves.length >= Math.min(6, limit - 1)) return { start, best: moves.length };
  }
}
