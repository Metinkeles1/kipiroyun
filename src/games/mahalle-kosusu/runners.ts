import { dot, line, o, r, ring, type Ink, type Part } from "../heroes.ts";

/** Koşan kahramanların arkadan görünüşü; ölçü ve kimlikler heroes.ts ile aynıdır. */
export type Pose = "left" | "right" | "pass" | "jump" | "throw";
type Runner = {
  id: string;
  stars: number;
  sleeve: string;
  hand: string;
  pant: string;
  shoe: string;
  /** Gövdenin arkasında kalan kanat ve kuyruk */
  under?: Part[];
  body: Part[];
  ink?: Ink[];
  /** Yalnızca Terlik Nine'nin elinde */
  held?: Part[];
};

const p = (color: string, ...paths: string[]): Part[] => paths.map((d) => ({ d, color }));
const WHITE = "#ffffff";
const SKIN = "#ffcfa3";
const TORSO = "M36 57Q50 53 64 57L67 80Q50 85 33 80Z";
const EARS = [o(28, 40, 4, 5), o(72, 40, 4, 5)];
const HAIR = "M27 37Q25 14 50 14Q75 14 73 37Q74 54 50 57Q26 54 27 37Z";

export const runners: Runner[] = [
  {
    id: "susam", stars: 0, sleeve: "#ff9440", hand: SKIN, pant: "#2f6fd0", shoe: "#e8433c",
    body: [...p("#ff9440", TORSO), ...p("#d98a3a", ring(50, 69, 11, 4.5)), ...p(SKIN, ...EARS), ...p("#8a4b22", HAIR), ...p(WHITE, "M29 27Q26 5 50 5Q74 5 71 27Q50 33 29 27Z"), ...p("#e8433c", "M28 26Q50 33 72 26L72 32Q50 39 28 32Z")],
    ink: [[43, 64], [50, 61], [57, 65], [58, 72], [51, 77], [43, 74]].map(([x, y]) => dot(x, y, 1.1, "#fff1c9")),
  },
  {
    id: "cekirdek", stars: 0, sleeve: "#ff5f6d", hand: SKIN, pant: "#3b4a7a", shoe: "#4db05a",
    body: [
      ...p("#ff5f6d", TORSO), ...p("#4db05a", "M39 56L45 55L61 82L54 83ZM61 56L55 55L39 82L46 83Z"), ...p(SKIN, ...EARS, "M31 44Q50 58 69 44Q68 57 50 58Q32 57 31 44Z"),
      ...p("#3f9e4d", "M24 40Q20 7 50 7Q80 7 76 40Q50 54 24 40Z"), ...p("#a6e077", "M34 12Q27 25 31 43L38 45.500Q35 24 42 8ZM66 12Q73 25 69 43L62 45.500Q65 24 58 8Z", "M47 7H53Q56 25 54 47H46Q44 25 47 7Z"),
    ],
    ink: [line("M50 7Q49 3 53 1", 2.4, "#2c6b36")],
  },
  {
    id: "pati", stars: 0, sleeve: "#3b4a7a", hand: "#8d99ab", pant: "#3b4a7a", shoe: "#8d99ab",
    under: p("#8d99ab", "M53 78Q78 92 84 70Q84 60 77 62Q75 74 56 70Z"),
    body: [
      ...p("#3b4a7a", TORSO), ...p("#e8433c", "M34 73Q50 78 66 73V80Q50 85 34 80Z"), ...p("#8d99ab", "M28 31L26 6L46 20Z", "M72 31L74 6L54 20Z"),
      ...p("#a9b5c6", o(50, 38, 24, 20)), ...p("#e8433c", "M26.500 33Q50 40 73.500 33L74 42Q50 49 26 42Z", "M50 41L36 63L45 60L49 67L53 60L62 64Z"),
    ],
    ink: [line("M43 19V26M50 18V26M57 19V26", 1.8)],
  },
  {
    id: "ruzgar", stars: 6, sleeve: "#2fb5c0", hand: SKIN, pant: "#3b4a7a", shoe: "#ffd33d",
    under: p("#d6336c", "M30 34Q12 38 15 57Q20 63 24 55Q24 47 35 45Z", "M70 34Q88 38 85 57Q80 63 76 55Q76 47 65 45Z"),
    body: [...p("#2fb5c0", TORSO), ...p("#ffd33d", "M48 57H53L60 68H54L57 80L42 66H49Z"), ...p("#d6336c", HAIR), ...p("#4a5574", "M27 24Q50 32 73 24L73 31Q50 39 27 31Z")],
    ink: [line("M50 34V56", 1.2)],
  },
  {
    id: "vida", stars: 15, sleeve: "#4a5574", hand: "#ff9440", pant: "#4a5574", shoe: "#ffd33d",
    body: [
      ...p("#2f7de1", r(33, 56, 34, 26, 5)), ...p("#ffd33d", "M46 64H54V69Q64 64 64 70T54 73V77H46V73Q36 76 36 70T46 69Z"), ...p("#4a5574", r(47.500, 6, 5, 12, 1)), ...p("#e8433c", o(50, 7, 5)),
      ...p("#ff9440", r(20, 30, 9, 15, 3), r(71, 30, 9, 15, 3)), ...p("#2f7de1", r(26, 15, 48, 41, 9)), ...p("#1f5fb8", r(36, 26, 28, 18, 4)),
    ],
    ink: [line("M41 31H59M41 35H59M41 39H59", 1.6, "#8fc2ff"), ...[[31, 20], [69, 20], [31, 51], [69, 51]].map(([x, y]) => dot(x, y, 1.2))],
  },
  {
    id: "patlak", stars: 30, sleeve: "#4db05a", hand: "#fff7df", pant: "#3f9e4d", shoe: "#e8433c",
    body: [
      ...p("#ffd33d", "M50 14Q71 18 71 50Q70 82 50 85Q30 82 29 50Q29 18 50 14Z"),
      ...p("#4db05a", "M50 88Q24 87 22 60Q21 46 27 38Q30 58 42 66Q50 74 50 88Z", "M50 88Q76 87 78 60Q79 46 73 38Q70 58 58 66Q50 74 50 88Z"), ...p("#8fd16a", "M50 88Q36 78 38 58Q42 40 50 34Q58 40 62 58Q64 78 50 88Z"),
      ...p("#fff7df", "M30 26Q20 24 24 15Q28 8 35 12Q37 2 47 5Q56 -1 61 8Q71 5 74 14Q80 22 70 26Q64 31 58 26Q50 32 43 26Q36 31 30 26Z"),
    ],
    ink: [line("M36 16Q40 12 43 17M54 11Q60 9 61 15M44 22Q48 19 51 23M64 19Q68 16 70 20", 1.1), line("M50 44V80", 1)],
  },
  {
    id: "kaptan", stars: 50, sleeve: "#c0409a", hand: "#d957b0", pant: "#c0409a", shoe: "#d957b0",
    under: p("#c0409a", "M36 66Q14 66 14 82Q16 88 21 84Q22 77 38 78Z", "M64 66Q86 66 86 82Q84 88 79 84Q78 77 62 78Z"),
    body: [
      ...p("#d957b0", "M26 42Q26 20 50 20Q74 20 74 42Q74 56 67 64Q68 82 50 83Q32 82 33 64Q26 56 26 42Z"),
      ...p("#2b3563", "M18 30Q24 23 28 24Q30 3 50 5Q70 3 72 24Q76 23 82 30Q50 44 18 30Z"), ...p("#ffd33d", "M27 23Q50 33 73 23L73 28Q50 39 27 28Z"),
    ],
    ink: [[38, 52], [50, 58], [61, 50], [43, 70], [57, 72]].map(([x, y]) => dot(x, y, 2.2, "#ffc4ea")),
  },
  {
    id: "alev", stars: 80, sleeve: "#2fa88a", hand: "#2fa88a", pant: "#2fa88a", shoe: "#1f8069",
    body: [
      ...p("#2fa88a", "M36 57Q50 53 64 57Q71 78 62 85Q50 90 38 85Q29 78 36 57Z"), ...p("#ffb35c", "M46 62Q28 38 8 46Q14 52 12 58Q18 58 19 65Q25 64 28 71Q35 68 46 74Z", "M54 62Q72 38 92 46Q86 52 88 58Q82 58 81 65Q75 64 72 71Q65 68 54 74Z"),
      ...p("#2fa88a", "M44 78Q50 74 56 78Q60 92 74 90L73 84L84 91L75 99L74 95Q50 98 44 78Z"), ...p("#ff7a1f", "M50 56L55 63L50 66L55 73L50 78L45 73L50 66L45 63Z"),
      ...p("#2fa88a", o(50, 37, 24, 20)), ...p("#e8433c", "M25 34Q24 4 50 4Q76 4 75 34Q50 46 25 34Z", "M19 33Q50 43 81 33Q83 41 74 43Q50 52 26 43Q17 41 19 33Z"),
    ],
    ink: [line("M50 5V38", 1.4), line("M38 63Q26 52 16 50M62 63Q74 52 84 50", 1)],
  },
];

