import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { LANE, LANES, speedAt, type Lane } from "../src/games/mahalle-kosusu/rules.ts";
import { Session, type SessionEvent } from "../src/games/mahalle-kosusu/session.ts";

const DAY = "2026-12-28";
const FRAME = 1 / 60;

/** Sıradaki engeli `notice` saniye kala gören, `slip` olasılıkla hiç tepki vermeyen oyuncu */
function play(seed: number, notice: number, slip: number, limit: number) {
  const session = new Session(DAY, seed);
  const random = createRandom(seed + 99);
  const seen = new Map<string, number>();
  session.subscribe((event: SessionEvent) => {
    const key = event.type === "power" ? event.kind : event.type;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  });
  session.start(seed);
  const missed = new Map<number, boolean>();
  let time = 0;
  for (; time < limit && session.status.phase === "running"; time += FRAME) {
    session.update(FRAME);
    const { obstacles } = session.street;
    const ahead = obstacles.filter(({ z, length }) => z + length > session.z - 0.2).sort((a, b) => a.z - b.z);
    const row = ahead.filter(({ z }) => z === ahead[0]?.z);
    if (row.length === 0 || row[0].z - session.z > session.speed * notice) continue;
    if (!missed.has(row[0].z)) missed.set(row[0].z, random() < slip);
    if (missed.get(row[0].z)) continue;
    const on = (lane: Lane) => row.find((obstacle) => obstacle.lane === lane)?.kind;
    const isTall = (lane: Lane) => on(lane) === "wall" || on(lane) === "bus";
    if (isTall(session.lane) && session.z < row[0].z) {
      const goal = LANES.filter((lane) => !isTall(lane)).sort((a, b) => Math.abs(a - session.lane) - Math.abs(b - session.lane))[0];
      if (Math.abs(session.x - session.lane * LANE) < 0.1) session.move(goal < session.lane ? "left" : "right");
      continue;
    }
    const left = (row[0].z - session.z) / session.speed;
    if (on(session.lane) === "low" && left < 0.26 && left > 0) session.move("up");
    if (on(session.lane) === "high" && left < 0.2 && left > 0 && session.slide < 0.2) session.move("down");
  }
  return { session, seen, time };
}

const middle = (values: number[]) => Math.round(values.sort((a, b) => a - b)[Math.floor(values.length / 2)]);
// Dikkatli oyuncu hiç çarpmaz: her sıra geçilebilir.
for (let seed = 0; seed < 25; seed++) {
  const { session, seen, time } = play(seed, 0.75, 0, 240);
  assert.equal(seen.get("crash") ?? 0, 0, `tohum ${seed}: ${Math.round(session.z)} metrede çarptı`);
  assert.ok(time >= 239);
}
const [young, good] = [0.16, 0.05].map((slip) => Array.from({ length: 60 }, (_, seed) => play(seed, 0.7, slip, 600)));
const [youngTime, goodTime] = [young, good].map((runs) => middle(runs.map(({ time }) => time)));
const [youngScore, goodScore] = [young, good].map((runs) => middle(runs.map(({ session }) => session.score)));
const all = new Set(good.flatMap(({ seen }) => [...seen.keys()]));
for (const key of ["coin", "magnet", "shield", "kite", "crash", "jump", "slide", "shift", "region"]) assert.ok(all.has(key), `${key} olmadı`);

const idle = new Session(DAY, 3);
idle.start(3);
for (let i = 0; i < 60 * 60 && idle.status.phase === "running"; i++) idle.update(FRAME);
assert.equal(idle.status.phase, "over", "hiç oynamayan yakalanır");
assert.equal(idle.result()?.points, idle.score);
idle.leave();
assert.deepEqual([idle.status.phase, idle.score, idle.lane], ["ready", 0, 0]);
idle.move("left");
assert.equal(idle.lane, 0, "başlamadan şerit değişmez");

const shield = new Session(DAY, 5);
shield.start(5);
shield.shield = true;
shield.street.obstacles = [{ kind: "low", lane: 0, z: 5, length: 0.8, look: 0 }];
while (shield.z < 8) shield.update(FRAME);
assert.deepEqual([shield.shield, shield.status.phase], [false, "running"]);
assert.ok(speedAt(1e6) === 27);
console.log(`Mahalle Koşusu: acemi ${youngTime} sn ve ${youngScore} puan, iyi oyuncu ${goodTime} sn ve ${goodScore} puan.`);
assert.ok(youngTime > 30 && youngTime < 120, `acemi ${youngTime} sn oynadı`);
assert.ok(goodTime > youngTime * 1.5, `iyi oyuncu ${goodTime} sn oynadı`);
