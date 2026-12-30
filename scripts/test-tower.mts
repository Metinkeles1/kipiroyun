// Kule: salınım, düşme, denge ve can. Bot parmağını biraz erken veya geç basan bir çocuk gibi oynar.
import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { kule } from "../src/games/kule/meta.ts";
import { HEAL, HOLD, LIVES, PERFECT, PERFECT_POINTS, WARN, balance, swingSpeed } from "../src/games/kule/rules.ts";
import { Session, type SessionEvent } from "../src/games/kule/session.ts";

const FRAME = 1 / 60;
const DAY = "2026-12-30" as ConstructorParameters<typeof Session>[0];

/** miss: basma anının sapması (saniye) */
function play(seed: number, miss: number, heeds: boolean) {
  const session = new Session(DAY, seed);
  const seen: SessionEvent[] = [];
  session.subscribe((event) => seen.push(event));
  session.start(seed);
  const random = createRandom(seed + 11);
  const error = () => (random() + random() + random() - 1.5) * 2 * miss;
  // Uyarıyı gören oyuncu odayı ağır basmayan yana koyar.
  const aim = () => (heeds && Math.abs(session.lean) >= WARN ? Math.sign(session.lean) * 0.6 : 0);
  let [frames, wait, before] = [0, -1, 0];
  while (session.status.phase !== "over" && frames < 60 * 1500) {
    const { load } = session;
    if (load.state === "swing" && load.age > 0.35) {
      const off = load.x - session.floors.at(-1)!.x - session.swayAt(session.height) + aim();
      const speed = (off - before) / FRAME;
      // Ortaya gelmesine az kala basmaya karar verir.
      if (wait < 0 && off * speed < 0 && Math.abs(off / speed) < 0.3) wait = Math.max(0, Math.abs(off / speed) + error());
      else if (wait >= 0 && (wait -= FRAME) <= 0) session.drop();
      before = off;
    } else [wait, before] = [-1, load.x - session.floors.at(-1)!.x - session.swayAt(session.height) + aim()];
    session.update(FRAME);
    frames++;
    assert.ok([load.x, load.y, session.sway].every(Number.isFinite) && session.lives <= LIVES);
  }
  session.floors.forEach((floor, i) => i && assert.ok(Math.abs(floor.x - session.floors[i - 1].x) < HOLD, "havada duran kat"));
  return { session, seen, seconds: frames * FRAME };
}

// Dokunmayan oyunda oda düşmez, puan olmaz.
const idle = new Session(DAY, 1);
idle.drop();
assert.equal(idle.load.state, "swing");
idle.start(1);
for (let i = 0; i < 600; i++) idle.update(FRAME);
assert.deepEqual([idle.score, idle.height, idle.lives, idle.result()], [0, 0, LIVES, null]);

// Tam isabet ortalanır ve zinciri büyütür; kenarda bırakılan can götürür; can tam isabetle geri gelir.
const release = (session: Session, off: number) => {
  for (let i = 0; i < 40; i++) session.update(FRAME);
  session.drop();
  for (let i = 0; i < 60 && session.load.state === "drop"; i++) {
    session.load.x = session.floors.at(-1)!.x + session.swayAt(session.height) + off;
    session.update(FRAME);
  }
};
const exact = new Session(DAY, 2);
exact.start(2);
release(exact, HOLD + 0.5);
assert.deepEqual([exact.lives, exact.height, exact.wrecks.length], [LIVES - 1, 0, 1]);
for (let i = 0; i < HEAL; i++) release(exact, PERFECT * 0.8);
assert.deepEqual([exact.lives, exact.height, exact.streak, exact.floors.at(-1)!.x], [LIVES, HEAL, HEAL, 0]);
assert.ok(exact.score > HEAL * PERFECT_POINTS);
release(exact, 1);
assert.ok(exact.streak === 0 && exact.wobble > 0 && exact.floors.at(-1)!.x === 1);
for (let i = 0; i < LIVES; i++) release(exact, 3);
for (let i = 0; i < 240; i++) exact.update(FRAME);
assert.equal(exact.status.phase, "over");
assert.equal(exact.result()!.points, exact.score);
exact.start(3);
assert.deepEqual([exact.score, exact.height, exact.lives, exact.result()], [0, 0, LIVES, null]);
assert.ok(swingSpeed(40) > swingSpeed(10));

// Düz kule dengededir; aynı yana konan katlar önce eğer, sonra yıkar; öbür yana koymak düzeltir.
assert.equal(balance([0, 0, 0, 0]).lean, 0);
assert.ok(balance([0, 1, 2]).lean > balance([0, 1, 0]).lean);
const crooked = new Session(DAY, 4);
const heard: SessionEvent[] = [];
crooked.subscribe((event) => heard.push(event));
crooked.start(4);
for (let i = 0; i < 8 && !crooked.topple; i++) release(crooked, 1);
assert.ok(crooked.topple && heard.some(({ type }) => type === "lean"), "yamuk kule önce uyarır, sonra yıkılır");
const tall = crooked.height;
for (let i = 0; i < 200; i++) crooked.update(FRAME);
assert.ok(!crooked.topple && crooked.height < tall && crooked.lives === LIVES - 1 && crooked.peak === tall);
assert.equal(crooked.wrecks.length, 0);
crooked.start(5);
for (let i = 0; i < 3; i++) release(crooked, 0.9);
const worst = crooked.lean;
assert.ok(worst > WARN);
release(crooked, -1.6);
assert.ok(crooked.lean < worst);
release(crooked, -1.6);
assert.ok(crooked.lean < WARN && crooked.lives === LIVES, "öbür yana koymak düzeltir");

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = (miss: number, heeds = true) => Array.from({ length: 150 }, (_, seed) => play(seed, miss, heeds));
const lists = [["acemi", runs(0.42)], ["çocuk", runs(0.22)], ["uyarıyı dinlemeyen çocuk", runs(0.22, false)], ["usta", runs(0.1)]] as const;
const scores = lists.map(([name, list]) => {
  const score = middle(list.map(({ session }) => session.score));
  const share = middle(list.map(({ seen }) => seen.filter((event) => event.type === "land" && event.streak > 0).length / Math.max(1, seen.filter(({ type }) => type === "land").length)));
  console.log(`Kule ${name}: ${score} puan, ${middle(list.map(({ session }) => session.peak))} kat, ${Math.round(middle(list.map(({ seconds }) => seconds)))} sn, tam isabet %${Math.round(share * 100)}, yıkılma ${(list.reduce((sum, { seen }) => sum + seen.filter(({ type }) => type === "crash").length, 0) / list.length).toFixed(1)}, ıska ${(list.reduce((sum, { seen }) => sum + seen.filter(({ type }) => type === "miss").length, 0) / list.length).toFixed(1)}`);
  return score;
});
assert.ok(scores[0] >= kule.milestones[0], "acemi ilk hedefe ulaşır");
assert.ok(scores[1] > scores[0] * 1.5 && scores[3] > scores[1] * 1.5, "beceri puana yansır");
assert.ok(scores[3] > kule.milestones[5], "usta son hedeflere yaklaşır");
assert.ok(scores[1] > scores[2], "uyarıyı dinlemek kazandırır");
assert.ok(lists[2][1].some(({ seen }) => seen.some(({ type }) => type === "crash")), "yamuk kule yıkılır");
assert.ok(lists[3][1].every(({ seconds }) => seconds < 1200), "oyunun sonu gelir");
