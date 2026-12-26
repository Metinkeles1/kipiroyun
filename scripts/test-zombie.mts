import assert from "node:assert/strict";
import { STEP } from "../src/games/tepe-yolu/rules.ts";
import { COSTS, LEVELS, SLOWEST_HIT, UPGRADES, noUpgrades, parseGarage } from "../src/games/zombi-yolu/rules.ts";
import { Session } from "../src/games/zombi-yolu/session.ts";

const DAY = "2026-12-28";
/** Hep gaz veren, turboyu yokuşta yakan sıradan oyuncu */
function drive(session: Session) {
  session.start();
  let steps = 0;
  while (session.status.phase === "driving") {
    if (session.car.vx < 5 && session.car.x > 60) session.fireTurbo();
    session.update(STEP * 1.0001, { gas: true, brake: false });
    assert.ok(++steps < 600 / STEP, "yolculuk bitmiyor");
  }
  return session.score;
}

// Yeni başlayan ile her şeyi almış oyuncu arasındaki fark
const full = Object.fromEntries(UPGRADES.map(({ id }) => [id, LEVELS]));
const average = (saved: unknown) => {
  const runs = Array.from({ length: 30 }, (_, seed) => {
    const session = new Session(DAY, saved, seed);
    const score = drive(session);
    return { score, run: session.run, flipped: session.end === "flip" };
  });
  const mean = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return { score: mean(runs.map((r) => r.score)), least: Math.min(...runs.map((r) => r.score)), run: mean(runs.map((r) => r.run)), flips: runs.filter((r) => r.flipped).length };
};
const [first, last] = [average(null), average({ coins: 0, upgrades: full })];
console.log("boş araba:", first, "tam araba:", last);
assert.ok(first.score > 60 && first.score < 260, `ilk yolculuk ${first.score} m`);
assert.ok(last.score > first.score * 4, "geliştirme belirgin olmalı");
assert.ok(first.run >= COSTS[0], "ilk yolculuk en az bir geliştirme aldırır");
assert.ok(first.flips <= 3 && last.flips <= 6, "hep gaz veren oyuncu nadiren devrilir");
for (const { id } of UPGRADES) {
  const only = average({ coins: 0, upgrades: { ...noUpgrades(), [id]: 3 } });
  assert.ok(only.score > first.score, `${id} işe yaramıyor: ${only.score}`);
}

// Ezilen her zombi arabayı yavaşlatır; en iyi kepçe ve turbo bile bunu bitirmez.
const hit = (upgrades: object, boosting: boolean, kind: "zombie" | "big" = "zombie") => {
  const run = new Session(DAY, { coins: 0, upgrades: { ...noUpgrades(), ...upgrades } }, 5);
  run.start();
  run.car.vx = 10;
  run.boosting = boosting;
  run.road.things = [{ kind, x: run.car.x + 1, lift: 0, look: 0 }];
  run.update(STEP * 1.0001, { gas: false, brake: false });
  assert.equal(run.smashed, 1);
  return run.car.vx;
};
assert.ok(hit({}, false) < 8, "zombi belirgin yavaşlatır");
assert.ok(hit({}, false, "big") < 5.5, "büyük zombi daha çok yavaşlatır");
assert.ok(hit({ plow: LEVELS }, false) > hit({}, false) && hit({ plow: LEVELS }, false) < 9.5);
assert.ok(hit({ turbo: 1 }, true) < 9.6, "turboda da az da olsa yavaşlar");
assert.ok(SLOWEST_HIT < 5);

// Yakıtı biten araba yokuşta geri kaymaz, durur ve yolculuk biter.
for (let seed = 1; seed <= 40; seed++) {
  const run = new Session(DAY, { coins: 0, upgrades: noUpgrades() }, seed);
  run.start();
  let steps = 0;
  while (run.status.phase === "driving" && run.car.fuel > 0 && steps++ < 20000) run.update(STEP * 1.0001, { gas: run.car.angle < 0.5, brake: false });
  for (steps = 0; run.status.phase === "driving"; steps++) {
    const { x } = run.car;
    run.update(STEP * 1.0001, { gas: true, brake: steps % 2 === 0 });
    assert.ok(run.car.x > x - 0.002, "yakıtsız araba geri gitti");
    if (run.car.fuel > 0) break;
    assert.ok(steps < 60 / STEP, "yakıt bitti ama yolculuk bitmedi");
  }
}

// En ucuzunu alarak ilerleyen oyuncu
const session = new Session(DAY, null, 7);
const progress: number[] = [];
let trips = 0;
while (UPGRADES.some(({ id }) => session.upgrades[id] < LEVELS)) {
  progress.push(drive(session));
  session.restart(100 + trips);
  assert.ok(++trips < 80, "geliştirmeler çok pahalı");
  for (;;) {
    const cheapest = UPGRADES.filter(({ id }) => session.priceOf(id) !== null).sort((a, b) => session.priceOf(a.id)! - session.priceOf(b.id)!)[0];
    if (!cheapest || session.priceOf(cheapest.id)! > session.coins) break;
    session.upgrade(cheapest.id);
  }
}
assert.ok(trips >= 10);
const before = session.coins;
session.upgrade("engine");
assert.equal(session.coins, before, "son seviyeden sonra para gitmez");

assert.deepEqual(parseGarage("bozuk"), { coins: 0, upgrades: noUpgrades() });
assert.deepEqual(parseGarage({ coins: -5, upgrades: { engine: 99, tank: "x" } }), { coins: 0, upgrades: { ...noUpgrades(), engine: LEVELS } });
const again = new Session(DAY, session.save());
assert.deepEqual([again.coins, again.upgrades], [session.coins, session.upgrades]);
const idle = new Session(DAY, null, 3);
idle.start();
for (let i = 0; i < 120 / STEP && idle.status.phase === "driving"; i++) idle.update(STEP * 1.0001, { gas: false, brake: false });
assert.equal(idle.result()?.title, "Yakıt bitti");
console.log(`Zombi Yolu: her şey ${trips} yolculukta alındı, uzaklıklar ${progress.join(" ")}.`);
