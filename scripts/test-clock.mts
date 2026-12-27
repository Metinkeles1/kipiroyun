import assert from "node:assert/strict";
import { HEARTS } from "../src/games/quiz.ts";
import { createQuestion, stepFor } from "../src/games/saat-okuma/rules.ts";
import { Session } from "../src/games/saat-okuma/session.ts";
import { STEPS, digital, mistakes, spoken, timesOf } from "../src/games/saat-okuma/time.ts";
import { createRandom } from "../src/lib/random.ts";

const at = (hour: number, minute: number) => (hour % 12) * 60 + minute;
const known: [number, number, string, string][] = [
  [3, 0, "3:00", "saat üç"],
  [12, 30, "12:30", "on iki buçuk"],
  [3, 15, "3:15", "üçü çeyrek geçiyor"],
  [3, 45, "3:45", "dörde çeyrek var"],
  [12, 5, "12:05", "on ikiyi beş geçiyor"],
  [11, 50, "11:50", "on ikiye on var"],
  [12, 35, "12:35", "bire yirmi beş var"],
  [9, 20, "9:20", "dokuzu yirmi geçiyor"],
];
for (const [hour, minute, number, words] of known) assert.deepEqual([digital(at(hour, minute)), spoken(at(hour, minute))], [number, words]);

for (const step of STEPS) {
  const times = timesOf(step);
  assert.equal(new Set(times.map(spoken)).size, times.length, "her saatin okunuşu ayrıdır");
  assert.ok(times.every((time) => !spoken(time).includes("undefined")));
  for (const time of times) {
    const wrong = mistakes(time, step);
    assert.ok(wrong.length >= 3, digital(time));
    assert.ok(wrong.every((other) => other !== time && times.includes(other)), digital(time));
  }
}

const random = createRandom(5);
for (let i = 0; i < 4000; i++) {
  const index = i % 50;
  const recent = timesOf(60).slice(0, 10);
  const { options, correct } = createQuestion(random, index, recent);
  assert.equal(new Set(options).size, 4);
  assert.ok(!recent.includes(options[correct]));
  assert.ok(options.every((time) => time % stepFor(index) === 0));
}

const session = new Session("2026-12-28", 4);
for (let i = 0; i < 80; i++) {
  session.answer(session.question.correct);
  session.next();
}
assert.deepEqual([session.status.right, session.hearts], [80, HEARTS]);
console.log("Saat Kaç: 144 saatin okunuşu ve yanlış seçenekleri denendi.");

// Yanlışlarım: yalnızca yanlış bilinenler gelir, hepsi bilinince biter; can ve rekor etkilenmez.
const learner = new Session("2026-12-28", 9);
const wrongAnswer = () => (learner.question.correct + 1) % 4;
while (learner.result() === null) {
  learner.answer(wrongAnswer());
  learner.next();
}
const wrongTimes = learner.missed.map(({ options, correct }) => options[correct]).sort();
assert.equal(wrongTimes.length, HEARTS);
learner.practice();
assert.deepEqual([learner.status.left, learner.hearts, learner.result()], [HEARTS, HEARTS, null]);
learner.answer(wrongAnswer());
learner.next();
assert.deepEqual([learner.status.left, learner.hearts], [HEARTS, HEARTS], "yanlış soru sıranın sonuna geçer");
const practiced: number[] = [];
while (learner.status.phase === "asking") {
  practiced.push(learner.question.options[learner.question.correct]);
  learner.answer(learner.question.correct);
  learner.next();
}
assert.deepEqual(practiced.sort(), wrongTimes);
assert.deepEqual([learner.status.phase, learner.result(), learner.missed.length], ["practiced", null, HEARTS]);
learner.restart();
assert.deepEqual([learner.status.phase, learner.status.left, learner.missed.length], ["asking", 0, 0]);

// Hızlı cevap ek puan verir; süre biterse puan eksilmez, can gitmez.
const quick = new Session("2026-12-28", 4);
quick.answer(quick.question.correct, 1);
assert.equal(quick.score, 20);
quick.next();
quick.answer(quick.question.correct, 0);
assert.deepEqual([quick.score, quick.hearts], [32, HEARTS]);
