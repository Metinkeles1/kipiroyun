// Kar Rallisi: yol, sürüş ve süre. Bot parmakla oynayan bir çocuğun hatalarını yapar.
import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { karRallisi } from "../src/games/kar-rallisi/meta.ts";
import { ICE_HALF, Road, halfWidth } from "../src/games/kar-rallisi/rules.ts";
import { Session, type SessionEvent } from "../src/games/kar-rallisi/session.ts";

const FRAME = 1 / 60;
const DAY = "2026-12-29" as ConstructorParameters<typeof Session>[0];

// Yol kopuk veya fazla keskin değildir; ağaç yola ve buza girmez; aynı tohum aynı yoldur.
for (let seed = 0; seed < 40; seed++) {
  const [road, twin] = [new Road(seed), new Road(seed)];
  for (let d = 0; d < 6000; d += 2) {
    if (d % 100 === 0) road.grow(d), twin.grow(d);
    assert.ok(Math.abs(road.x(d + 2) - road.x(d)) < 2.1, "yol kopuk");
    assert.ok(Math.abs(road.y(d + 2) - road.y(d)) < 0.6, "yol basamaklı");
    assert.ok(Math.abs(road.heading(d + 2) - road.heading(d)) < 0.09, `${seed} ${d}: viraj çok keskin`);
    assert.equal(road.x(d), twin.x(d));
    for (const x of [-40, 0, 40]) assert.ok(Number.isFinite(road.ground(d, road.x(d) + x)));
    // Yolun üstünde kar tümseği yoktur.
    if (!road.lakeAt(d)) assert.ok(Math.abs(road.ground(d, road.x(d)) - road.y(d)) < 0.01 || road.lakes.some(({ from, to }) => d > from - 2 && d < to + 2));
    if (d % 100 === 0) {
      for (const tree of road.trees) {
        const u = Math.abs(road.u(tree.x, tree.d));
        assert.ok(u > (road.lakeAt(tree.d) ? ICE_HALF + 4 : halfWidth(tree.d) + 3), "ağaç yolda");
      }
      for (const list of [road.trees, road.snowmen, road.gates, road.ramps]) list.forEach((item, i) => assert.ok(i === 0 || item.d >= list[i - 1].d, "sıra bozuk"));
    }
  }
}

/** delay: gözün gecikmesi (saniye), miss: direksiyon hatası, brave: kardan adam ve yan gitme peşinde */
function play(seed: number, delay: number, miss: number, brave: boolean) {
  const session = new Session(DAY, seed);
  const seen: SessionEvent[] = [];
  session.subscribe((event) => seen.push(event));
  session.start(seed);
  const random = createRandom(seed + 77);
  const late: number[] = [];
  let [wrong, frames, off, fastest] = [0, 0, 0, 0];
  while (session.status.phase !== "over" && frames < 60 * 1200) {
    const { car, road } = session;
    if (frames % 24 === 0) wrong = (random() * 2 - 1) * miss;
    const look = 9 + car.speed * 0.5;
    const man = brave ? road.snowmen.find((item) => !item.hit && item.d > car.d + 3 && item.d < car.d + look + 6) : undefined;
    const goal = man ? { d: man.d, x: road.at(man.d, man.u) } : { d: car.d + look, x: road.x(car.d + look) };
    const error = Math.atan2(goal.x - car.x, goal.d - car.d) - car.way;
    late.push(Math.max(-1, Math.min(1, error * 3.2 + wrong)));
    session.steer = late.length > delay / FRAME ? late.shift()! : 0;
    session.update(FRAME);
    frames++;
    if (car.surface === "snow") off++;
    fastest = Math.max(fastest, car.speed);
    assert.ok([car.x, car.y, car.d, car.heading].every(Number.isFinite));
    assert.ok(Math.abs(road.u(car.x, car.d)) < 60, "araba kayboldu");
  }
  return { session, seen, seconds: frames * FRAME, off: off / frames, fastest };
}

// Hiç dokunmayan da biter, puanı düşüktür; yeniden başlatma her şeyi sıfırlar.
const idle = new Session(DAY, 3);
idle.update(1);
assert.equal(idle.car.d, 0);
idle.start(3);
for (let i = 0; i < 60 * 200 && idle.status.phase !== "over"; i++) idle.update(FRAME);
assert.equal(idle.status.phase, "over");
assert.equal(idle.result()!.points, idle.score);
idle.start(4);
assert.deepEqual([idle.score, idle.gates, idle.result()], [0, 0, null]);

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = (delay: number, miss: number, brave: boolean) => Array.from({ length: 40 }, (_, seed) => play(seed, delay, miss, brave));
const [novice, child, master] = [runs(0.35, 1.1, false), runs(0.2, 0.6, true), runs(0.08, 0.15, true)];
const [a, b, c] = [novice, child, master].map((list) => middle(list.map(({ session }) => session.score)));
for (const [name, list] of [["acemi", novice], ["çocuk", child], ["usta", master]] as const) {
  const count = (type: string) => middle(list.map(({ seen }) => seen.filter((event) => event.type === type).length));
  console.log(`Kar Rallisi ${name}: ${middle(list.map(({ session }) => session.score))} puan, ${Math.round(middle(list.map(({ seconds }) => seconds)))} sn, ${count("gate")} kapı, ${count("crash")} çarpma, ${count("snowman")} kardan adam, ${count("drift")} kayma, ${count("jump")} uçuş, kar ${Math.round(middle(list.map(({ off }) => off)) * 100)}%`);
}
const seen = new Set([...novice, ...child, ...master].flatMap((run) => run.seen.map(({ type }) => type)));
for (const type of ["gate", "snowman", "drift", "jump", "crash", "tick", "land"] as const) assert.ok(seen.has(type), `${type} olmadı`);
assert.ok(a >= karRallisi.milestones[0], "acemi ilk hedefe ulaşır");
assert.ok(b > a * 1.3 && c > b * 1.3, "beceri puana yansır");
assert.ok(c > karRallisi.milestones[5], "usta son hedeflere yaklaşır");
assert.ok(master.every(({ seconds }) => seconds < 900), "oyunun sonu gelir");
