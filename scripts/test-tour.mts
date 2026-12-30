// Türkiye Turu: yollar, yönlendirme, liste, sürüler ve süre. Botlar oyuncunun gördüğüyle (tabela, küçük harita) karar verir.
import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { along, bridges, cities, decor, exits, hop, marks, plateAt, roads, sails, segmentGap, trip } from "../src/games/turkiye-turu/map.ts";
import { turkiyeTuru } from "../src/games/turkiye-turu/meta.ts";
import { CRASH_SECONDS, LIST, SPEED, TURBO_SIMITS, TURN_LIMIT, bestTour } from "../src/games/turkiye-turu/rules.ts";
import { JUNCTION, Session, type SessionEvent } from "../src/games/turkiye-turu/session.ts";
import { SOUVENIRS } from "../src/games/turkiye-turu/souvenirs.ts";

const FRAME = 1 / 60;
const DAY = "2026-12-31" as ConstructorParameters<typeof Session>[0];
const stamps = provinces.map(({ plate }) => plate);

assert.equal(SOUVENIRS, 81);
for (const { plate, name } of provinces) {
  assert.equal(plateAt(cities[plate - 1]), plate, `${name} merkezi başka yerde`);
  assert.ok(plateAt(marks[plate - 1]), `${name} simgesi denizde`);
  assert.ok(exits[plate - 1].length, `${name} yolsuz`);
  assert.ok(plate === 6 || Number.isFinite(trip(6, plate)), `${name} iline ulaşılmıyor`);
  // Parmak yolun kendi yönüne çekilince o yola sapılır.
  for (const exit of exits[plate - 1]) {
    const session = new Session(DAY, stamps, 1);
    session.start(1);
    Object.assign(session, { city: plate, leg: null });
    session.steer(Math.sin(exit.angle), Math.cos(exit.angle));
    assert.equal(session.choice?.to, exit.to, `${name} meydanından ${provinces[exit.to - 1].name} yoluna sapılmıyor`);
  }
}
for (const { from, to } of bridges) {
  const middle = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
  assert.ok(roads.some(({ path }) => path.slice(1).some((end, i) => segmentGap(middle, path[i], end) < 0.8)), "köprüden yol geçer");
}
for (const { a, b, path } of roads) {
  const { length } = exits[a - 1].find(({ to }) => to === b)!;
  for (let d = 0; d <= length; d += 0.5) assert.ok(plateAt(along(path, d)), `${a}-${b} yolu denizden geçiyor`);
}
assert.ok(decor.every((thing) => plateAt(thing)) && sails.every((sail) => !plateAt(sail)) && sails.length > 40);

const fresh = (seed = 3) => {
  const session = new Session(DAY, stamps, seed);
  session.start(seed);
  session.flocks = [];
  return session;
};
const run = (session: Session, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) session.update(FRAME);
};

// Dokunulmadan araba da süre de durur.
const idle = fresh();
run(idle, 20);
assert.deepEqual([idle.status.phase, idle.seconds, idle.leg], ["play", 40, null]);

// Kısa bir kaydırma arabayı sonraki meydana götürür, orada durdurur.
const once = fresh();
const road = exits[once.city - 1][0];
once.steer(Math.sin(road.angle), Math.cos(road.angle));
once.steer(0, 0);
run(once, road.length / SPEED + 4);
assert.ok(once.city === road.to && !once.leg && once.car.speed < 0.5);

// Yol ortasında geriye çekince döner ve çıktığı ile varır.
const back = fresh();
const start = back.city;
const long = [...exits[start - 1]].sort((a, b) => b.length - a.length)[0];
back.steer(Math.sin(long.angle), Math.cos(long.angle));
run(back, long.length / SPEED / 2);
back.steer(-Math.sin(long.angle), -Math.cos(long.angle));
back.steer(0, 0);
run(back, long.length / SPEED + 3);
assert.ok(back.city === start && !back.leg, "geri dönmedi");

// Dokunulan ile gider.
const tap = fresh();
tap.head(cities[exits[tap.city - 1][1].to - 1]);
assert.equal(tap.choice?.to, exits[tap.city - 1][1].to);

