import assert from "node:assert/strict";
import { HEARTS } from "../src/games/quiz.ts";
import { REGIONS, REGION_COLORS, inRegion, provinces } from "../src/games/turkiye-haritasi/provinces.ts";
import { HARD_FROM, createQuestion, tierFor } from "../src/games/turkiye-haritasi/rules.ts";
import { Session } from "../src/games/turkiye-haritasi/session.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../src/games/turkiye-haritasi/shapes.ts";
import { createRandom } from "../src/lib/random.ts";

assert.equal(provinces.length, 81);
assert.equal(new Set(provinces.map(({ name }) => name)).size, 81);
// Plaka, ad ve çizim aynı satırda mı? Bilinen iller ve komşularıyla denetlenir.
const plates = { Adana: 1, Ankara: 6, İstanbul: 34, İzmir: 35, Mersin: 33, Van: 65, Zonguldak: 67, Aksaray: 68, Düzce: 81 };
for (const [name, plate] of Object.entries(plates)) assert.equal(provinces[plate - 1].name, name);
const near = (name: string) => provinces.find((province) => province.name === name)!.near.map((plate) => provinces[plate - 1].name).sort();
assert.deepEqual(near("Hatay"), ["Adana", "Gaziantep", "Osmaniye"].sort());
assert.deepEqual(near("İstanbul"), ["Kocaeli", "Tekirdağ", "Kırklareli"].sort());
assert.deepEqual(near("Yalova"), ["Bursa", "Kocaeli"]);
assert.deepEqual(REGIONS.map((_, i) => inRegion(i).length), [11, 8, 8, 13, 18, 14, 9], "bölgelerdeki il sayıları");
assert.equal(REGION_COLORS.length, REGIONS.length);
for (const { name, x, y, known, near: list, region } of provinces) {
  assert.ok(x > 0 && x < MAP_WIDTH && y > 0 && y < MAP_HEIGHT, name);
  assert.ok(known.length > 2 && list.length > 0, name);
  // Her il, bölgesindeki başka bir ile komşudur; yanlış bölge yazılırsa çoğu burada yakalanır.
  assert.ok(list.some((plate) => provinces[plate - 1].region === region), `${name} bölgesinden kopuk`);
}

const random = createRandom(3);
for (let i = 0; i < 4000; i++) {
  const index = i % 60;
  const recent = ["34", "6", "bolge-1"];
  const { kind, options, correct } = createQuestion(random, index, recent);
  assert.equal(new Set(options).size, 4);
  assert.ok(!recent.includes(kind === "region" ? `bolge-${options[correct]}` : String(options[correct])));
  if (kind === "region") continue;
  const chosen = options.map((plate) => provinces[plate - 1]);
  assert.ok(chosen.every(({ tier }) => tier <= tierFor(index)));
  if (index >= HARD_FROM) assert.equal(new Set(chosen.map(({ region }) => region)).size, 1);
}

const session = new Session("2026-12-28", 4);
for (let i = 0; i < 80; i++) {
  session.answer(session.question.correct);
  session.answer(session.question.correct);
  session.next();
}
assert.deepEqual([session.status.right, session.hearts], [80, HEARTS]);
for (let i = 0; i < HEARTS; i++) {
  session.answer((session.question.correct + 1) % 4);
  session.next();
}
assert.equal(session.result()?.points, session.score);
console.log("Türkiye Haritası: 81 il, 7 bölge, 80 doğru.");
