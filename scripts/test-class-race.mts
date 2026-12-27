import assert from "node:assert/strict";
import { GOALS, RETRY_AFTER, advance, answer, createRace, type Race, type TeamIndex } from "../src/games/carpim-yolu/class-race.ts";
import { TABLES } from "../src/games/carpim-yolu/rules.ts";
import { createRandom } from "../src/lib/random.ts";

const name = ({ a, b }: { a: number; b: number }) => `${a}×${b}`;
const right = (race: Race, team: TeamIndex) => race.teams[team].question.correct;
const wrong = (race: Race, team: TeamIndex) => (right(race, team) + 1) % 3;

for (const table of [null, ...TABLES]) {
  for (const goal of GOALS) {
    for (let seed = 0; seed < 40; seed++) {
      const start = createRace(createRandom(seed), table, goal);
      start.deck.forEach(({ a, b, answers, correct }, i) => {
        assert.equal(answers[correct], a * b);
        assert.equal(new Set(answers).size, 3);
        if (table !== null) assert.equal(a, table);
        if (i > 0) assert.notEqual(name(start.deck[i - 1]), name(start.deck[i]), "aynı soru art arda gelmez");
      });
      const round = table === null ? 81 : 10;
      assert.equal(new Set(start.deck.slice(0, round).map(name)).size, round, "bütün sorular sorulmadan yineleme olmaz");

      // İki takım hep bilirse aynı soruları görür; önce varan kazanır.
      let race = start;
      while (race.winner === null) {
        assert.equal(name(race.teams[0].question), name(race.teams[1].question));
        race = answer(race, 0, right(race, 0));
        if (race.winner !== null) break;
        race = answer(race, 1, right(race, 1));
        race = advance(advance(race, 0), 1);
      }
      assert.deepEqual([race.winner, race.teams[0].score, race.teams[1].score], [0, goal, goal - 1]);
      assert.equal(answer(race, 1, right(race, 1)), race, "yarış bitince cevap sayılmaz");
      assert.equal(advance(race, 1), race);
    }
  }
}

// Yanlış soru, yeri değişmiş cevaplarla geri gelir; öteki takımı etkilemez.
let race = createRace(createRandom(3), 7, 15);
const first = race.teams[0].question;
const rival = race.teams[1];
race = answer(race, 0, wrong(race, 0));
assert.equal(race.teams[0].score, 0);
assert.equal(answer(race, 0, first.correct), race, "ikinci dokunuş sayılmaz");
race = advance(race, 0);
for (let i = 0; i < RETRY_AFTER; i++) {
  assert.notEqual(name(race.teams[0].question), name(first), "hemen geri gelmez");
  race = advance(answer(race, 0, right(race, 0)), 0);
}
assert.equal(name(race.teams[0].question), name(first));
assert.notEqual(race.teams[0].question.correct, first.correct);
assert.equal(race.teams[0].question.answers[right(race, 0)], first.a * first.b);
assert.equal(race.teams[1], rival);
assert.deepEqual(race.missed.map(name), [name(first)]);

// Hep yanlış yapan takımın soruları bitmez, aynı soru art arda gelmez.
for (let i = 0; i < 500; i++) {
  const before = name(race.teams[0].question);
  race = advance(answer(race, 0, wrong(race, 0)), 0);
  assert.notEqual(name(race.teams[0].question), before);
}
assert.equal(race.winner, null);
assert.ok(race.missed.length <= 10);
console.log("Sınıf yarışı: bütün tablolar ve hedefler denendi.");
