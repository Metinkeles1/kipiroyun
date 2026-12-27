import { TABLES, withAnswers, type Question, type Table } from "./rules.ts";

/** Sınıf yarışı: iki takım aynı soruları aynı sırayla çözer, hedefe önce varan kazanır. */
export const GOALS = [10, 15, 20] as const;
export type Goal = (typeof GOALS)[number];
/** Yanlış cevaplanan soru, takıma en az bu kadar soru sonra yeniden gelir. */
export const RETRY_AFTER = 3;
export type TeamIndex = 0 | 1;

export type Team = {
  score: number;
  question: Question;
  /** Verilen cevap; sıradaki soruya geçilince null olur. */
  picked: number | null;
  /** Ortak listede sıradaki sorunun yeri */
  next: number;
  /** Takıma sorulan soru sayısı */
  asked: number;
  retries: { question: Question; at: number }[];
};
export type Race = { goal: number; deck: Question[]; teams: [Team, Team]; missed: Question[]; winner: TeamIndex | null };

const DECK_SIZE = 90;
const same = (x: Question, y: Question) => x.a === y.a && x.b === y.b;

function shuffle<T>(random: () => number, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Bütün sorular bir kez sorulmadan hiçbiri yinelenmez. Karışıkta 1 ile çarpma yoktur, fazla kolaydır. */
function createDeck(random: () => number, table: Table): Question[] {
  const numbers = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const pairs = table === null ? TABLES.flatMap((a) => numbers.map((b) => ({ a, b }))) : [1, ...numbers].map((b) => ({ a: table, b }));
  const deck: Question[] = [];
  while (deck.length < DECK_SIZE) {
    const round = shuffle(random, [...pairs]);
    // Yeni tur, önceki turun son sorusuyla başlamaz.
    const last = deck.at(-1);
    if (last && last.a === round[0].a && last.b === round[0].b) round.reverse();
    deck.push(...round.map((pair) => withAnswers(random, pair)));
  }
  return deck;
}

export function createRace(random: () => number, table: Table, goal: number): Race {
  const deck = createDeck(random, table);
  const team = (): Team => ({ score: 0, question: deck[0], picked: null, next: 1, asked: 1, retries: [] });
  return { goal, deck, teams: [team(), team()], missed: [], winner: null };
}

const withTeam = (race: Race, index: TeamIndex, team: Team): Race => ({
  ...race,
  teams: index === 0 ? [team, race.teams[1]] : [race.teams[0], team],
});

/** Takımın cevabı. Yarış bittiyse veya soru zaten cevaplandıysa hiçbir şey değişmez. */
export function answer(race: Race, index: TeamIndex, choice: number): Race {
  const team = race.teams[index];
  if (race.winner !== null || team.picked !== null) return race;
  const { question } = team;
  if (choice === question.correct) {
    const score = team.score + 1;
    return { ...withTeam(race, index, { ...team, score, picked: choice }), winner: score >= race.goal ? index : null };
  }
  const retries = [...team.retries, { question: turned(question), at: team.asked + RETRY_AFTER }];
  const missed = race.missed.some((other) => same(other, question)) ? race.missed : [...race.missed, question];
  return { ...withTeam(race, index, { ...team, picked: choice, retries }), missed };
}

/** Yeniden sorulan soruda cevapların yeri değişir; yeri ezberleyen değil, sonucu bilen kazanır. */
const turned = ({ a, b, answers, correct }: Question): Question => ({
  a,
  b,
  answers: [answers[2], answers[0], answers[1]],
  correct: (correct + 1) % 3,
});

/** Cevap gösterildikten sonra sıradaki soru. */
export function advance(race: Race, index: TeamIndex): Race {
  const team = race.teams[index];
  if (race.winner !== null || team.picked === null) return race;
  const asked = team.asked + 1;
  const due = team.retries.find(({ at }) => at < asked);
  if (due) {
    const retries = team.retries.filter((retry) => retry !== due);
    return withTeam(race, index, { ...team, question: due.question, picked: null, asked, retries });
  }
  let next = team.next;
  while (same(race.deck[next % race.deck.length], team.question)) next++;
  return withTeam(race, index, { ...team, question: race.deck[next % race.deck.length], picked: null, asked, next: next + 1 });
}
