import assert from "node:assert/strict";
import { FLAG_LEVELS, flagDeck, flagPool } from "../src/games/bayrak-bilmece/race.ts";
import { mathDeck } from "../src/games/carpim-yolu/race.ts";
import { LIMITS, OPS, TABLES, multiplyLevel, solve } from "../src/games/carpim-yolu/rules.ts";
import { SHADOW_LEVELS, shadowDeck } from "../src/games/golge-bul/race.ts";
import { heroes } from "../src/games/heroes.ts";
import { DECK_SIZE, GOALS, RETRY_AFTER, advance, answer, createRace, type Race, type RaceQuestion, type Side } from "../src/games/race/rules.ts";
import { MAP_LEVELS, mapDeck, mapPool } from "../src/games/turkiye-haritasi/race.ts";
import { CLOCK_LEVELS, clockDeck, clockPool } from "../src/games/saat-okuma/race.ts";
import { createRandom } from "../src/lib/random.ts";

type Any = Race<RaceQuestion>;
const right = (race: Any, side: Side) => race.teams[side].question.correct;
const wrong = (race: Any, side: Side) => (right(race, side) + 1) % 3;

/** Listenin genel kuralları ve iki tarafın da hep bildiği yarış */
function check(deck: RaceQuestion[], topics: number) {
  assert.ok(deck.length >= DECK_SIZE);
  deck.forEach(({ id, answers, correct }, i) => {
    assert.equal(answers.length, 3);
    assert.equal(new Set(answers).size, 3, `${id}: cevaplar farklı olmalı`);
    assert.ok(correct >= 0 && correct < 3);
    if (i > 0) assert.notEqual(deck[i - 1].id, id, "aynı soru art arda gelmez");
  });
  assert.equal(new Set(deck.slice(0, topics).map(({ id }) => id)).size, topics, "bütün sorular sorulmadan yineleme olmaz");
  for (const goal of GOALS) {
    let race = createRace(deck, goal);
    while (race.winner === null) {
      assert.equal(race.teams[0].question, race.teams[1].question, "iki taraf aynı soruları görür");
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

/** Üç ve dört takımda son sütundaki takım da kazanabilir; bir takımın cevabı ötekileri değiştirmez. */
function checkCrowd(deck: RaceQuestion[]) {
  for (const count of [3, 4] as const) {
    const last = count - 1;
    let race = createRace(deck, 10, count);
    assert.equal(race.teams.length, count);
    while (race.winner === null) {
      const others = race.teams.slice(0, last);
      race = advance(answer(race, last, right(race, last)), last);
      race.teams.slice(0, last).forEach((team, i) => assert.equal(team, others[i]));
    }
    assert.deepEqual([race.winner, race.teams.map(({ score }) => score)], [last, [...Array(last).fill(0), 10]]);
  }
}

/** Yanlış soru yeri değişmiş cevaplarla geri gelir, öteki tarafı etkilemez, sorular hiç bitmez. */
function checkRetry(deck: RaceQuestion[], topics: number) {
  let race = createRace(deck, 15);
  const first = race.teams[0].question;
  const rival = race.teams[1];
  race = answer(race, 0, wrong(race, 0));
  assert.equal(race.teams[0].score, 0);
  assert.equal(answer(race, 0, first.correct), race, "ikinci dokunuş sayılmaz");
  race = advance(race, 0);
  for (let i = 0; i < RETRY_AFTER; i++) {
    assert.notEqual(race.teams[0].question.id, first.id, "hemen geri gelmez");
    race = advance(answer(race, 0, right(race, 0)), 0);
  }
  const again = race.teams[0].question;
  assert.equal(again.id, first.id);
  assert.notEqual(again.correct, first.correct);
  assert.equal(again.answers[again.correct], first.answers[first.correct]);
  assert.equal(race.teams[1], rival);
  assert.deepEqual(race.missed.map(({ id }) => id), [first.id]);
  for (let i = 0; i < 500; i++) {
    const before = race.teams[0].question.id;
    race = advance(answer(race, 0, wrong(race, 0)), 0);
    assert.notEqual(race.teams[0].question.id, before);
  }
  assert.equal(race.winner, null);
  assert.ok(race.missed.length <= topics);
}

checkCrowd(mathDeck(createRandom(1), multiplyLevel(null)));
for (let seed = 0; seed < 40; seed++) {
  for (const table of [null, ...TABLES]) {
    const deck = mathDeck(createRandom(seed), multiplyLevel(table));
    for (const { a, b, answers, correct } of deck) {
      assert.equal(answers[correct], a * b);
      if (table !== null) assert.equal(a, table);
    }
    const topics = table === null ? 81 : 10;
    check(deck, topics);
    checkRetry(deck, topics);
  }
  for (const limit of LIMITS) {
    const ops = OPS.filter((_, i) => (seed % 15) + 1 & (1 << i));
    const deck = mathDeck(createRandom(seed), { ops, table: seed % 2 ? 7 : null, limit });
    for (const question of deck) assert.equal(question.answers[question.correct], solve(question));
    assert.deepEqual(new Set(deck.slice(0, ops.length).map(({ op }) => op)), new Set(ops), "her işlem sırayla gelir");
    check(deck, 10);
    checkRetry(deck, 200);
  }
  for (const level of FLAG_LEVELS) {
    const deck = flagDeck(createRandom(seed), level);
    const pool = flagPool(level);
    for (const { country, answers, correct } of deck) {
      assert.equal(answers[correct], country);
      assert.ok(answers.every((other) => pool.includes(other)), "seçenekler aynı düzeydendir");
    }
    check(deck, pool.length);
    checkRetry(deck, pool.length);
  }
  for (const level of MAP_LEVELS) {
    const deck = mapDeck(createRandom(seed), level);
    const topics = level === "bolge" ? 7 : mapPool(level).length;
    for (const { target, kind, answers, correct } of deck) {
      assert.equal(answers[correct], target);
      assert.equal(kind === "region", level === "bolge");
    }
    check(deck, topics);
    checkRetry(deck, topics);
  }
  for (const level of CLOCK_LEVELS) {
    const deck = clockDeck(createRandom(seed), level);
    for (const { time, answers, correct } of deck) assert.equal(answers[correct], time);
    const topics = Math.min(clockPool(level).length, DECK_SIZE);
    check(deck, topics);
    checkRetry(deck, clockPool(level).length);
  }
  for (const level of SHADOW_LEVELS) {
    const deck = shadowDeck(createRandom(seed), level);
    for (const { hero, turn, answers, correct } of deck) {
      assert.equal(answers[correct], hero);
      assert.equal(turn !== 0, level === "donuk");
    }
    check(deck, heroes.length);
    checkRetry(deck, heroes.length);
  }
}
console.log("İki kişilik yarış: matematik, saat, harita, bayrak ve gölge soruları denendi.");