export const granny: Runner = {
  id: "nine", stars: 0, sleeve: "#8a55d7", hand: SKIN, pant: SKIN, shoe: "#ff86b8",
  body: [
    ...p("#8a55d7", "M36 57Q50 53 64 57L73 84Q50 90 27 84Z"), ...p("#fff1c9", "M43 66Q50 72 57 66L62 80Q56 76 50 70Q44 76 38 80Z"), ...p("#c3cad8", o(50, 37, 25, 21), o(50, 14, 10)),
  ],
  ink: [line("M43 14Q50 8 56 15Q51 20 46 15", 1.2), line("M32 30Q50 20 68 30M30 42Q50 34 70 42M38 52Q50 47 62 52", 1.1), ...[[36, 72], [64, 72], [33, 80], [67, 80]].map(([x, y]) => dot(x, y, 1.5, "#ffc4ea"))],
  held: [...p("#ff86b8", "M74 41Q66 24 76 9Q85 2 92 13Q97 27 88 42Q80 50 74 41Z"), ...p("#e0559a", "M72 25Q82 11 95 22L94 32Q83 22 73 34Z")],
};

export const RUNNER_KEY = "mahalle-kosusu:hero";
export const findRunner = (id: unknown) => runners.find((runner) => runner.id === id) ?? runners[0];

