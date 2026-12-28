import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { Gloss, toColor } from "../src/games/slime-atolyesi/gloss.ts";
import { slimeAtolyesi } from "../src/games/slime-atolyesi/meta.ts";
import { LEVELS, TOPPINGS_NEEDED, orderFor, review, shades, zoneOf, zones } from "../src/games/slime-atolyesi/orders.ts";
import { Session } from "../src/games/slime-atolyesi/session.ts";
import { FLUFF_FROM, dyes, steps, toppings } from "../src/games/slime-atolyesi/shelf.ts";
import { ENOUGH, MAX, MAX_TOPPINGS, START_FIRM, Slime, type Pigment } from "../src/games/slime-atolyesi/slime.ts";

const W = 23;
const H = 33;
const POUR = 8;

function seeded(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

const run = (slime: Slime, steps: number, act?: (step: number) => void) => {
  for (let i = 0; i < steps; i++) {
    act?.(i);
    slime.step();
  }
};
const sway = (slime: Slime, step: number) => slime.width / 2 + Math.sin(step / 22) * slime.width * 0.27;
const ys = (slime: Slime) => [...slime.y.slice(0, slime.count)];
const total = (slime: Slime, c: number) => {
  let sum = 0;
  for (let i = 0; i < slime.count; i++) sum += slime.pigment[i * 4 + c];
  return sum;
};
const fill = (slime: Slime, seconds = 6) => run(slime, seconds * 60, (i) => slime.glue(sway(slime, i), POUR));
/** İstenen kıvama gelene kadar su veya nişasta */
function thicken(slime: Slime, goal: number) {
  for (let i = 0; i < 1200 && Math.abs(slime.firm - goal) > 0.004; i++) {
    if (slime.firm < goal) slime.starch();
    else slime.water(sway(slime, i), POUR);
    slime.step();
  }
}
const stir = (slime: Slime, seconds: number) => {
  let last = { x: slime.width / 2, y: slime.height - 6 };
  run(slime, seconds * 60, (i) => {
    const next = { x: slime.width / 2 + Math.cos(i / 9) * slime.width * 0.27, y: slime.height - 6 + Math.sin(i / 9) * 2.6 };
    slime.stir(next.x, next.y, next.x - last.x, next.y - last.y);
    last = next;
  });
};
const made = (firm: number) => {
  const slime = new Slime(W, H, seeded(7));
  fill(slime);
  thicken(slime, firm);
  run(slime, 240);
  return slime;
};
/** Ortadan tutup kabın üstüne kadar çeker */
const pull = (slime: Slime) => {
  const from = slime.top(W / 2) + 1.5;
  assert.ok(slime.grab(1, { x: W / 2, y: from }));
  run(slime, 71, (i) => slime.move(1, { x: W / 2, y: from + ((4 - from) * i) / 70 }));
};

// Boş kap, tutkal ve taşmama
const empty = new Slime(W, H, seeded(3));
run(empty, 60, () => empty.sprinkle(1, W / 2, POUR));
run(empty, 200);
assert.equal(empty.toppings.length, 0, "boş kaba düşen süs kaldı");
assert.ok(!empty.grab(1, { x: 5, y: 5 }));
fill(empty, 12);
assert.equal(empty.count, MAX);
assert.equal(empty.glue(W / 2, POUR), false);
assert.equal(empty.firm, START_FIRM);

// Slime: çekilen parça yukarı gelir, dibi kapta kalır. Bırakınca geri iner.
const still = made(0.5);
assert.ok(still.motion < 0.004, `durulmadı: ${still.motion}`);
const slime = made(0.5);
pull(slime);
assert.ok(Math.min(...ys(slime)) < 7, "parça parmakla gelmedi");
assert.ok(ys(slime).filter((y) => y > H * 0.6).length > slime.count * 0.5, "slime tabandan kalktı");
slime.release(1);
run(slime, 480);
assert.ok(Math.min(...ys(slime)) > H * 0.45, "bırakılınca inmedi");

// Su: lif kalmaz, yüzey düzleşir, parmak ancak birkaç damla kaldırır.
const liquid = made(0);
run(liquid, 240);
assert.equal(liquid.fibers.length, 0);
const surface = [5, 8, 11, 14, 17].map((x) => liquid.top(x));
assert.ok(Math.max(...surface) - Math.min(...surface) < 2, `sıvı düz durmuyor: ${surface}`);
pull(liquid);
assert.ok(ys(liquid).filter((y) => y < H * 0.45).length < 30, "sıvı avuçla kalktı");
liquid.release(1);
thicken(liquid, 0.5);
assert.ok(liquid.fibers.length > 500, "nişasta sıvıyı toplamadı");

// Hamur tek parça kalkar.
const dough = made(1);
pull(dough);
assert.ok(ys(dough).filter((y) => y < H * 0.62).length > dough.count * 0.5, "hamur parça olarak kalkmadı");

// Köpük kabartır.
const fluffy = made(0.5);
run(fluffy, 180, () => fluffy.fluff());
run(fluffy, 240);
assert.ok(fluffy.foam === 1 && fluffy.top(W / 2) < still.top(W / 2) - 0.4, "köpük kabartmadı");

// Acımasızca oynansa da bozulmaz; boya kaybolmaz, süsler slime'da kalır.
let popped = 0;
for (let seed = 1; seed <= 5; seed++) {
  const random = seeded(seed * 991);
  const wild = new Slime(W, H, random);
  fill(wild, 4 + seed / 2);
  thicken(wild, seed / 5);
  run(wild, 60, () => wild.tint(W / 2 - 4, [0, 1, 0, 0]));
  run(wild, 160, () => wild.sprinkle(Math.floor(random() * 5), 4 + random() * 15, POUR));
  run(wild, 120);
  assert.equal(wild.toppings.length, MAX_TOPPINGS);
  const before = total(wild, 1);
  run(wild, 700, (i) => {
    if (i % 12 === 0) wild.grab(i % 24 ? 1 : 2, { x: random() * W, y: H * (0.4 + random() * 0.6) });
    if (i % 5 === 0) for (const id of [1, 2]) wild.move(id, { x: random() * W * 1.4 - 4, y: random() * H * 1.4 - 5 });
    if (i % 3 === 0) wild.stir(random() * W, H - random() * 9, random() - 0.5, random() - 0.5);
  });
  wild.release(1);
  wild.release(2);
  popped += wild.popped.length;
  run(wild, 200);
  assert.ok(wild.count <= MAX);
  for (let i = 0; i < wild.count; i++) assert.ok(wild.x[i] >= 0 && wild.x[i] <= W && wild.y[i] >= 0 && wild.y[i] <= H, "kaptan çıktı");
  assert.ok(Math.abs(total(wild, 1) - before) < 0.1, "boya kayboldu");
  for (const { x, y } of wild.toppings) {
    let near = Infinity;
    for (let i = 0; i < wild.count; i++) near = Math.min(near, Math.hypot(wild.x[i] - x, wild.y[i] - y));
    assert.ok(near < 2.2, `süs havada kaldı: ${near}`);
  }
}
assert.ok(popped > 0, "hiç kabarcık çıkmadı");

// Siparişler: bölüm sayısı doğru, kilitli malzeme istenmez, renkler birbirine karışmaz.
assert.equal(LEVELS, slimeAtolyesi.levels);
for (let level = 1; level <= LEVELS; level++) {
  const { topping, foam } = orderFor(levelKey(level));
  if (topping !== null) assert.ok((toppings[topping].from ?? 1) <= level, `${level}. bölüm kilitli süs istiyor`);
  if (foam) assert.ok(level >= FLUFF_FROM, `${level}. bölüm kilitli köpük istiyor`);
}
const today = dayNumber("2026-12-28");
for (let day = today; day < today + 731; day++) {
  const { topping, foam } = orderFor(dayFromNumber(day));
  assert.ok(topping !== null && toppings[topping].from === undefined && !foam);
}
zones.forEach(({ low, high }, i) => assert.equal(zoneOf((low + high) / 2), i));
assert.ok(steps.every(({ tools }) => tools.length <= 6 && tools.every(({ shapes }) => shapes.every(({ d }) => !d.includes("NaN")))));

/** Botun boya tarifi: rengin payı kadar her boyadan dökülür, istenen koyuluğa gelince durur. */
function paint(target: Slime, goal: Pigment) {
  for (let round = 0; round < 14; round++) {
    const mean = target.mean();
    const missing = goal.map((value, c) => value - mean[c]);
    const worst = missing.indexOf(Math.max(...missing));
    if (missing[worst] < 0.05) break;
    const dye = dyes.find(({ pigment }) => pigment[worst] === 1)!;
    for (let i = 0; i < 90 && target.mean()[worst] < goal[worst]; i++) {
      target.tint(sway(target, i), dye.pigment);
      target.step();
    }
    stir(target, 1);
  }
  stir(target, 2.5);
}

const seconds: number[] = [];
for (let level = 1; level <= LEVELS; level++) {
  const session = new Session(levelKey(level), null, null, 1, seeded(level * 77));
  const { order } = session;
  let count = 0;
  const step = session.slime.step.bind(session.slime);
  session.slime.step = () => {
    count++;
    step();
  };
  session.finish();
  assert.equal(session.result(), null, "boş kap teslim edilemez");
  fill(session.slime, 5);
  thicken(session.slime, (zones[order.zone].low + zones[order.zone].high) / 2);
  paint(session.slime, shades[order.shade].pigment);
  if (order.foam) run(session.slime, 70, () => session.slime.fluff());
  if (order.topping !== null) run(session.slime, 90, (i) => i % 6 === 0 && session.slime.sprinkle(order.topping!, W / 2, POUR));
  const { checks } = review(order, session.slime);
  assert.ok(Object.values(checks).every(Boolean), `${level}. sipariş yapılamadı: ${JSON.stringify({ checks, mean: session.slime.mean(), goal: shades[order.shade] })}`);
  session.finish();
  assert.equal(session.result()?.stars, 3);
  assert.equal(session.jars.length, 1);
  assert.equal(new Session(levelKey(level), session.save()).result()?.stars, 3, "kayıt geri gelmedi");
  seconds.push(count / 60);
}

// Karıştırılmamış iki renk yeşil sayılmaz; yanlış slime da teslim edilir ama az yıldız alır.
const lazy = new Session(levelKey(11), null, null, 1, seeded(5));
fill(lazy.slime, 5);
run(lazy.slime, 60, () => lazy.slime.tint(6, [0, 1, 0, 0]));
run(lazy.slime, 60, () => lazy.slime.tint(17, [0, 0, 1, 0]));
assert.ok(!review(lazy.order, lazy.slime).checks.color, "karışmamış renk kabul edildi");
lazy.finish();
assert.equal(lazy.result()?.stars, 1);
assert.ok(lazy.slime.count >= ENOUGH && TOPPINGS_NEEDED < MAX_TOPPINGS);
assert.ok(new Session(levelKey(1)).lockOf("fluff") === FLUFF_FROM && new Session(levelKey(1), null, null, 9).lockOf("fluff") === null);

// Renkler boya gibi karışır.
const strongest = (color: number[]) => color.indexOf(Math.max(...color));
assert.equal(strongest(toColor([0, 0.5, 0.5, 0])), 1, "sarı + mavi = yeşil");
const orange = toColor([0.5, 0.5, 0, 0]);
assert.ok(orange[0] > orange[1] && orange[1] > orange[2] + 60, "kırmızı + sarı = turuncu");
const purple = toColor([0.5, 0, 0.5, 0]);
assert.ok(purple[2] > purple[0] && purple[0] > purple[1] + 40, "kırmızı + mavi = mor");

// Kabın dibi dolu, üstü boş çizilir.
const gloss = new Gloss(W, H, 230, 330);
const out = new Uint8ClampedArray(230 * 330 * 4);
gloss.draw(still, out);
assert.equal(out[(300 * 230 + 115) * 4 + 3], 255);
assert.equal(out[(40 * 230 + 115) * 4 + 3], 0);

console.log(`Slime Atölyesi: ${LEVELS} sipariş yapıldı, bot ${Math.min(...seconds).toFixed(0)}–${Math.max(...seconds).toFixed(0)} sn uğraştı; uzama, su, nişasta, köpük ve renkler tamam.`);
