import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { createRandom } from "../src/lib/random.ts";
import { countries } from "../src/games/bayrak-bilmece/countries.ts";
import { createQuestion, tierFor } from "../src/games/bayrak-bilmece/rules.ts";
import { Session } from "../src/games/bayrak-bilmece/session.ts";
import { HEARTS } from "../src/games/quiz.ts";

for (const key of ["code", "name", "capital"] as const) {
  assert.equal(new Set(countries.map((country) => country[key])).size, countries.length - 0, `${key} yinelenmez`);
}
for (const { code, name, capital } of countries) {
  assert.ok(name && capital);
  assert.ok(existsSync(`public/bayraklar/${code}.svg`), `${name} bayrağı yok`);
}
assert.equal(readdirSync("public/bayraklar").length, countries.length);

const random = createRandom(3);
for (let index = 0; index < 3000; index++) {
  const { options, correct } = createQuestion(random, index % 40, ["tr", "de"]);
  assert.equal(new Set(options).size, 4);
  assert.ok(!["tr", "de"].includes(options[correct].code));
  assert.ok(options.every(({ tier }) => tier <= tierFor(index % 40)));
}

const session = new Session("2026-12-28", 4);
let last = "";
for (let i = 0; i < 60; i++) {
  const { options, correct } = session.question;
  assert.notEqual(options[correct].code, last);
  last = options[correct].code;
  session.answer(correct);
  session.answer(correct);
  session.next();
}
assert.deepEqual([session.status.right, session.hearts], [60, HEARTS]);
for (let i = 0; i < HEARTS; i++) {
  session.answer((session.question.correct + 1) % 4);
  session.next();
}
assert.equal(session.result()?.points, session.score);
assert.ok(session.score > 60 * 10);
session.restart();
assert.deepEqual([session.score, session.status.phase], [0, "asking"]);
console.log(`Bayrak Bilmece: ${countries.length} ülke, 60 doğru.`);
