// Obur Delik: mahalle, yutma, büyüme ve süre. Bot parmakla oynayan bir çocuğun hatalarını yapar.
import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { oburDelik } from "../src/games/obur-delik/meta.ts";
import { CLEAR, GROWTH, HALF, SIZES, createCity, sizeOf, type Thing } from "../src/games/obur-delik/rules.ts";
import { Session, ending, type SessionEvent } from "../src/games/obur-delik/session.ts";

const FRAME = 1 / 60;
const DAY = "2026-12-30" as ConstructorParameters<typeof Session>[0];

for (let seed = 0; seed < 300; seed++) {
  const city = createCity(seed);
  assert.deepEqual(city, createCity(seed), "aynı tohum aynı mahalledir");
  assert.equal(city.tiles.length, 169);
  assert.ok(city.things.length < 620, `${city.things.length} şey telefonu yorar`);
  for (const { x, z, fit, points, name } of city.things) {
    assert.ok(Math.abs(x) < HALF && Math.abs(z) < HALF, `${name} mahallenin dışında`);
    assert.ok(fit <= SIZES.at(-1)! && points >= 1, `${name} hiç yutulamaz`);
    assert.ok(Math.hypot(x, z) > SIZES[0] + 0.3, "delik boş yerde başlar");
  }
  // Her boyda, o boya sığanlar bir sonraki boya yeter; payı da geniştir.
  GROWTH.forEach((share, size) => {
    const reachable = city.things.filter(({ fit }) => fit <= SIZES[size]).reduce((sum, { points }) => sum + points, 0) / city.total;
    assert.ok(reachable > share * 1.35, `${seed}: ${size + 1}. boyda yiyecek yetmiyor (${reachable.toFixed(3)} / ${share})`);
  });
  // Evler birbirinin içinde değildir.
  const houses = city.things.filter(({ name }) => name.startsWith("house"));
  assert.ok(houses.length >= 24);
  houses.forEach((a, i) => houses.slice(i + 1).forEach((b) => {
    const [first, second] = [sizeOf(a.name), sizeOf(b.name)];
    assert.ok(Math.abs(a.x - b.x) > (first.wide + second.wide) / 2 - 0.05 || Math.abs(a.z - b.z) > (first.deep + second.deep) / 2, "evler iç içe");
  }));
}

/** wait: hedef seçmeden önce oyalanma (saniye), miss: parmağın yön hatası, smart: puanı yakınlığa göre tartar */
function play(seed: number, wait: number, miss: number, smart: boolean) {
  const session = new Session(DAY, seed);
  const seen: SessionEvent[] = [];
  session.subscribe((event) => seen.push(event));
  session.start(seed);
  const random = createRandom(seed + 5);
  let goal: Thing | null = null;
  let [frames, idle, wrong, chased, city] = [0, 0, 0, 0, 0];
  while (session.status.phase !== "over" && frames < 60 * 1500) {
    const { hole } = session;
    if (session.number !== city) [city, goal] = [session.number, null];
    if (frames % 20 === 0) wrong = (random() * 2 - 1) * miss;
    chased += FRAME;
    if (goal && (goal.fall >= 0 || chased > 6)) [goal, idle] = [null, wait * (0.5 + random())];
    if (!goal && (idle -= FRAME) <= 0) {
      const worth = (thing: Thing) => {
        const far = Math.hypot(thing.x - hole.x, thing.z - hole.z);
        return smart ? thing.points ** 0.8 / (far + 1.2) : (0.5 + random()) / (far + 0.6);
      };
      goal = session.city.things.filter(({ fit, fall }) => fall < 0 && fit <= hole.radius).reduce<Thing | null>((best, thing) => (!best || worth(thing) > worth(best) ? thing : best), null);
      chased = 0;
    }
    if (goal) {
      const angle = Math.atan2(goal.x - hole.x, goal.z - hole.z) + wrong;
      session.pull = { x: Math.sin(angle), z: Math.cos(angle) };
    } else session.pull = { x: 0, z: 0 };
    session.update(FRAME);
    frames++;
    assert.ok(Math.abs(hole.x) < HALF && Math.abs(hole.z) < HALF && Number.isFinite(session.score));
  }
  return { session, seen, seconds: frames * FRAME };
}