// Sürüye çarpan bekler; korna sürüyü kaçırır.
for (const honk of [false, true]) {
  const session = fresh();
  const exit = [...exits[session.city - 1]].sort((a, b) => b.length - a.length)[0];
  session.steer(Math.sin(exit.angle), Math.cos(exit.angle));
  const at = along(exit.path, exit.length * 0.6);
  session.flocks = [{ ...at, road: exit.road, d: 0, born: 0, fled: 0 }];
  let waited = 0;
  for (let i = 0; i < (exit.length / SPEED) * 60 * 0.8; i++) {
    session.update(FRAME);
    if (honk && session.danger) session.horn();
    waited = Math.max(waited, session.dizzy);
  }
  assert.equal(waited > 0, !honk);
  assert.ok(waited <= CRASH_SECONDS);
}

type Skill = { wrong: number; late: number; horn: number; plan: boolean };
function play(seed: number, { wrong, late, horn, plan }: Skill) {
  const session = new Session(DAY, [], seed);
  const seen: Record<string, number> = {};
  session.subscribe(({ type }: SessionEvent) => (seen[type] = (seen[type] ?? 0) + 1));
  session.start(seed);
  const random = createRandom(seed + 7);
  let [frames, wait, decided, warned] = [0, 0, 0, null as unknown];
  while (session.status.phase !== "over" && frames++ < 60 * 1500) {
    const { junction, danger } = session;
    if (danger && danger !== warned) {
      warned = danger;
      if (random() < horn) session.horn();
    }
    // Bilmecenin ili bilinmez; ipucu açılana kadar öbürleri aranır.
    const open = session.items.filter((item) => !item.got && (plan || !session.secret(item))).map(({ plate }) => plate);
    if (decided !== junction * 1000 + session.found) {
      decided = junction * 1000 + session.found;
      wait = late * 60;
    } else if (wait-- <= 0 && open.length && (!session.leg || session.leg.length - session.gone < JUNCTION - 0.2)) {
      const goals = open.filter((plate) => plate !== junction);
      const best = goals.sort((a, b) => (plan ? bestTour(junction, [a]) + bestTour(a, goals.filter((x) => x !== a)) - bestTour(junction, [b]) - bestTour(b, goals.filter((x) => x !== b)) : trip(junction, a) - trip(junction, b)))[0];
      if (best) {
        const list = exits[junction - 1];
        const exit = random() < wrong ? list[Math.floor(random() * list.length)] : list.find(({ to }) => to === hop(junction, best))!;
        session.steer(Math.sin(exit.angle), Math.cos(exit.angle));
        session.steer(0, 0);
        wait = Infinity;
      }
    }
    // Yanlış yönde duran bot yeniden bakar.
    if (!session.leg && wait === Infinity && !session.dizzy && session.car.speed < 0.05) decided = 0;
    session.update(FRAME);
    assert.ok(plateAt(session.car), "araba denize girdi");
  }
  return { session, seen, seconds: frames * FRAME };
}

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const scores = ([["acemi", { wrong: 0.4, late: 1, horn: 0.4, plan: false }], ["çocuk", { wrong: 0.18, late: 0.5, horn: 0.7, plan: false }], ["usta", { wrong: 0, late: 0.12, horn: 1, plan: true }]] as const).map(([name, skill]) => {
  const list = Array.from({ length: 24 }, (_, seed) => play(seed, skill));
  const of = (type: string) => middle(list.map(({ seen }) => seen[type] ?? 0));
  const score = middle(list.map(({ session }) => session.score));
  console.log(`Türkiye Turu ${name}: ${score} puan, ${of("item")} hatıra, ${of("done")} liste, ${middle(list.map(({ session }) => session.stamps.size))} il, ${Math.round(middle(list.map(({ seconds }) => seconds)))} sn, ${of("turbo")} turbo, ${of("flee")} korna, ${of("crash")} çarpma`);
  assert.ok(list.every(({ seconds }) => seconds < 1500), "oyunun sonu gelir");
  return score;
});
assert.ok(scores[0] >= turkiyeTuru.milestones[0], "acemi ilk hedefe ulaşır");
assert.ok(scores[1] > scores[0] * 1.3 && scores[2] > scores[1] * 1.3, "beceri puana yansır");
assert.ok(TURN_LIMIT < Math.PI / 2 && LIST === 3);
