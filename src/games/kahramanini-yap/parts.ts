import { dot, eyes, grin, line, o, r, ring, starPath, type Ink, type Part } from "../heroes.ts";

export type SlotId = "body" | "face" | "head" | "outfit" | "item" | "back";
/** Bir seçeneğin parçaları; under gövdenin arkasında, over önünde kalır. */
export type Option = { name: string; under?: Part[]; parts: Part[]; ink?: Ink[] };
/** view, düğmede görünen alandır (SVG viewBox). */
export type Slot = { id: SlotId; name: string; view: string; options: Option[] };

const p = (color: string, ...paths: string[]): Part[] => paths.map((d) => ({ d, color }));
const TORSO = "M37 59Q50 54 63 59L66 80Q50 85 34 80Z";
const LEFT_ARM = "M38 59Q25 62 22 73Q25 79 31 76Q33 69 40 68Z";
const RIGHT_UP = "M62 59Q72 57 75 47Q80 44 84 48Q83 64 64 69Z";
const HEAD = o(50, 38, 22, 20);
const EARS = [o(28, 40, 4, 5), o(72, 40, 4, 5)];
const WHITE = "#ffffff";
const brows = line("M37 31L45 34M63 31L55 34", 2.4);

/** Ten rengi ve kulaklar; eller de bu renktedir. */
export const HANDS = ["#ffcfa3", "#a8683c", "#a9b5c6", "#8fc2ff", "#a6e077", "#c98b5a"];
const clothes = (main: string, detail: Part[] = [], ink: Ink[] = []): Omit<Option, "name"> => ({ parts: [...p(main, LEFT_ARM, RIGHT_UP, TORSO), ...detail], ink });