const flip = (parts: Part[], isRight: boolean) => parts.map((part) => ({ ...part, isRight }));
const arm = (sleeve: string, hand: string, isUp: boolean, isRight: boolean) =>
  flip(isUp ? [...p(sleeve, "M39 58Q29 58 26 47Q21 44 17 48Q18 65 37 69Z"), ...p(hand, o(21, 45, 5))] : [...p(sleeve, "M39 58Q26 61 23 71Q25 77 31 75Q33 69 40 67Z"), ...p(hand, o(27, 75, 5))], isRight);
/** Geride kalan ayağın tabanı görünür. */
const leg = (pant: string, shoe: string, isUp: boolean, isRight: boolean) =>
  flip(isUp ? [...p(pant, r(37, 74, 11, 9)), ...p(shoe, o(42.500, 85, 6, 6.500))] : [...p(pant, r(38, 74, 10, 17)), ...p(shoe, "M35 96Q34 88 42 88Q49 88 49 96Z")], isRight);

/** Pozun arkadan öne katmanları; isRight olan parçalar aynalanır. */
export function runnerLayers({ sleeve, hand, pant, shoe, under = [], body, ink = [], held = [] }: Runner, pose: Pose) {
  const legsUp = { left: [false, true], right: [true, false], pass: [false, false], jump: [true, true], throw: [false, true] }[pose];
  const armsUp = { left: [true, false], right: [false, true], pass: [false, false], jump: [true, true], throw: [false, true] }[pose];
  return [
    { parts: [...flip(under, false), ...legsUp.flatMap((isUp, i) => leg(pant, shoe, isUp, i === 1)), ...armsUp.flatMap((isUp, i) => (i === 1 && held.length > 0 ? [] : arm(sleeve, hand, isUp, i === 1))), ...flip(body, false)], ink },
    { parts: held.length > 0 ? [...flip(held, false), ...arm(sleeve, hand, true, true)] : [], ink: [] as Ink[] },
  ];
}

