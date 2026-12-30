// Türkiye Turu: harita, yollar, teslim ve süre. Botlar ekrandaki oku izler; çocuk geç karar verir ve parmağı titrer.
import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { Route, bridges, cities, decor, marks, plateAt, roads, solids } from "../src/games/turkiye-turu/map.ts";
import { turkiyeTuru } from "../src/games/turkiye-turu/meta.ts";
import { ARRIVE } from "../src/games/turkiye-turu/rules.ts";
import { Session, type SessionEvent } from "../src/games/turkiye-turu/session.ts";

const FRAME = 1 / 60;
const DAY = "2026-12-31" as ConstructorParameters<typeof Session>[0];

// Her il kendi sınırları içindedir, simgesi karadadır, her ile başka her ilden gidilir.
const ankara = new Route(cities[5]);
for (const { plate, name } of provinces) {
  const city = cities[plate - 1];
  assert.equal(plateAt(city), plate, `${name} merkezi başka yerde`);
  assert.ok(plateAt(marks[plate - 1]), `${name} simgesi denizde`);
  assert.ok(roads.some(({ a, b }) => a === plate || b === plate), `${name} yolsuz`);
  assert.ok(plate === 6 || Number.isFinite(ankara.length(city)), `${name} iline ulaşılmıyor`);
  assert.ok(solids.every(({ x, z, r }) => Math.hypot(x - city.x, z - city.z) > r + 0.6), `${name} merkezi kapalı`);
}
for (const { from, to } of bridges) assert.ok(plateAt(from) && plateAt(to) && plateAt({ x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 }));
assert.ok(decor.every((thing) => plateAt(thing)), "denizde ağaç var");

function play(seed: number, skill: { power: number; late: number; shake: number }) {
  const session = new Session(DAY, [], seed);
  const seen: SessionEvent[] = [];
  session.subscribe((event) => seen.push(event));
  session.start(seed);
  const random = createRandom(seed + 7);
  let [frames, angle, still, longest] = [0, 0, 0, 0];
  while (session.status.phase !== "over" && frames < 60 * 1200) {
    if (frames % Math.max(1, Math.round(skill.late * 60)) === 0) {
      const { x, z } = session.ahead;
      angle = Math.atan2(x - session.car.x, z - session.car.z) + (random() - 0.5) * skill.shake;
    }
    session.pull = { x: Math.sin(angle) * skill.power, z: Math.cos(angle) * skill.power };
    session.update(FRAME);
    frames++;
    assert.ok(plateAt(session.car), "araba denize girdi");
    still = session.status.phase === "play" && session.car.speed < 0.6 ? still + 1 : 0;
    longest = Math.max(longest, still);
  }
  return { session, seen, seconds: frames * FRAME, stuck: longest * FRAME };
}

// Dokunmayan oyunda araba durur, süre biter, puan yalnızca başlangıç ilinin damgasıdır.
const idle = new Session(DAY, [], 1);
idle.start(1);
const { x, z } = idle.car;
for (let i = 0; i < 60 * 40; i++) idle.update(FRAME);
assert.deepEqual([idle.status.phase, idle.done, idle.car.x, idle.car.z], ["over", 0, x, z]);

// Damga bir kez kazandırır.
const again = new Session(DAY, provinces.map(({ plate }) => plate), 1);
again.start(1);
again.update(0.05);
assert.equal(again.score, 0);

// Teslim: puan, süre ve yeni hedef gelir.
const carry = new Session(DAY, provinces.map(({ plate }) => plate), 3);
carry.start(3);
const first = carry.target;
Object.assign(carry.car, { x: cities[first - 1].x + ARRIVE * 0.5, z: cities[first - 1].z });
carry.seconds = 10;
carry.update(0.05);
assert.ok(carry.done === 1 && carry.score >= 10 && carry.seconds > 10 && carry.target !== first && carry.status.last === first);
carry.start(4);
assert.deepEqual([carry.done, carry.score, carry.knocked.size], [0, 0, 0]);

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const scores = ([["acemi", { power: 0.62, late: 0.5, shake: 1.5 }], ["çocuk", { power: 0.85, late: 0.3, shake: 0.9 }], ["usta", { power: 1, late: 0.08, shake: 0.2 }]] as const).map(([name, skill]) => {
  const list = Array.from({ length: 16 }, (_, seed) => play(seed, skill));
  const score = middle(list.map(({ session }) => session.score));
  console.log(`Türkiye Turu ${name}: ${score} puan, ${middle(list.map(({ session }) => session.done))} paket, ${middle(list.map(({ session }) => session.stamps.size))} il, ${Math.round(middle(list.map(({ seconds }) => seconds)))} sn, en uzun takılma ${Math.max(...list.map(({ stuck }) => stuck)).toFixed(1)} sn, çarpma ${middle(list.map(({ seen }) => seen.filter(({ type }) => type === "bump").length))}`);
  assert.ok(list.every(({ stuck }) => stuck < 3), "araba takılıp kalmaz");
  assert.ok(list.every(({ seconds }) => seconds < 1200), "oyunun sonu gelir");
  return score;
});
assert.ok(scores[0] >= turkiyeTuru.milestones[0], "acemi ilk hedefe ulaşır");
assert.ok(scores[1] > scores[0] * 1.3 && scores[2] > scores[1] * 1.3, "beceri puana yansır");
