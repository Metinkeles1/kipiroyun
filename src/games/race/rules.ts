/** Yarış: iki, üç veya dört taraf aynı soruları aynı sırayla çözer, hedefe önce varan kazanır. Soruyu her oyun kendi verir. */
export const GOALS = [10, 15, 20] as const;
export type Goal = (typeof GOALS)[number];
/** Yanlış cevaplanan soru, o tarafa en az bu kadar soru sonra yeniden gelir. */
export const RETRY_AFTER = 3;
export const DECK_SIZE = 90;
export const TEAM_COUNTS = [2, 3, 4] as const;
export type TeamCount = (typeof TEAM_COUNTS)[number];
/** Tarafın soldan sırası */
export type Side = number;

/** id aynıysa soru aynıdır. Her soruda üç cevap vardır. */
export type RaceQuestion<Answer = unknown> = { id: string; answers: Answer[]; correct: number };

export type Team<Q> = {
  score: number;
  /** Art arda doğru sayısı */
  streak: number;
  question: Q;
  /** Verilen cevap; sıradaki soruya geçilince null olur. */
  picked: number | null;
  /** Ortak listede sıradaki sorunun yeri */
  next: number;
  /** Tarafa sorulan soru sayısı */
  asked: number;
  retries: { question: Q; at: number }[];
};
export type Race<Q> = { goal: number; deck: Q[]; teams: Team<Q>[]; missed: Q[]; winner: Side | null };

export function shuffle<T>(random: () => number, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Doğru cevabı iki yanlışla karıştırır. */
export function mixAnswers<T>(random: () => number, right: T, wrong: T[]): { answers: T[]; correct: number } {
  const answers = shuffle(random, [right, ...shuffle(random, [...wrong]).slice(0, 2)]);
  return { answers, correct: answers.indexOf(right) };
}

/** Bütün konular bir kez sorulmadan hiçbiri yinelenmez. */
export function createDeck<T, Q extends RaceQuestion>(random: () => number, topics: T[], ask: (topic: T, index: number) => Q): Q[] {
  const order: T[] = [];
  while (order.length < DECK_SIZE) {
    const round = shuffle(random, [...topics]);
    // Yeni tur, önceki turun son konusuyla başlamaz.
    if (order.at(-1) === round[0]) round.reverse();
    order.push(...round);
  }
  return order.map(ask);
}

export function createRace<Q extends RaceQuestion>(deck: Q[], goal: number, count: TeamCount = 2): Race<Q> {
  const team = (): Team<Q> => ({ score: 0, streak: 0, question: deck[0], picked: null, next: 1, asked: 1, retries: [] });
  return { goal, deck, teams: Array.from({ length: count }, team), missed: [], winner: null };
}

const withTeam = <Q>(race: Race<Q>, side: Side, team: Team<Q>): Race<Q> => ({
  ...race,
  teams: race.teams.map((other, i) => (i === side ? team : other)),
});

/** Yeniden sorulan soruda cevapların yeri değişir; yeri ezberleyen değil, cevabı bilen kazanır. */
const turned = <Q extends RaceQuestion>(question: Q): Q => {
  const { answers, correct } = question;
  return { ...question, answers: [answers[2], answers[0], answers[1]], correct: (correct + 1) % 3 };
};

/** Bir tarafın cevabı. Yarış bittiyse veya soru zaten cevaplandıysa hiçbir şey değişmez. */
export function answer<Q extends RaceQuestion>(race: Race<Q>, side: Side, choice: number): Race<Q> {
  const team = race.teams[side];
  if (race.winner !== null || team.picked !== null) return race;
  const { question } = team;
  if (choice === question.correct) {
    const score = team.score + 1;
    return { ...withTeam(race, side, { ...team, score, streak: team.streak + 1, picked: choice }), winner: score >= race.goal ? side : null };
  }
  const retries = [...team.retries, { question: turned(question), at: team.asked + RETRY_AFTER }];
  const missed = race.missed.some(({ id }) => id === question.id) ? race.missed : [...race.missed, question];
  return { ...withTeam(race, side, { ...team, streak: 0, picked: choice, retries }), missed };
}

/** Cevap gösterildikten sonra sıradaki soru. */
export function advance<Q extends RaceQuestion>(race: Race<Q>, side: Side): Race<Q> {
  const team = race.teams[side];
  if (race.winner !== null || team.picked === null) return race;
  const asked = team.asked + 1;
  const due = team.retries.find(({ at }) => at < asked);
  if (due) {
    const retries = team.retries.filter((retry) => retry !== due);
    return withTeam(race, side, { ...team, question: due.question, picked: null, asked, retries });
  }
  let next = team.next;
  while (race.deck[next % race.deck.length].id === team.question.id) next++;
  return withTeam(race, side, { ...team, question: race.deck[next % race.deck.length], picked: null, asked, next: next + 1 });
}
