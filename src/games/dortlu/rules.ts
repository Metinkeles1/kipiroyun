import type { Level, Side, VersusRules } from "../../lib/versus.ts";

export const COLUMNS = 7;
export const ROWS = 6;
/** 0 boş, 1 kırmızı, 2 mavi. İlk yedi hücre en alt sıradır. */
export type State = { board: readonly number[]; turn: Side; count: number };
/** Taşın bırakıldığı sütun */
export type Move = number;

export const start = (): State => ({ board: Array(COLUMNS * ROWS).fill(0), turn: 0, count: 0 });

/** Yan yana dört hücrenin bütün yolları */
export const lines: number[][] = [];
for (let row = 0; row < ROWS; row++) {
  for (let column = 0; column < COLUMNS; column++) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const [endX, endY] = [column + dx * 3, row + dy * 3];
      if (endX < 0 || endX >= COLUMNS || endY >= ROWS) continue;
      lines.push([0, 1, 2, 3].map((i) => (row + dy * i) * COLUMNS + column + dx * i));
    }
  }
}
const linesAt = Array.from({ length: COLUMNS * ROWS }, (_, cell) => lines.filter((line) => line.includes(cell)));

/** Sütunda taşın duracağı hücre; sütun doluysa -1. */
export function landing(board: readonly number[], column: number): number {
  for (let cell = column; cell < board.length; cell += COLUMNS) if (board[cell] === 0) return cell;
  return -1;
}

/** Ortadaki sütunlar önce gelir; arama böyle daha erken kesilir. */
const ORDER = [3, 2, 4, 1, 5, 0, 6];
export const legalMoves = ({ board }: State): Move[] => ORDER.filter((column) => landing(board, column) !== -1);

export function play(state: State, column: Move): State | null {
  if (!Number.isInteger(column) || column < 0 || column >= COLUMNS) return null;
  const cell = landing(state.board, column);
  if (cell === -1) return null;
  const board = [...state.board];
  board[cell] = state.turn + 1;
  return { board, turn: state.turn === 0 ? 1 : 0, count: state.count + 1 };
}

export const winningLine = ({ board }: State) =>
  lines.find(([a, b, c, d]) => board[a] !== 0 && board[a] === board[b] && board[a] === board[c] && board[a] === board[d]) ?? null;

export function winner(state: State): Side | "draw" | null {
  const line = winningLine(state);
  if (line) return state.board[line[0]] === 1 ? 0 : 1;
  return state.count === state.board.length ? "draw" : null;
}

/** Sırası gelen oyuncu açısından konumun değeri. */
function evaluate({ board, turn }: State): number {
  let total = 0;
  for (const line of lines) {
    let [own, other] = [0, 0];
    for (const cell of line) {
      if (board[cell] === turn + 1) own++;
      else if (board[cell] !== 0) other++;
    }
    if (other === 0) total += [0, 1, 6, 24, 0][own];
    else if (own === 0) total -= [0, 1, 6, 24, 0][other];
  }
  return total;
}

const WIN = 100_000;

/** Son taşı koyan oyuncu kazandı mı? */
const wins = (board: readonly number[], cell: number) =>
  linesAt[cell].some((line) => line.every((at) => board[at] === board[cell]));

/** Hamleden sonraki konumun, hamleyi yapan oyuncu için değeri */
function valueOf(state: State, column: Move, depth: number, alpha: number, beta: number): number {
  const next = play(state, column)!;
  if (wins(next.board, landing(state.board, column))) return WIN + depth;
  if (next.count === next.board.length) return 0;
  if (depth === 0) return -evaluate(next);
  let best = -Infinity;
  let floor = -beta;
  for (const reply of legalMoves(next)) {
    best = Math.max(best, valueOf(next, reply, depth - 1, floor, -alpha));
    floor = Math.max(floor, best);
    if (floor >= -alpha) break;
  }
  return -best;
}

const DEPTHS: Record<Level, number> = { 0: 0, 1: 1, 2: 2, 3: 4, 4: 6 };

export function choose(state: State, level: Level, random: () => number): Move {
  let best: { move: Move; value: number } | null = null;
  for (const move of legalMoves(state)) {
    // Kolay seviyede büyük pay, bilgisayarın fırsat kaçırmasını sağlar.
    const noise = random() * [60, 24, 8, 3, 2][level];
    const value: number = valueOf(state, move, DEPTHS[level], -Infinity, Infinity) + noise;
    if (!best || value > best.value) best = { move, value };
  }
  return best!.move;
}

export const rules: VersusRules<State, Move> = {
  start,
  play,
  turn: (state) => state.turn,
  winner,
  choose,
  victory: (_, moveCount) => {
    const moves = Math.ceil(moveCount / 2);
    return { score: moves, scoreLabel: "Hamle", summary: `bilgisayarı ${moves} hamlede yendim`, value: moves };
  },
  goals: { three: 11, two: 16, text: (limit) => `En çok ${limit} hamle` },
};