export const slots: Slot[] = [
  {
    id: "body", name: "Yüz", view: "11 2 78 60",
    options: [
      { name: "Çocuk", parts: p("#ffcfa3", ...EARS, HEAD) },
      { name: "Esmer çocuk", parts: p("#a8683c", ...EARS, HEAD) },
      { name: "Kedi", parts: [...p("#8d99ab", "M28 31L26 6L46 20Z", "M72 31L74 6L54 20Z"), ...p("#ffc7dc", "M32 23L31 13L40 20Z", "M68 23L69 13L60 20Z"), ...p("#a9b5c6", o(50, 38, 24, 20))], ink: [line("M33 46L20 44M33 49L21 52M67 46L80 44M67 49L79 52", 1)] },
      { name: "Robot", parts: [...p("#ff9440", r(22, 32, 8, 14, 3), r(70, 32, 8, 14, 3)), ...p("#8fc2ff", r(27, 18, 46, 39, 9))], ink: [[31, 53], [69, 53]].map(([x, y]) => dot(x, y, 1.3)) },
      { name: "Uzaylı", parts: p("#a6e077", "M28 38Q14 34 13 24Q26 24 31 32ZM72 38Q86 34 87 24Q74 24 69 32Z", "M50 17Q76 17 74 38Q71 58 50 58Q29 58 26 38Q24 17 50 17Z") },
      { name: "Ayı", parts: [...p("#9a5f34", o(31, 21, 8), o(69, 21, 8)), ...p("#ffd9a8", o(31, 21, 4), o(69, 21, 4)), ...p("#c98b5a", o(50, 38, 24, 20))] },
    ],
  },
  {
    id: "face", name: "Göz", view: "26 24 48 36",
    options: [
      { name: "Kararlı", parts: [], ink: [...eyes(50, 40, 8, 4.6), ...grin(50, 49.5, 5)] },
      { name: "Güneş gözlüğü", parts: p("#2b3563", "M30 34H48Q50 36 52 34H70Q71 47 61 47Q53 47 51 39H49Q47 47 39 47Q29 47 30 34Z"), ink: [line("M34 37L39 37M55 37L60 37", 1.8, WHITE), ...grin(50, 50, 5)] },
      { name: "Yuvarlak gözlük", parts: [], ink: [...eyes(50, 40, 9, 4.2, 0), line(o(41, 40, 7.4), 1.8, "#c4362f"), line(o(59, 40, 7.4), 1.8, "#c4362f"), line("M48.4 40H51.6", 1.8, "#c4362f"), line("M44 51Q50 57 56 51", 1.8)] },
      { name: "Korsan bandı", parts: [], ink: [...eyes(50, 40, 9, 5), { d: "M52 33Q59 30 67 33Q68 47 59 48Q51 46 52 33Z", width: 0 }, line("M65 34L72 31M53 34L29 29", 1.6), ...grin(48, 50, 5)] },
      { name: "Maske", parts: p("#e8433c", "M29 33Q50 27 71 33L71.500 45Q50 40 28.500 45Z"), ink: [...eyes(50, 38, 9, 4.6, 0), brows, line("M45 51Q50 55 55 51", 1.8)] },
      { name: "Şaşkın", parts: [], ink: [...eyes(50, 38, 9, 6, 0, 0), { d: o(50, 52, 3, 3.800), width: 0, color: "#7a1f3a" }] },
    ],
  },
  {
    id: "head", name: "Baş", view: "16 -2 68 46",
    options: [
      { name: "Karpuz kask", parts: [...p("#3f9e4d", "M24 31Q22 5 50 5Q78 5 76 31Q50 20 24 31Z"), ...p("#a6e077", "M34 10Q29 18 31 27L38 25Q37 15 42 6ZM66 10Q71 18 69 27L62 25Q63 15 58 6Z", "M47 5H53Q55 14 54 23H46Q45 14 47 5Z"), ...p("#e9ffd0", "M23 31Q50 19 77 31V35Q50 24 23 35Z")] },
      { name: "Kaptan şapkası", parts: [...p("#2b3563", "M18 27Q24 22 28 23Q30 1 50 3Q70 1 72 23Q76 22 82 27Q70 32 50 30Q30 32 18 27Z"), ...p("#ffd33d", "M27 22Q50 28 73 22L73 26Q50 32 27 26Z"), ...p(WHITE, starPath(50, 13, 7))] },
      { name: "İtfaiye kaskı", parts: [...p("#e8433c", "M24 27Q26 3 50 3Q74 3 76 27Q50 17 24 27Z", "M18 28Q50 12 82 28Q80 34 73 32Q50 21 27 32Q20 34 18 28Z"), ...p("#ffd33d", "M43 5Q50 2 57 5V16Q50 23 43 16Z")], ink: [line("M50 7V14M46.5 10.5H53.5", 1.6)] },
      { name: "Taç", parts: [...p("#ffd33d", "M28 28L23 5L38 15L50 2L62 15L77 5L72 28Q50 20 28 28Z"), ...p("#e8433c", o(50, 16, 3.5)), ...p("#2fb5c0", o(35, 20, 2.500), o(65, 20, 2.500))] },
      { name: "Patlak saç", parts: p("#fff7df", "M30 28Q18 26 23 15Q27 8 35 12Q37 1 47 5Q56 -1 61 7Q71 4 75 14Q82 24 70 28Q64 33 58 27Q50 33 43 27Q36 33 30 28Z"), ink: [line("M36 16Q40 12 43 17M54 11Q60 9 61 15M44 22Q48 19 51 23M64 19Q68 16 70 20", 1.1)] },
      { name: "Pembe saç ve gözlük", under: p("#d6336c", "M30 30Q10 34 13 54Q18 60 22 52Q22 44 33 42Z", "M70 30Q90 34 87 54Q82 60 78 52Q78 44 67 42Z"), parts: [...p("#d6336c", "M27 37Q22 12 50 12Q78 12 73 37Q70 28 62 27Q54 30 42 25Q34 27 27 37Z"), ...p("#4a5574", "M27 23Q50 9 73 23L72 29Q50 15 28 29Z"), ...p("#bff3ff", o(40, 18, 7.5, 6), o(60, 18, 7.5, 6))], ink: [line("M36 19L40 14M56 19L60 14", 1.2, WHITE)] },
    ],
  },
  {
    id: "outfit", name: "Kıyafet", view: "18 44 70 46",
    options: [
      { name: "Önlük", ...clothes("#ff9440", p(WHITE, "M41 62H59L61 80Q50 84 39 80Z"), [line("M45 72H55V77H45Z", 1)]) },
      { name: "Şimşek", ...clothes("#2fb5c0", p("#ffd33d", "M49 57H52.5L60 68H54L57 80L43 66H49Z")) },
      { name: "Ninja", ...clothes("#3b4a7a", p("#e8433c", "M34 73Q50 78 66 73V80Q50 85 34 80Z", "M43 58L50 68L57 58Z")) },
      { name: "Robot gövde", ...clothes("#2f7de1", p("#bff3ff", o(50, 69, 8)), [line("M50 64V69L54 71", 1.6), dot(38, 62, 1.2), dot(62, 62, 1.2)]) },
      { name: "Yıldızlı", ...clothes("#8a55d7", p("#ffd33d", starPath(50, 70, 9))) },
      { name: "Çizgili", ...clothes("#fff7df", p("#e8433c", "M36.300 63Q50 59 63.700 63L64.300 68Q50 64 35.700 68Z", "M35.200 72Q50 69 64.800 72L65.500 77Q50 75 34.500 77Z")) },
    ],
  },
  {
    id: "item", name: "Eşya", view: "62 0 38 52",
    options: [
      { name: "Simit", parts: p("#d98a3a", ring(83, 31, 14, 5.5)), ink: [[74, 24], [80, 20], [88, 21], [93, 28], [92, 36], [86, 41], [73, 32], [77, 38]].map(([x, y]) => dot(x, y, 1.1, "#fff1c9")) },
      { name: "Terlik", parts: [...p("#ff86b8", "M74 41Q66 24 76 9Q85 2 92 13Q97 27 88 42Q80 50 74 41Z"), ...p("#e0559a", "M72 25Q82 11 95 22L94 32Q83 22 73 34Z"), ...p(WHITE, o(83, 21, 4))] },
      { name: "Anahtar", parts: p("#ffd33d", "M74 8Q69 16 74 22L76 26V48H85V26L87 22Q92 16 87 8L84 16H77Z") },
      { name: "Yumak", parts: p("#ff86b8", o(82, 32, 14)), ink: [line("M70 26Q84 22 92 40M68 34Q80 30 86 45M77 19Q92 22 95 34", 1.1)] },
      { name: "Kazma", parts: [...p("#9a5f34", r(78, 12, 5, 36, 2)), ...p("#ffd33d", "M65 14Q80 1 96 14L92 19Q80 10 69 19Z")] },
      { name: "Sihirli değnek", parts: [...p("#8a55d7", r(78, 22, 4, 26, 1.500)), ...p("#ffd33d", starPath(80, 16, 13))] },
    ],
  },
  {
    id: "back", name: "Sırt", view: "0 32 100 62",
    options: [
      { name: "Boş", parts: [] },
      { name: "Pelerin", parts: p("#e8433c", "M36 56Q18 70 14 93Q24 88 32 93Q42 88 50 93Q58 88 68 93Q76 88 86 93Q82 70 64 56Z") },
      { name: "Ejderha kanadı", parts: p("#ffb35c", "M38 60Q22 40 4 46Q10 52 8 58Q15 58 16 66Q23 65 26 72Q32 69 38 72Z", "M62 60Q78 40 96 46Q90 52 92 58Q85 58 84 66Q77 65 74 72Q68 69 62 72Z") },
      { name: "Kelebek kanadı", parts: [...p("#b98ae0", "M40 64Q18 40 6 52Q2 68 24 70Q10 76 16 88Q28 94 40 76Z", "M60 64Q82 40 94 52Q98 68 76 70Q90 76 84 88Q72 94 60 76Z"), ...p("#ffd33d", o(16, 58, 4), o(84, 58, 4), o(23, 82, 3.500), o(77, 82, 3.500))] },
      { name: "Roket çantası", parts: [...p("#ff7a1f", "M22 84Q20 94 26 99Q32 94 30 84Z", "M70 84Q68 94 74 99Q80 94 78 84Z"), ...p("#c3cfdd", r(18, 58, 16, 28, 6), r(66, 58, 16, 28, 6)), ...p("#e8433c", r(18, 68, 16, 6, 1), r(66, 68, 16, 6, 1))] },
      { name: "Kuyruk", parts: p("#2fa88a", "M62 82Q86 92 93 74L98 78L97 62L83 68L89 71Q82 80 64 72Z") },
    ],
  },
];

