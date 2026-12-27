export const HEARTS = 3;
export const LANES = 3;
export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** null karışık sorudur. */
export type Table = (typeof TABLES)[number] | null;
export const OPS = ["carpma", "toplama", "cikarma", "bolme"] as const;
export type Op = (typeof OPS)[number];
/** Toplama ve çıkarmada geçen en büyük sayı */
export const LIMITS = [10, 20, 100, 1000] as const;
export type Limit = (typeof LIMITS)[number];
/** Öğretmenin seçimi: bir veya birkaç işlem; tablo çarpma ve bölmede, sınır toplama ve çıkarmada geçerlidir. */
export type Level = { ops: readonly Op[]; table: Table; limit: Limit };
export type Sum = { a: number; b: number; op: Op };
export type Question = Sum & { answers: number[]; correct: number };

export const SIGNS: Record<Op, string> = { carpma: "×", toplama: "+", cikarma: "−", bolme: "÷" };
export const OP_NAMES: Record<Op, string> = { carpma: "Çarpma", toplama: "Toplama", cikarma: "Çıkarma", bolme: "Bölme" };
export const LIMIT_NAMES: Record<Limit, string> = { 10: "10’a kadar", 20: "20’ye kadar", 100: "100’e kadar", 1000: "1000’e kadar" };

export const usesTable = ({ ops }: Pick<Level, "ops">) => ops.some((op) => op === "carpma" || op === "bolme");
export const usesLimit = ({ ops }: Pick<Level, "ops">) => ops.some((op) => op === "toplama" || op === "cikarma");
export const multiplyLevel = (table: Table): Level => ({ ops: ["carpma"], table, limit: 20 });

/** İşlemi açar veya kapatır; en az bir işlem açık kalır. */
export function toggleOp(ops: readonly Op[], op: Op): Op[] {
  const next = OPS.filter((other) => (other === op ? !ops.includes(op) : ops.includes(other)));
  return next.length > 0 ? next : [op];
}

export function solve({ a, b, op }: Sum): number {
  if (op === "carpma") return a * b;
  if (op === "toplama") return a + b;
  return op === "cikarma" ? a - b : a / b;
}
export const sumText = (sum: Sum) => `${sum.a} ${SIGNS[sum.op]} ${sum.b}`;

/** Bağlantıdaki ?tablo=7 gibi değer; tanınmazsa undefined. */
export const parseTable = (value: string | null): Table | undefined =>
  value === "karisik" ? null : TABLES.find((table) => String(table) === value);

/** ?islem=toplama,carpma&sayi=100&tablo=7. Yalnızca tablo yazan eski bağlantılar çarpma açar. */
export function parseLevel(params: URLSearchParams): Level | undefined {
  const asked = params.get("islem")?.split(",") ?? [];
  const ops = OPS.filter((op) => asked.includes(op));
  const table = parseTable(params.get("tablo"));
  if (ops.length === 0) return table === undefined ? undefined : multiplyLevel(table);
  return { ops, table: table ?? null, limit: LIMITS.find((limit) => String(limit) === params.get("sayi")) ?? 20 };
}

export function writeLevel(level: Level): string {
  const { ops, table, limit } = level;
  const parts = ops.length === 1 && ops[0] === "carpma" ? [] : [`islem=${ops.join(",")}`];
  if (usesLimit(level)) parts.push(`sayi=${limit}`);
  if (usesTable(level)) parts.push(`tablo=${table ?? "karisik"}`);
  return parts.join("&");
}

export const GEARS = 10;
/** Kapının arabaya ulaşma süresi. Vites bilenle yükselir, yanlışta düşer; büyük sayılarda süre uzar. */
export const secondsFor = (gear: number, { op, a }: Pick<Sum, "op" | "a"> = { op: "carpma", a: 2 }) => {
  const extra = op === "carpma" || op === "bolme" ? 1 : a > 100 ? 2.2 : a > 20 ? 1.5 : 1;
  return 7.5 * 0.885 ** (gear - 1) * extra;
};

const between = (random: () => number, low: number, high: number) => low + Math.floor(random() * (high - low + 1));

/** Toplamı veya ilk sayısı sınırı geçmeyen işlem */
export function pickSum(random: () => number, op: "toplama" | "cikarma", limit: Limit): Sum {
  const top = between(random, Math.max(2, limit / 5), limit);
  const b = between(random, 1, top - 1);
  return op === "toplama" ? { a: top - b, b, op } : { a: top, b, op };
}

function pick(random: () => number, { ops, table, limit }: Level, solved: number): Sum {
  const op = ops[Math.floor(random() * ops.length)];
  if (op === "toplama" || op === "cikarma") return pickSum(random, op, limit);
  // Karışık soruda kolay tablolar önce gelir.
  const highest = Math.min(10, 4 + Math.floor(solved / 5));
  const a = table ?? between(random, 2, highest);
  const b = between(random, 1, 10);
  return op === "carpma" ? { a, b, op } : { a: a * b, b: a, op };
}

/** Yanlış cevaplar rastgele değildir: komşu sonuçlar ve sık yapılan hatalardır. */
function nearby(sum: Sum): number[] {
  const { a, b, op } = sum;
  const right = solve(sum);
  if (op === "carpma") return [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, right + 10, right - 10, right + 1, right + 2, a + b];
  if (op === "bolme") return [right + 1, right - 1, right + 2, right - 2, right + 3];
  const big = Math.max(a, b, right);
  if (big > 100) return [right + 10, right - 10, right + 100, right - 100, right + 1, right - 1];
  if (big > 20) return [right + 10, right - 10, right + 1, right - 1, right + 2];
  return [right + 1, right - 1, right + 2, right - 2, right + 3];
}

export function withAnswers(random: () => number, { a, b, op }: Sum): Question {
  const right = solve({ a, b, op });
  const wrong = [...new Set(nearby({ a, b, op }))].filter((value) => value > 0 && value !== right);
  const answers = [right];
  while (answers.length < LANES) answers.push(wrong.splice(Math.floor(random() * Math.min(5, wrong.length)), 1)[0]);
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { a, b, op, answers, correct: answers.indexOf(right) };
}

/** Aynı soru art arda gelmez. */
export function createQuestion(random: () => number, level: Level, solved: number, last: Sum | null): Question {
  let sum = pick(random, level, solved);
  while (last && sumText(sum) === sumText(last)) sum = pick(random, level, solved);
  return withAnswers(random, sum);
}
