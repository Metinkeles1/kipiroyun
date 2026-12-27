import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { createRandom } from "../src/lib/random.ts";
import { heroes } from "../src/games/heroes.ts";
import { Session as PaintSession } from "../src/games/boyama/session.ts";
import { album } from "../src/games/kahraman-boyama/album.ts";
import { kahramanBoyama } from "../src/games/kahraman-boyama/meta.ts";
import { HEARTS, SPOTS, createQuestion } from "../src/games/golge-bul/rules.ts";
import { Session as ShadowSession } from "../src/games/golge-bul/session.ts";
import { kahramaniniYap } from "../src/games/kahramanini-yap/meta.ts";
import { HANDS, SCENES, slots } from "../src/games/kahramanini-yap/parts.ts";
import { LEVELS, createTask, isLook, plan } from "../src/games/kahramanini-yap/rules.ts";
import { Session as MakerSession } from "../src/games/kahramanini-yap/session.ts";

// Kahramanlar ve boyama albümü
assert.equal(new Set(heroes.map(({ id }) => id)).size, heroes.length);
assert.equal(kahramanBoyama.levels, heroes.length, "meta.ts bölüm sayısı kahraman sayısıdır");
for (const { name, regions, ink } of album) {
  assert.ok(regions.length >= 12 && regions.length <= 26, `${name}: ${regions.length} parça`);
  assert.equal(new Set(regions).size, regions.length, `${name}: aynı parça iki kez var`);
  for (const d of [...regions, ...ink.map((line) => line.d)]) assert.ok(/^M/.test(d) && !/NaN|undefined/.test(d), `${name}: ${d}`);
  for (const d of regions) assert.ok(d.endsWith("Z"), `${name}: açık parça ${d}`);
}
const paint = new PaintSession(levelKey(3), null, album);
assert.equal(paint.picture.name, heroes[2].name);
paint.picture.regions.forEach((_, i) => paint.fill(i));
paint.finish();
assert.equal(paint.result()?.stars, 3);

// Gölge Bul
for (const { id } of heroes) assert.equal(SPOTS[id]?.length, 3, `${id} için büyüteç yeri yok`);
const random = createRandom(5);
const kinds = new Set<string>();
for (let index = 0; index < 2000; index++) {
  const { options, correct, kind, seconds, turn } = createQuestion(random, index % 60, [0, 1, 2, 3]);
  assert.equal(new Set(options).size, 4);
  assert.ok(options[correct] > 3, "son sorulanlar yinelenmez");
  if (index % 60 < 5) assert.deepEqual([seconds, turn], [0, 0], "ilk sorular süresiz ve düzdür");
  else assert.ok(seconds >= 4 && seconds <= 12);
  kinds.add(kind);
}
assert.equal(kinds.size, 3);
const shadow = new ShadowSession("2026-12-28", 4);
for (let i = 0; i < 40; i++) {
  shadow.answer(shadow.question.correct);
  shadow.answer(shadow.question.correct);
  shadow.next();
}
assert.deepEqual([shadow.status.right, shadow.hearts], [40, HEARTS]);
for (let i = 0; i < HEARTS; i++) {
  shadow.update(60);
  assert.equal(shadow.picked, -1, "süre bitince yanlış sayılır");
  shadow.next();
}
assert.equal(shadow.result()?.points, shadow.score);
const idle = new ShadowSession("2026-12-28", 4);
idle.update(600);
assert.equal(idle.status.phase, "asking", "ilk soruda süre yoktur");

// Kahramanını Yap
assert.equal(kahramaniniYap.levels, LEVELS);
assert.equal(slots[0].options.length, HANDS.length);
for (const { name, options } of slots) {
  assert.equal(options.length, 6, name);
  assert.equal(new Set(options.map((option) => option.name)).size, 6, name);
}
const days = [...Array.from({ length: LEVELS }, (_, i) => levelKey(i + 1)), ...Array.from({ length: 730 }, (_, i) => dayFromNumber(dayNumber("2026-12-28") + i))];
for (const day of days) {
  const { count, seconds } = plan(day);
  const { model, start, active, scene } = createTask(count, dayNumber(day));
  assert.ok(isLook(model) && isLook(start) && SCENES[scene]);
  assert.equal(active.length, count);
  assert.equal(model.filter((option, i) => option !== start[i]).length, count, "oyundaki her yer farklı başlar");

  const session = new MakerSession(day);
  assert.equal(session.status.shown, true);
  session.update(60);
  assert.equal(session.status.shown, seconds === 0);
  if (seconds > 0) {
    session.peek();
    assert.deepEqual([session.status.shown, session.status.moves], [true, 1]);
  }
  for (const slot of session.active) {
    session.pickSlot(slot);
    session.choose(session.model[slot]);
  }
  assert.equal(session.result()?.stars, 3, `${day}: bir kez bakan ve yanılmayan üç yıldız alır`);
}
const maker = new MakerSession(levelKey(1));
const outside = slots.findIndex((_, i) => !maker.active.includes(i));
maker.pickSlot(outside);
assert.notEqual(maker.status.slot, outside, "bölümde olmayan yer seçilmez");
maker.setMode("free");
maker.pickSlot(outside);
maker.choose(5);
maker.shuffle(createRandom(9));
assert.equal(maker.result(), null);
assert.ok(isLook(maker.look));
maker.setMode("copy");
assert.deepEqual([maker.status.moves, maker.status.left], [0, 2], "serbest oyun bölümü bozmaz");
maker.pickSlot(maker.active[0]);
maker.choose(maker.model[maker.active[0]]);
const again = new MakerSession(levelKey(1), JSON.parse(JSON.stringify(maker.save())));
assert.deepEqual([again.status.left, again.status.moves], [1, 1], "yarım bölüm geri gelir");
assert.equal(new MakerSession(levelKey(2), maker.save()).status.moves, 0);
assert.equal(isLook([0, 0, 9, 0, 0, 0]), false);
console.log(`Kıpır Ekibi: ${heroes.length} kahraman, ${album.reduce((sum, { regions }) => sum + regions.length, 0)} boyanacak parça, ${LEVELS} kahraman yapma bölümü.`);