export const LEGS: Part[] = [...p("#3b4a7a", r(38, 76, 10, 16), r(52, 76, 10, 16)), ...p("#e8433c", "M34 95Q33 88 41 88Q48 88 48 95Z", "M52 95Q52 88 59 88Q67 88 66 95Z")];
/** Her zemin: gökyüzü, ışık, yer */
export const SCENES = [["#8fdcff", "#b4e8ff", "#8edb6d"], ["#ffc9e0", "#ffdcea", "#b98ae0"], ["#ffe1a8", "#ffedc9", "#ff9440"], ["#6a5ad0", "#7c6ce0", "#3f3a8c"]] as const;

/** Seçimler, slots sırasıyla */
export type Look = number[];

/** Kahramanı arkadan öne çizilecek katmanlara böler. */
export function layersOf(look: Look) {
  const [body, face, head, outfit, item, back] = slots.map(({ options }, i) => options[look[i]]);
  const hand = HANDS[look[0]];
  const layer = ({ parts, ink = [] }: Option) => ({ parts, ink });
  return [
    layer(back), { parts: head.under ?? [], ink: [] }, { parts: LEGS, ink: [] }, layer(outfit), layer(item),
    { parts: p(hand, o(26, 76, 5), o(80, 47, 5.5)), ink: [] }, layer(body), layer(face), layer(head),
  ];
}
