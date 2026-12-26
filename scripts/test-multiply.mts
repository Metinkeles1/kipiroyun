import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { HEARTS, TABLES, createQuestion, parseTable, secondsFor } from "../src/games/carpim-yolu/rules.ts";
import { Session } from "../src/games/carpim-yolu/session.ts";

const DAY = "2026-12-28";
const random = createRandom(1);
for (const table of [null, ...TABLES]) {
  let last = null;
  for (let i = 0; i < 2000; i++) {
    const question = createQuestion(random, table, i % 80, last);
    const { a, b, answers, correct } = question;
    assert.equal(answers.length, 3);
    assert.equal(new Set(answers).size, 3, `${a}×${b}: cevaplar farklı olmalı ${answers}`);
    assert.equal(answers[correct], a * b);
    assert.ok(answers.every((value) => Number.isInteger(value) && value > 0));
    assert.ok(a >= 2 && a <= 10 && b >= 1 && b <= 10);
    if (table !== null) assert.equal(a, table);
    if (last) assert.ok(a !== last.a || b !== last.b, "aynı soru art arda gelmez");
    last = question;
  }
}
assert.deepEqual([parseTable("7"), parseTable("karisik"), parseTable("11"), parseTable(null)], [7, null, undefined, undefined]);
assert.ok(secondsFor(0) > secondsFor(30) && secondsFor(1000) >= 3, "hesap yapacak süre kalır");

/** Soruların verilen payını bilen oyuncu */
function play(seed: number, skill: number, limit = 200) {
  const session = new Session(DAY, seed);
  const luck = createRandom(seed + 99);
  let asked = 0;
  const decide = () => {
    asked++;
    session.steer(luck() < skill ? session.question.correct : (session.question.correct + 1) % 3);
  };
  session.subscribe((event) => event.type === "question" && decide());
  session.choose(null);
  decide();
  while (session.status.phase === "playing" && asked < limit) session.update(1 / 20);
  return { session, asked };
}
assert.equal(play(1, 1).session.hearts, HEARTS, "hepsini bilen can kaybetmez");
const zero = play(2, 0);
assert.equal(zero.asked, 3);
assert.equal(zero.session.result()?.points, 0);
const scores = [0.6, 0.8, 0.95].map((skill) => {
  const all = Array.from({ length: 40 }, (_, seed) => play(seed, skill).session.score).sort((a, b) => a - b);
  return all[20];
});
assert.ok(scores[0] < scores[1] && scores[1] < scores[2], `bilen çok puan alır ${scores}`);

// Bilinmeyen soru yeniden sorulur, on doğruda can gelir.
const session = new Session(DAY, 5);
session.choose(7);
const first = session.question;
session.steer((first.correct + 1) % 3);
const seen: string[] = [];
session.subscribe((event) => {
  if (event.type !== "question") return;
  seen.push(`${session.question.a}×${session.question.b}`);
  session.steer(session.question.correct);
});
while (seen.length < 12) session.update(1 / 20);
assert.ok(seen.slice(0, 4).includes(`${first.a}×${first.b}`), `yanlış soru geri gelir ${seen}`);
assert.equal(session.hearts, HEARTS);
session.restart();
assert.equal(session.status.phase, "choosing");
console.log(`Çarpım Yolu: %60, %80 ve %95 bilen oyuncunun orta skoru ${scores.join(", ")}.`);
