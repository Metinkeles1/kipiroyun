import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { LEVELS, START, createGarden, isEdge, neighbors, outcome, pickCell, play, solve, spot } from "../src/games/kediyi-yakala/rules.ts";
import { Session } from "../src/games/kediyi-yakala/session.ts";

neighbors.forEach((near, cell) => near.forEach((other) => assert.ok(neighbors[other].includes(cell), "komşuluk karşılıklıdır")));
assert.equal(neighbors[START].length, 6);
assert.ok(!isEdge(START));

// Kedinin yanına, kediye yakın dokunulsa bile komşu hücre seçilir.
for (const cat of [START, START + 9, START - 9]) {
  const middle = spot(cat);
  assert.equal(pickCell(cat, middle.x, middle.y), cat);
  for (const near of neighbors[cat]) {
    const { x, y } = spot(near);
    for (const part of [0.25, 0.4, 0.6, 1, 1.3]) assert.equal(pickCell(cat, middle.x + (x - middle.x) * part, middle.y + (y - middle.y) * part), near);
  }
}
for (let cell = 0; cell < 81; cell++) if (cell !== START) assert.equal(pickCell(START, spot(cell).x + 0.3, spot(cell).y - 0.3), cell);
assert.equal(pickCell(START, -2, 4), -1);

const days = [
  ...Array.from({ length: LEVELS }, (_, i) => levelKey(i + 1)),
  ...Array.from({ length: 730 }, (_, i) => dayFromNumber(dayNumber("2026-12-26") + i)),
];
let slowest = 0;
const best: number[] = [];
for (const day of days) {
  const startedAt = performance.now();
  const { start, best: moves } = createGarden(day);
  slowest = Math.max(slowest, performance.now() - startedAt);
  best.push(moves);
  let state = start;
  for (const cell of solve(start)!) {
    assert.equal(outcome(state), "playing");
    state = play(state, cell)!;
  }
  assert.equal(outcome(state), "caught", `${day}: kedi yakalanamıyor`);
}

const session = new Session(levelKey(1));
assert.equal(session.plant(START), false, "kedinin üstüne çalı dikilmez");
const far = session.state.walls.findIndex((wall) => !wall);
assert.ok(session.plant(far));
assert.equal(session.plant(far), false);
assert.deepEqual(new Session(levelKey(1), JSON.parse(JSON.stringify(session.save()))).state, session.state);
// Rastgele yerlere diken oyuncudan kedi kaçar.
let escapes = 0;
for (let level = 21; level <= 30; level++) {
  const careless = new Session(levelKey(level));
  for (let cell = 0; careless.status.outcome === "playing"; cell++) careless.plant(cell);
  if (careless.status.outcome === "escaped") escapes++;
}
assert.ok(escapes >= 8, `dikkatsiz oyuncudan ${escapes} kez kaçtı`);
console.log(`Kediyi Yakala: ${days.length} bahçe çözüldü, ${Math.min(...best)}–${Math.max(...best)} çalı, bölümler ${best.slice(0, LEVELS).join(" ")}, en yavaş kurulum ${slowest.toFixed(0)} ms.`);
