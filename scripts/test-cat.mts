import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { LEVELS, START, createGarden, isEdge, neighbors, outcome, play, solve } from "../src/games/kediyi-yakala/rules.ts";
import { Session } from "../src/games/kediyi-yakala/session.ts";

neighbors.forEach((near, cell) => near.forEach((other) => assert.ok(neighbors[other].includes(cell), "komşuluk karşılıklıdır")));
assert.equal(neighbors[START].length, 6);
assert.ok(!isEdge(START));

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
