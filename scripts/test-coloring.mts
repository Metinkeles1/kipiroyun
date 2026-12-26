import assert from "node:assert/strict";
import { levelKey } from "../src/lib/level.ts";
import { LEVELS, paints, pictures } from "../src/games/boyama/pictures.ts";
import { boyama } from "../src/games/boyama/meta.ts";
import { Session, pictureFor } from "../src/games/boyama/session.ts";

assert.equal(new Set(pictures.map(({ name }) => name)).size, LEVELS);
assert.equal(boyama.levels, LEVELS, "meta.ts bölüm sayısı resim sayısıdır");
assert.equal(new Set(paints.map(({ color }) => color)).size, 12);
for (const { name, regions, ink } of pictures) {
  assert.ok(regions.length >= 9 && regions.length <= 26, `${name}: ${regions.length} parça`);
  assert.equal(new Set(regions).size, regions.length, `${name}: aynı parça iki kez var`);
  for (const d of [...regions, ...ink.map((line) => line.d)]) assert.ok(/^M/.test(d) && !/NaN|undefined/.test(d), `${name}: ${d}`);
  for (const d of regions) assert.ok(d.endsWith("Z"), `${name}: açık parça ${d}`);
}
assert.deepEqual(pictures.map((_, i) => pictureFor(levelKey(i + 1))), pictures, "her bölümde ayrı resim");

const day = levelKey(1);
const session = new Session(day);
session.finish();
assert.equal(session.result(), null, "boş resim bitmez");
session.choose(3);
session.picture.regions.forEach((_, i) => session.fill(i));
assert.equal(session.status.left, 0);
session.undo();
assert.equal(session.status.left, 1);
const half = new Session(day, JSON.parse(JSON.stringify(session.save())));
assert.deepEqual(half.fills, session.fills, "yarım resim geri gelir");
assert.equal(new Session(levelKey(2), session.save()).status.started, false);
session.fill(session.fills.indexOf(-1));
session.finish();
assert.equal(session.result()?.stars, 3);
console.log(`Boyama: ${LEVELS} resim, ${pictures.reduce((sum, { regions }) => sum + regions.length, 0)} parça.`);
