import assert from "node:assert/strict";
import { dayFromNumber, dayNumber } from "../src/lib/day.ts";
import { levelKey } from "../src/lib/level.ts";
import { LEVELS, columnsFor, deal, plan } from "../src/games/hafiza-kartlari/rules.ts";
import { Session } from "../src/games/hafiza-kartlari/session.ts";

const days = [
  ...Array.from({ length: LEVELS }, (_, i) => levelKey(i + 1)),
  ...Array.from({ length: 730 }, (_, i) => dayFromNumber(dayNumber("2026-12-26") + i)),
];
const totals = { three: 0, two: 0, one: 0 };
for (const day of days) {
  const session = new Session(day);
  const { cards, pairs, theme } = session;
  assert.equal(cards.length, pairs * 2);
  const groups = Map.groupBy(cards, ({ pair }) => pair);
  assert.equal(groups.size, pairs, "her çift ayrı");
  for (const [pair, group] of groups) {
    assert.equal(group.length, 2);
    if (theme === "carpim") {
      const [a, b] = group.map(({ text }) => text).find((text) => text.includes("×"))!.split("×").map(Number);
      assert.equal(a * b, pair);
      assert.ok(group.some(({ text }) => text === String(pair)));
    }
    if (theme === "harf") {
      const [low, high] = group.map(({ text }) => text).sort((a, b) => Number(a === a.toLocaleUpperCase("tr")) - Number(b === b.toLocaleUpperCase("tr")));
      assert.equal(low.toLocaleUpperCase("tr"), high, "büyük ve küçük harf eştir");
    }
  }
  for (const [w, h] of [[340, 420], [900, 500]]) assert.equal(cards.length % columnsFor(cards.length, w, h), 0);

  // Gördüğünü unutmayan oyuncu en az iki yıldız alır.
  const known = new Map<number, number>();
  let next = 0;
  const look = (index: number) => {
    const twin = known.get(cards[index].pair);
    known.set(cards[index].pair, index);
    return twin !== index ? twin : undefined;
  };
  const waiting: [number, number][] = [];
  while (!session.status.over) {
    const pair = waiting.pop();
    if (pair) {
      pair.forEach((index) => session.flip(index));
      continue;
    }
    const first = next++;
    session.flip(first);
    const twin = look(first);
    if (twin !== undefined) {
      session.flip(twin);
      continue;
    }
    const second = next++;
    session.flip(second);
    const other = look(second);
    if (other !== undefined && other !== first) waiting.push([second, other]);
  }
  const { stars } = session.result()!;
  assert.ok(stars! >= 2, `${day}: ${session.status.misses} yanlış, ${pairs} çift`);
  totals[stars === 3 ? "three" : "two"]++;
}

const session = new Session(levelKey(1));
session.restart("friend", 7);
const [a] = session.cards;
const twin = session.cards.findIndex((card, i) => i > 0 && card.pair === a.pair);
const wrong = session.cards.findIndex((card) => card.pair !== a.pair);
session.flip(0);
session.flip(0);
assert.equal(session.open.length, 1, "aynı karta iki kez dokunmak sayılmaz");
session.flip(wrong);
session.close();
assert.equal(session.status.turn, 1, "eş bulamayınca sıra geçer");
session.flip(0);
session.flip(twin);
assert.deepEqual([session.status.turn, session.status.scores], [1, [0, 1]], "eş bulan bir daha oynar");
assert.equal(session.goals, null);
const again = new Session(levelKey(1), JSON.parse(JSON.stringify(session.save())));
assert.deepEqual([again.cards, again.status], [session.cards, session.status], "yarım oyun geri gelir");
assert.deepEqual(plan(levelKey(1)), { theme: "arkadas", pairs: 3 });
assert.notDeepEqual(deal("harf", 6, 1), deal("harf", 6, 2));
console.log(`Hafıza Kartları: ${days.length} masa; iyi oyuncu ${totals.three} kez üç, ${totals.two} kez iki yıldız aldı.`);
