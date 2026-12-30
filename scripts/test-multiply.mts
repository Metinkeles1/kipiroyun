import assert from "node:assert/strict";
import { createRandom } from "../src/lib/random.ts";
import { GEARS, HEARTS, LIMITS, OPS, TABLES, createQuestion, multiplyLevel, parseLevel, secondsFor, solve, sumText, toggleOp, writeLevel, type Level } from "../src/games/carpim-yolu/rules.ts";
import { Session } from "../src/games/carpim-yolu/session.ts";

const DAY = "2026-12-28";
const random = createRandom(1);
for (const table of [null, ...TABLES]) {
  let last = null;
  for (let i = 0; i < 2000; i++) {
    const question = createQuestion(random, multiplyLevel(table), i % 80, last);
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

// Her işlem birleşimi ve sayı sınırı
for (let mask = 1; mask < 16; mask++) {
  const ops = OPS.filter((_, i) => mask & (1 << i));
  for (const limit of LIMITS) {
    const level: Level = { ops, table: mask % 2 === 0 ? 7 : null, limit };
    const seen = new Set<string>();
    let last = null;
    for (let i = 0; i < 400; i++) {
      const question = createQuestion(random, level, i % 80, last);
      const { a, b, op, answers, correct } = question;
      seen.add(op);
      assert.equal(answers[correct], solve(question));
      assert.equal(new Set(answers).size, 3, `${sumText(question)}: ${answers}`);
      assert.ok([a, b, ...answers].every((value) => Number.isInteger(value) && value > 0), sumText(question));
      if (op === "toplama") assert.ok(a + b <= limit);
      if (op === "cikarma") assert.ok(a <= limit && a > b);
      if (op === "bolme" && level.table) assert.equal(b, 7);
      if (last) assert.notEqual(sumText(question), sumText(last));
      last = question;
    }
    assert.equal(seen.size, ops.length, "seçilen bütün işlemler sorulur");
    const back = parseLevel(new URLSearchParams(writeLevel(level)))!;
    assert.deepEqual(back.ops, ops, "bağlantı aynı işlemleri açar");
    if (ops.includes("toplama") || ops.includes("cikarma")) assert.equal(back.limit, limit);
    if (ops.includes("carpma") || ops.includes("bolme")) assert.equal(back.table, level.table);
  }
}
const read = (text: string) => parseLevel(new URLSearchParams(text));
assert.deepEqual([read("tablo=7"), read("tablo=karisik"), read("tablo=11"), read("islem=yok"), read("")], [multiplyLevel(7), multiplyLevel(null), undefined, undefined, undefined]);
assert.deepEqual([toggleOp(["carpma"], "carpma"), toggleOp(["carpma"], "bolme"), toggleOp(["carpma", "bolme"], "carpma")], [["carpma"], ["carpma", "bolme"], ["bolme"]]);
assert.ok(secondsFor(1) > secondsFor(GEARS) && secondsFor(GEARS) >= 2.4, "hesap yapacak süre kalır");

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
  session.choose(multiplyLevel(null));
  decide();
  while (session.status.phase === "playing" && asked < limit) session.update(1 / 20);
  return { session, asked };
}
assert.equal(play(1, 1).session.hearts, HEARTS, "hepsini bilen can kaybetmez");
assert.equal(play(1, 1).session.gear, GEARS, "hepsini bilen en yüksek hıza çıkar");
assert.equal(play(2, 0).session.gear, 1, "bilemeyen hızlanmaz");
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
session.choose(multiplyLevel(7));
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

// Yanlışlarım: yalnızca yanlış bilinen işlemler gelir, hepsi bilinince biter.
const learner = play(2, 0).session;
const wrongs = learner.wrongs.map(({ a, b }) => `${a}×${b}`).sort();
assert.ok(wrongs.length > 0);
learner.practice();
assert.deepEqual([learner.status.phase, learner.status.left, learner.result()], ["playing", wrongs.length, null]);
const practiced = new Set<string>();
let failed = false;
while (learner.status.phase === "playing") {
  if (!learner.answered) {
    practiced.add(`${learner.question.a}×${learner.question.b}`);
    // İlk soru bir kez yanlış bilinir; can gitmez, soru yeniden gelir.
    learner.lane = failed ? learner.question.correct : (learner.question.correct + 1) % 3;
  } else if (learner.answered === "wrong") failed = true;
  learner.update(1 / 20);
}
assert.deepEqual([...practiced].sort(), wrongs);
assert.deepEqual([learner.status.phase, learner.hearts, learner.result()], ["practiced", HEARTS, null]);

// Kapı, oyuncu ilk kez dokunana kadar bekler; "Soru seç" beklemeyi bitirir.
const patient = new Session("2027-01-01", 5);
patient.choose(multiplyLevel(null));
patient.wait();
for (let i = 0; i < 600; i++) patient.update(1 / 60);
assert.ok(patient.progress === 0 && patient.status.waiting);
patient.go();
patient.update(1 / 60);
assert.ok(patient.progress > 0 && !patient.status.waiting);
patient.wait();
patient.restart(6);
assert.ok(!patient.status.waiting);
