import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { penalti } from "../src/games/penalti/meta.ts";
import { helpAt, stray, BALL, GOAL, HEARTS, SPOT, atGoal, ballAt, createKick, flightSeconds, gloves, keeperX, touchesKeeper, touchesWall, WALL_AWAY, LINE, type Kick, type Shot } from "../src/games/penalti/rules.ts";
import { STEP, Session, type SessionEvent } from "../src/games/penalti/session.ts";

const DAY = "2026-12-29";
const FRAME = 1 / 60;
const shots: Shot[] = [-2.8, -2.2, 2.2, 2.8].flatMap((x) => [0.5, 1.4, 2.3].flatMap((y) => [-0.8, 0, 0.8].flatMap((curve) => [0.3, 0.7].map((power) => ({ x, y, curve, power })))));

/** Bu atış gol olur mu? */
function scores(kick: Kick, shot: Shot, keeper: number, wall: number) {
  const seconds = flightSeconds(shot);
  const [near, far] = [WALL_AWAY / SPOT, 1 - LINE / SPOT];
  if (kick.wall && touchesWall(ballAt(kick.spot, shot, near), wall, kick.wall.count)) return false;
  if (touchesKeeper(ballAt(kick.spot, shot, far), keeper, gloves(kick, keeper, shot, seconds * far))) return false;
  return atGoal(shot) === "goal";
}

/** `miss` metre kadar şaşan oyuncu; `clever` olan kaleciye ve baraja bakıp seçer. */
function play(seed: number, miss: number, clever: boolean, limit = 150) {
  const session = new Session(DAY, seed);
  const random = createRandom(seed + 1);
  const seen: SessionEvent[] = [];
  session.subscribe((event) => seen.push(event));
  session.start(seed);
  let count = 0;
  while (session.status.phase !== "over" && count < limit) {
    if (session.status.phase === "aim") {
      count++;
      const good = clever ? shots.filter((shot) => scores(session.kick, shot, session.keeper, session.wall)) : [];
      const { x, y, curve, power } = (good.length ? good : shots)[Math.floor(random() * (good.length || shots.length))];
      const stray = () => (random() + random() - 1) * miss;
      session.shoot({ x: x + stray(), y: Math.max(0.3, y + stray()), curve: curve + stray() * 0.3, power });
    }
    session.update(FRAME);
    const { ball, hearts } = session;
    assert.ok(ball.y >= BALL - 1e-9 && ball.z >= -1e-9 && hearts <= HEARTS);
  }
  return { session, seen, count };
}

// Her atışın gol olan bir yolu vardır; kaleci nerede durursa dursun.
for (let goals = 0; goals < 400; goals++) {
  const kick = createKick(createRandom(goals), goals);
  for (let clock = 0; clock < 6; clock += 0.5) {
    const wall = kick.wall ? kick.wall.x + Math.sin(clock * 1.3) * kick.wall.sway : 0;
    assert.ok(shots.some((shot) => scores(kick, shot, keeperX(kick, clock), wall)), `${goals}. golden sonra geçilemeyen kaleci`);
  }
  if (kick.target) assert.equal(atGoal(kick.target), "goal", "hedef kalenin içindedir");
}

// Kaleci ortaya vurulan topu ilk atışta bile tutar, köşeye vurulan ilk top gol olur.
const first = createKick(createRandom(1), 0);
assert.ok(!scores(first, { x: 0, y: 1, curve: 0, power: 0.5 }, 0, 0));
assert.ok(scores(first, { x: 2.6, y: 1.8, curve: 0, power: 0.5 }, 0, 0));
assert.equal(atGoal({ x: GOAL.wide / 2, y: 1 }), "post");
assert.equal(atGoal({ x: 0, y: GOAL.tall + 1 }), "out");

// Yardım yavaş yavaş azalır; sakin vuruş şaşmaz, çok sert vuruş şaşar.
assert.ok(helpAt(0) === 1 && helpAt(5) < 1 && helpAt(50) > 0);
const hit: Shot = { x: 2, y: 1, curve: 0, power: 0.6 };
assert.deepEqual(stray(hit, createRandom(3)), hit);
assert.notEqual(stray({ ...hit, power: 1 }, createRandom(3)).x, hit.x);

// Kurtarılan topta eldivenler tam topun üstündedir ve oraya sıçramadan, akarak gider.
let saves = 0;
let fastest = 0;
for (let seed = 1; seed <= 400; seed++) {
  const random = createRandom(seed);
  const session = new Session("2027-01-01", seed);
  session.start(seed);
  session.shoot({ x: (random() * 2 - 1) * 3, y: random() * 2.6, curve: random() * 2 - 1, power: random() });
  let last = session.reach;
  let saved = false;
  session.subscribe((event) => (saved ||= event.type === "result" && event.outcome === "save"));
  while (session.status.phase === "windup" || session.status.phase === "flight") {
    session.update(STEP * 1.001);
    const speed = Math.hypot(session.reach.x - last.x, session.reach.y - last.y) / STEP;
    fastest = Math.max(fastest, speed);
    last = session.reach;
  }
  if (!saved) continue;
  saves++;
  assert.ok(Math.hypot(session.reach.x - session.ball.x, session.reach.y - session.ball.y) < 0.06, `${seed}: eller topta değil`);
}
assert.ok(saves > 40);
assert.ok(fastest < 12, `eller sıçradı: ${fastest}`);

// Hiç vurmayan oyuncunun oyunu bitmez, dışarı vuranınki üç atışta biter.
const idle = new Session(DAY, 1);
idle.start(1);
for (let i = 0; i < 600; i++) idle.update(FRAME);
assert.equal(idle.status.phase, "aim");
const wild = new Session(DAY, 1);
wild.start(1);
let kicks = 0;
for (let i = 0; i < 6000 && wild.status.phase !== "over"; i++) {
  if (wild.status.phase === "aim") kicks++, wild.shoot({ x: 9, y: 1, curve: 0, power: 0.5 });
  wild.update(FRAME);
}
assert.deepEqual([kicks, wild.result()?.points], [HEARTS, 0]);
wild.start(2);
assert.deepEqual([wild.hearts, wild.score, wild.result()], [HEARTS, 0, null]);

const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = (miss: number, clever: boolean) => Array.from({ length: 60 }, (_, seed) => play(seed, miss, clever));
const [novice, child, master] = [runs(1.1, false), runs(0.8, true), runs(0.3, true)];
const [a, b, c] = [novice, child, master].map((list) => middle(list.map(({ session }) => session.score)));
console.log(`Penaltı: acemi ${a}, dikkatli çocuk ${b}, usta ${c} puan.`);
const seen = new Set([...novice, ...child, ...master].flatMap(({ seen }) => seen.map((event) => (event.type === "result" ? event.outcome : event.type))));
for (const type of ["goal", "save", "post", "out", "wall", "windup", "kick", "next"]) assert.ok(seen.has(type as never), `${type} olmadı`);
assert.ok(master.some(({ seen }) => seen.some((event) => event.type === "result" && event.heart)), "altın top can verir");
assert.ok(a >= penalti.milestones[0] * 0.6 && a < 250, "acemi ilk hedefe yaklaşır");
assert.ok(b > a * 1.5 && c > b * 1.5, "beceri puana yansır");
assert.ok(c > penalti.milestones[5], "usta son hedeflere yaklaşır");
