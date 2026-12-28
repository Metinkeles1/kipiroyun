import type { Pick } from "@/lib/picks";

type Direction = readonly [x: number, y: number, z: number];
/** Topun rengi, merkezden dışarı bakan yöne göre hesaplanır; sahnedeki top ve seçim ekranındaki resim aynı deseni kullanır. */
export type Ball = Pick & { trail: string; color: (direction: Direction) => string };
export type Kit = Pick & { shirt: string; shorts: string };

export const BALL_KEY = "penalti:ball";
export const KIT_KEY = "penalti:kit";

const G = (1 + Math.sqrt(5)) / 2;
const SIZE = Math.hypot(1, G);
/** Yirmi yüzlünün köşeleri: topun üstüne eşit dağılmış on iki nokta */
const spots: Direction[] = [-1, 1].flatMap((a) => [-G, G].flatMap((b): Direction[] => [[0, a, b], [a, b, 0], [b, 0, a]])).map(([x, y, z]) => [x / SIZE, y / SIZE, z / SIZE]);
/** En yakın noktaya yakınlık: 1 tam üstü */
const near = ([x, y, z]: Direction) => Math.max(...spots.map((spot) => spot[0] * x + spot[1] * y + spot[2] * z));
const turn = ([x, , z]: Direction) => (Math.atan2(z, x) / Math.PI + 1) / 2;

export const balls: readonly Ball[] = [
  { id: "klasik", name: "Klasik", stars: 0, trail: "#ffffff", color: (d) => (near(d) > 0.93 ? "#23285c" : "#ffffff") },
  { id: "sari", name: "Güneş", stars: 0, trail: "#ffd33d", color: (d) => (near(d) > 0.94 ? "#ff7a2f" : "#ffd33d") },
  { id: "karpuz", name: "Karpuz", stars: 15, trail: "#5fd06a", color: (d) => ((turn(d) * 9 + Math.sin(d[1] * 9) * 0.12) % 1 > 0.5 ? "#2f9e4d" : "#8be07a") },
  { id: "seker", name: "Şeker", stars: 40, trail: "#ff86b8", color: (d) => ((turn(d) * 6 + d[1] * 1.2 + 4) % 1 > 0.5 ? "#ff5f9e" : "#fff2f8") },
  { id: "bocek", name: "Uğur Böceği", stars: 80, trail: "#ff5a4d", color: (d) => (near(d) > 0.95 || Math.abs(d[0]) < 0.06 ? "#2a1a3e" : "#f0413a") },
  { id: "galaksi", name: "Galaksi", stars: 140, trail: "#b18cff", color: (d) => (near(d) > 0.985 ? "#fff3a0" : Math.sin(d[0] * 5 + d[1] * 7) + Math.sin(d[2] * 6) > 0.5 ? "#8a4fd0" : "#3a2f8f") },
];

export const kits: readonly Kit[] = [
  { id: "turkuaz", name: "Turkuaz", stars: 0, shirt: "#19b5b5", shorts: "#ffffff" },
  { id: "kirmizi", name: "Kırmızı", stars: 0, shirt: "#e8433c", shorts: "#ffffff" },
  { id: "mor", name: "Mor", stars: 10, shirt: "#8a4fd0", shorts: "#ffd33d" },
  { id: "yesil", name: "Çimen", stars: 30, shirt: "#8be04e", shorts: "#23285c" },
  { id: "pembe", name: "Pembe", stars: 60, shirt: "#ff6fae", shorts: "#3a2f8f" },
  { id: "altin", name: "Altın", stars: 110, shirt: "#ffc21f", shorts: "#b5521b" },
];