// Hiç dokunmayan da biter; yeniden başlatma her şeyi sıfırlar.
const idle = new Session(DAY, 3);
idle.update(1);
assert.equal(idle.score, 0);
idle.start(3);
for (let i = 0; i < 60 * 90 && idle.status.phase !== "over"; i++) idle.update(FRAME);
assert.equal(idle.status.phase, "over");
assert.equal(idle.result()!.points, idle.score);
idle.start(4);
assert.deepEqual([idle.score, idle.size, idle.number, idle.result()], [0, 0, 0, null]);
assert.deepEqual([5, 6, 10, 20, 30, 40, 53, 60, 90].map(ending), ["ini", "sını", "unu", "sini", "unu", "ını", "ünü", "ını", "ını"]);

// Kenarda yarım kalan olmaz: sığan şeye değip duran delik onu içeri çeker, ortasına değip geçen hemen yutar.
let [left, tried] = [0, 0];
for (let size = 0; size < SIZES.length; size++) {
  for (const passing of [false, true]) {
    for (const name of new Set(createCity(7).things.filter(({ fit }) => fit <= SIZES[size]).map((thing) => thing.name))) {
      const session = new Session(DAY, 7);
      session.start(7);
      const thing = session.city.things.find((item) => item.name === name)!;
      session.city.things = [thing];
      session.size = size;
      const radius = SIZES[size];
      Object.assign(thing, { x: 0, z: 0, drive: null });
      Object.assign(session.hole, { radius, x: passing ? -6 : radius * 1.15 + thing.fit * 0.8, z: passing ? radius * 0.93 : 0 });
      if (passing) session.pull = { x: 1, z: 0 };
      for (let i = 0; i < 90; i++) session.update(FRAME);
      tried++;
      if (thing.fall < 0) left++;
    }
  }
}
console.log(`Kenarda kalan: ${left} / ${tried}`);
assert.equal(left, 0, "kenarda yarım kalan var");

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = (wait: number, miss: number, smart: boolean) => Array.from({ length: 24 }, (_, seed) => play(seed, wait, miss, smart));
const [novice, child, master] = [runs(0.8, 1, false), runs(0.3, 0.6, true), runs(0, 0.1, true)];
const scores = [novice, child, master].map((list) => middle(list.map(({ session }) => session.score)));
for (const [name, list] of [["acemi", novice], ["çocuk", child], ["usta", master]] as const) {
  console.log(`Obur Delik ${name}: ${middle(list.map(({ session }) => session.score))} puan, ${Math.round(middle(list.map(({ seconds }) => seconds)))} sn, ${middle(list.map(({ session }) => session.number))} mahalle, boy ${middle(list.map(({ session }) => session.size)) + 1}, son pay %${Math.round(middle(list.map(({ session }) => session.share)) * 100)}`);
}
console.log(`Mahalle: ${createCity(1).things.length} şey, ${createCity(1).total} puan`);
const seen = new Set([...novice, ...child, ...master].flatMap((run) => run.seen.map(({ type }) => type)));
for (const type of ["eat", "grow", "city", "big", "tick"] as const) assert.ok(seen.has(type), `${type} olmadı`);
assert.ok(scores[0] >= oburDelik.milestones[0], "acemi ilk hedefe ulaşır");
assert.ok(scores[1] > scores[0] * 1.3 && scores[2] > scores[1] * 1.2, "beceri puana yansır");
assert.ok(scores[2] > oburDelik.milestones[5], "usta son hedeflere yaklaşır");
assert.ok(master.every(({ seconds }) => seconds < 900), "oyunun sonu gelir");
assert.ok(CLEAR < 1);
