/**
 * Kıpır Ekibi: bize ait on kahraman. Boyama, Gölge Bul ve kapaklar aynı çizimi kullanır.
 * Ölçü 100x100 birimdir. scene arka plan, parts kahramanın arkadan öne parçaları, ink boyanmayan üst çizgilerdir.
 */
export type Part = { d: string; color: string };
/** width 0 dolgu demektir; color yoksa mürekkep rengidir. */
export type Ink = { d: string; width: number; color?: string };
export type Hero = { id: string; name: string; about: string; scene: Part[]; parts: Part[]; ink: Ink[] };

export const o = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
export const r = (x: number, y: number, w: number, h: number, c = 2) =>
  `M${x + c} ${y}h${w - 2 * c}q${c} 0 ${c} ${c}v${h - 2 * c}q0 ${c} ${-c} ${c}h${2 * c - w}q${-c} 0 ${-c} ${-c}v${2 * c - h}q0 ${-c} ${c} ${-c}Z`;
/** Ortası boş halka; iç çember ters yönde çizilir. */
export const ring = (x: number, y: number, out: number, hole: number) =>
  `${o(x, y, out)}M${x - hole} ${y}a${hole} ${hole} 0 1 1 ${hole * 2} 0a${hole} ${hole} 0 1 1 ${-hole * 2} 0Z`;
export const starPath = (x: number, y: number, size: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const [length, angle] = [i % 2 === 0 ? size : size * 0.45, (i * Math.PI) / 5 - Math.PI / 2];
    return `${(x + Math.cos(angle) * length).toFixed(1)} ${(y + Math.sin(angle) * length).toFixed(1)}`;
  }).join("L")}Z`;
const cloud = (x: number, y: number, s = 1) =>
  `M${x} ${y}a${6 * s} ${6 * s} 0 0 1 ${3 * s} ${-11 * s}a${8 * s} ${8 * s} 0 0 1 ${14 * s} ${-2 * s}a${6.5 * s} ${6.5 * s} 0 0 1 ${3 * s} ${13 * s}Z`;

const p = (color: string, ...paths: string[]): Part[] => paths.map((d) => ({ d, color }));
export const line = (d: string, width = 1.4, color?: string): Ink => ({ d, width, color });
export const dot = (x: number, y: number, size: number, color?: string): Ink => ({ d: o(x, y, size), width: 0, color });
const WHITE = "#ffffff";
const SKIN = "#ffcfa3";

/** Kocaman gözler; kaşlar içe eğik olunca kahraman kararlı görünür. */
export function eyes(x: number, y: number, gap: number, size: number, brow = 2.4, look = 0.8): Ink[] {
  return [-1, 1].flatMap((side) => {
    const ex = x + side * gap;
    return [
      { d: o(ex, y, size, size * 1.18), width: 0, color: WHITE },
      line(o(ex, y, size, size * 1.18), 1),
      dot(ex + look, y + size * 0.15, size * 0.58),
      dot(ex + look - size * 0.2, y - size * 0.18, size * 0.2, WHITE),
      ...(brow ? [line(`M${ex + side * size * 1.15} ${y - size * 1.5 - brow}L${ex - side * size * 0.95} ${y - size * 1.5}`, 2.4)] : []),
    ];
  });
}
export const grin = (x: number, y: number, w: number): Ink[] => [
  { d: `M${x - w} ${y}Q${x} ${y + w * 0.3} ${x + w} ${y - w * 0.15}Q${x + w * 0.7} ${y + w * 1.15} ${x - w * 0.1} ${y + w * 1.1}Q${x - w * 0.8} ${y + w * 0.9} ${x - w} ${y}Z`, width: 0, color: "#7a1f3a" },
  { d: `M${x - w * 0.8} ${y + w * 0.08}Q${x} ${y + w * 0.32} ${x + w * 0.85} ${y - w * 0.05}L${x + w * 0.68} ${y + w * 0.36}Q${x} ${y + w * 0.6} ${x - w * 0.68} ${y + w * 0.4}Z`, width: 0, color: WHITE },
  line(`M${x - w} ${y}Q${x} ${y + w * 0.3} ${x + w} ${y - w * 0.15}Q${x + w * 0.7} ${y + w * 1.15} ${x - w * 0.1} ${y + w * 1.1}Q${x - w * 0.8} ${y + w * 0.9} ${x - w} ${y}Z`, 1.1),
];
const blush = (x: number, y: number, gap: number): Ink[] => [-1, 1].map((side) => ({ d: o(x + side * gap, y, 3, 2), width: 0, color: "rgb(255 90 120 / 0.4)" }));

const scene = (sky: string, land: string, y = 86): Part[] => [...p(sky, "M0 0H100V100H0Z"), ...p(land, `M0 ${y}Q50 ${y - 7} 100 ${y}V100H0Z`)];
const legs = (color: string, shoe: string): Part[] => [
  ...p(color, r(38, 76, 10, 16), r(52, 76, 10, 16)),
  ...p(shoe, "M34 95Q33 88 41 88Q48 88 48 95Z", "M52 95Q52 88 59 88Q67 88 66 95Z"),
];
const TORSO = "M37 59Q50 54 63 59L66 80Q50 85 34 80Z";
const LEFT_ARM = "M38 59Q25 62 22 73Q25 79 31 76Q33 69 40 68Z";
const RIGHT_UP = "M62 59Q72 57 75 47Q80 44 84 48Q83 64 64 69Z";
const LEFT_UP = "M38 59Q28 57 25 47Q20 44 16 48Q17 64 36 69Z";
const RIGHT_ARM = "M62 59Q75 62 78 73Q75 79 69 76Q67 69 60 68Z";
const HEAD = o(50, 38, 22, 20);
const EARS = [o(28, 40, 4, 5), o(72, 40, 4, 5)];

export const heroes: Hero[] = [
  {
    id: "susam", name: "Susam", about: "Simidini bumerang gibi fırlatır.",
    scene: scene("#8fdcff", "#ffd98a"),
    parts: [
      ...legs("#2f6fd0", "#e8433c"),
      ...p("#ff9440", LEFT_ARM), ...p(SKIN, o(26, 76, 5)),
      ...p("#ff9440", RIGHT_UP, TORSO), ...p(WHITE, "M41 62H59L61 80Q50 84 39 80Z"),
      ...p("#d98a3a", ring(83, 31, 14, 5.5)), ...p(SKIN, o(80, 46, 5.5), ...EARS, HEAD),
      ...p("#8a4b22", "M27 38Q23 16 46 15Q78 12 73 38Q69 28 60 29Q54 24 47 30Q36 26 27 38Z"),
      ...p(WHITE, "M31 23Q27 5 51 5Q75 5 70 23Q50 14 31 23Z"), ...p("#e8433c", "M29 24Q50 14 72 24L71 30Q50 20 30 30Z", "M37 57Q50 64 63 57L64 62Q50 69 36 62Z"),
    ],
    ink: [
      ...eyes(50, 40, 8, 4.6), ...grin(51, 49, 5), ...blush(50, 47, 15),
      ...[[74, 24], [80, 20], [88, 21], [93, 28], [92, 36], [86, 41], [73, 32], [77, 38]].map(([x, y]) => dot(x, y, 1.1, "#fff1c9")), line("M45 72H55V77H45Z", 1),
    ],
  },
  {
    id: "demlik", name: "Demlik", about: "Kızınca fokur fokur kaynar.",
    scene: scene("#ffe1a8", "#c98b5a"),
    parts: [
      ...p(WHITE, cloud(6, 27, 0.75), cloud(76, 22, 0.8)),
      ...p("#8d99ab", "M73 53Q95 49 92 67Q88 81 71 78L72 71Q84 73 84 65Q83 58 74 61Z", "M29 64Q15 61 9 44L18 40Q23 51 34 53Z"),
      ...p("#e8433c", "M64 31Q78 28 77 40Q74 49 63 46L64 41Q70 42 70 38Q69 35 65 37Z", "M36 40Q27 38 22 27L29 24Q33 31 39 32Z"),
      ...p("#4a5574", "M31 94Q31 85 41 85Q48 86 48 94Z", "M52 94Q52 86 59 85Q69 85 69 94Z"),
      ...p("#c3cfdd", o(50, 67, 27, 21)), ...p("#2fb5c0", "M27.5 78Q50 87 72.5 78Q66 88 50 88Q34 88 27.5 78Z"),
      ...p("#e8433c", o(50, 37, 18, 14)), ...p("#ffd33d", "M37 27Q50 12 63 27Q50 32 37 27Z", o(50, 16, 4)),
      ...p(WHITE, "M50 48Q41 43 43 33L47 37L50 32L53 37L57 33Q59 43 50 48Z"), ...p("#2fb5c0", "M30 53Q50 45 70 53L72 57Q50 49 28 57Z"),
    ],
    ink: [...eyes(50, 64, 9, 5), ...grin(50, 73, 5), ...blush(50, 72, 17), line("M41 28Q50 21 59 28", 1)],
  },
  {
    id: "cekirdek", name: "Çekirdek", about: "Karpuz kasklı, çekirdek ustası.",
    scene: scene("#c9f2ff", "#a6e077"),
    parts: [
      ...legs("#3b4a7a", "#4db05a"),
      ...p("#ff5f6d", RIGHT_UP + LEFT_ARM), ...p(SKIN, o(80, 46, 6)), ...p("#ff5f6d", TORSO), ...p("#4db05a", "M41 57L46 56L48 83L42 82ZM59 57L54 56L52 83L58 82Z"),
      ...p(SKIN, ...EARS, HEAD),
      ...p("#3f9e4d", "M24 35Q22 7 50 7Q78 7 76 35Q50 24 24 35Z"),
      ...p("#a6e077", "M34 12Q29 21 31 31L38 29Q37 18 42 8ZM66 12Q71 21 69 31L62 29Q63 18 58 8Z", "M47 7H53Q55 17 54 27H46Q45 17 47 7Z"),
      ...p("#e9ffd0", "M23 35Q50 23 77 35V40Q50 29 23 40Z"),
      ...p("#3f9e4d", "M3 63H47Q46 88 25 88Q4 88 3 63Z"), ...p("#e9ffd0", "M6 63H44Q42 85 25 85Q8 85 6 63Z"), ...p("#ff4d5e", "M9 63H41Q39 81 25 81Q11 81 9 63Z"),
      ...p(SKIN, o(29, 64, 5.5, 4.5)),
    ],
    ink: [
      ...eyes(50, 41, 8, 4.6), ...grin(50, 50, 4.6), ...blush(50, 48, 15),
      ...[[15, 68], [22, 74], [30, 74], [36, 68], [20, 67]].map(([x, y]): Ink => ({ d: o(x, y, 1, 1.7), width: 0 })), line("M77 43Q80 45 84 43", 1),
    ],
  },
  {
    id: "pati", name: "Pati", about: "Sessiz yürür, yumakla vurur.",
    scene: [...scene("#6a5ad0", "#3f3a8c"), ...p("#ffe9a0", o(88, 13, 8))],
    parts: [
      ...p("#8d99ab", "M62 84Q92 92 92 72Q91 62 84 65Q83 72 84 76Q78 80 64 74Z"),
      ...p("#e8433c", "M70 33L95 22L89 34L97 42L72 42Z"),
      ...p("#3b4a7a", "M36 95Q34 80 40 76H60Q66 80 64 95H52L50 88L48 95Z", LEFT_UP, TORSO, RIGHT_ARM), ...p("#e8433c", "M34 74Q50 79 66 74V80Q50 85 34 80Z"),
      ...p("#ff86b8", o(18, 33, 13)), ...p("#8d99ab", o(20, 46, 5.5), o(74, 76, 5.5)),
      ...p("#8d99ab", "M28 31L26 6L46 20Z", "M72 31L74 6L54 20Z"), ...p("#ffc7dc", "M32 23L31 13L40 20Z", "M68 23L69 13L60 20Z"),
      ...p("#a9b5c6", o(50, 38, 24, 20)), ...p("#e8433c", "M26.500 34Q50 27 73.500 34L74 44Q50 39 26 44Z"), ...p(WHITE, o(50, 50, 10, 6.5)),
    ],
    ink: [
      ...eyes(50, 37, 9, 4.8, 2), { d: "M47 45H53L50 48.500Z", width: 0, color: "#ff86b8" }, line("M50 48Q47 53 44 50M50 48Q53 53 56 50", 1.3),
      line("M37 48L22 47M37 51L23 54M63 48L78 47M63 51L77 54", 1), line("M8 26Q20 24 28 40M6 34Q18 30 24 45M14 21Q28 24 31 34", 1.1), line("M43 19V25M50 18V24M57 19V25", 1.6),
    ],
  },
  {
    id: "nine", name: "Terlik Nine", about: "Terliği hiç ıskalamaz.",
    scene: scene("#ffd6e8", "#b98ae0"),
    parts: [
      ...p("#c3cad8", o(50, 12, 9), o(50, 34, 26, 23)),
      ...p("#ffcfa3", r(40, 78, 7, 13) + r(53, 78, 7, 13)), ...p("#ff86b8", "M34 96Q33 89 41 89Q48 89 48 96Z"), ...p(WHITE, "M52 96Q52 89 59 89Q67 89 66 96Z"),
      ...p("#8a55d7", LEFT_ARM, RIGHT_UP, "M37 59Q50 54 63 59L70 81Q50 87 30 81Z"), ...p("#fff1c9", "M42 64H58L62 79Q50 83 38 79Z"), ...p(SKIN, o(26, 76, 5)),
      ...p("#ff86b8", "M74 41Q66 24 76 9Q85 2 92 13Q97 27 88 42Q80 50 74 41Z"), ...p("#e0559a", "M72 25Q82 11 95 22L94 32Q83 22 73 34Z"), ...p(WHITE, o(83, 21, 4)),
      ...p(SKIN, o(80, 47, 5.5), HEAD),
      ...p("#c3cad8", "M28 37Q26 17 50 17Q74 17 72 37Q66 25 50 25Q34 25 28 37Z"),
    ],
    ink: [
      ...eyes(50, 40, 9, 4.2, 2.6), line(o(41, 40, 7.4), 1.6), line(o(59, 40, 7.4), 1.6), line("M48.400 40H51.600M33.600 39L28 37M66.400 39L72 37", 1.6),
      ...grin(50, 51, 4), ...blush(50, 49.5, 15), line("M44 12Q50 7 55 13Q51 17 47 13", 1.1), ...[[46, 72], [55, 76], [47, 78]].map(([x, y]) => dot(x, y, 1.3, "#ff86b8")), line("M41 30Q45 28 48 30M52 30Q55 28 59 30", 0.8),
    ],
  },
  {
    id: "ruzgar", name: "Rüzgâr", about: "Uçurtmasıyla şimşek yakalar.",
    scene: [...scene("#7cc8f5", "#8edb6d"), ...p(WHITE, cloud(72, 24, 1))],
    parts: [
      ...p("#ff5f3d", "M17 3L31 19H17Z"), ...p("#ffd33d", "M17 3L3 19H17Z"), ...p("#8a55d7", "M17 40L31 19H17Z"), ...p("#2fb5c0", "M17 40L3 19H17Z"),
      ...p("#d6336c", "M30 30Q10 34 13 54Q18 60 22 52Q22 44 33 42Z", "M70 30Q90 34 87 54Q82 60 78 52Q78 44 67 42Z"),
      ...legs("#3b4a7a", "#ffd33d"),
      ...p("#2fb5c0", LEFT_UP, RIGHT_ARM, TORSO), ...p("#ffd33d", "M49 57H52.500L60 68H54L57 80L43 66H49Z"),
      ...p(SKIN, o(20, 47, 5.5), o(74, 76, 5), HEAD),
      ...p("#d6336c", "M27 39Q22 14 50 14Q78 14 73 39Q70 30 62 29Q54 32 42 27Q34 29 27 39Z"),
      ...p("#4a5574", "M27 25Q50 11 73 25L72 31Q50 17 28 31Z"), ...p("#bff3ff", o(40, 20, 7.5, 6), o(60, 20, 7.5, 6)),
    ],
    ink: [...eyes(50, 41, 8, 4.6, 1.8), ...grin(50, 50, 4.6), ...blush(50, 48, 15), line("M17 40Q24 43 20 47", 1.1), line("M36 21L40 16M56 21L60 16", 1.2, WHITE), line("M20 32Q15 36 16 42M80 32Q85 36 84 42", 1)],
  },
  {
    id: "vida", name: "Vida", about: "Bozulan her şeyi onarır, bazen.",
    scene: scene("#ffd0a8", "#8d99ab"),
    parts: [
      ...p("#4a5574", r(37, 78, 9, 12), r(54, 78, 9, 12)), ...p("#ffd33d", r(32, 88, 16, 8, 3), r(52, 88, 16, 8, 3)),
      ...p("#ffd33d", "M74 8Q69 16 74 22L76 26V48H85V26L87 22Q92 16 87 8L84 16H77Z"),
      ...p("#4a5574", LEFT_ARM, RIGHT_UP), ...p("#ff9440", o(26, 76, 6.5), o(80, 47, 6)),
      ...p("#2f7de1", r(33, 57, 34, 25, 5)), ...p("#bff3ff", o(50, 69, 8)),
      ...p("#4a5574", r(47.500, 6, 5, 12, 1)), ...p("#e8433c", o(50, 7, 5)), ...p("#ff9440", r(20, 30, 9, 15, 3), r(71, 30, 9, 15, 3)),
      ...p("#2f7de1", r(26, 15, 48, 41, 9)), ...p("#1f2c52", r(31, 23, 38, 28, 7)),
    ],
    ink: [
      { d: r(36, 28, 9, 12, 3), width: 0, color: "#7dffb0" }, { d: r(55, 28, 9, 12, 3), width: 0, color: "#7dffb0" }, line("M34 25L46 29M66 25L54 29", 3, "#1f2c52"),
      line("M41 44Q50 50 59 43", 2.4, "#7dffb0"), line("M50 64V69L54 71", 1.6), ...[[31, 20], [69, 20], [37, 61], [63, 61], [37, 78], [63, 78]].map(([x, y]) => dot(x, y, 1.2)), line("M34 19H46", 1.6, "#8fc2ff"),
    ],
  },
  {
    id: "kaptan", name: "Kaptan Sekiz", about: "Sekiz kolu, tek hazinesi var.",
    scene: [...scene("#ffc9a0", "#2f9fd0"), ...p("#ffe08a", o(50, 30, 34))],
    parts: [
      ...p("#9a5f34", r(80, 12, 5, 34, 2)), ...p("#ffd33d", "M68 13Q82 1 97 13L93 18Q82 10 72 18Z"),
      ...p("#c0409a", "M34 62Q10 58 9 74Q10 84 18 82Q17 73 24 73Q32 74 38 72Z", "M66 60Q77 60 77 46Q80 40 86 44Q90 64 66 73Z"),
      ...p("#d957b0", "M37 68Q18 78 22 92Q28 97 31 91Q30 84 44 80Z", "M63 68Q82 78 78 92Q72 97 69 91Q70 84 56 80Z", "M44 72Q34 90 42 96Q49 96 47 90Q46 86 51 78Z", "M56 72Q66 90 58 96Q51 96 53 90Q54 86 49 78Z"),
      ...p("#d957b0", "M26 44Q26 20 50 20Q74 20 74 44Q74 56 66 64Q64 76 50 77Q36 76 34 64Q26 56 26 44Z"),
      ...p("#2b3563", "M18 29Q24 24 28 25Q30 3 50 5Q70 3 72 25Q76 24 82 29Q70 34 50 32Q30 34 18 29Z"), ...p("#ffd33d", "M27 24Q50 30 73 24L73 28Q50 34 27 28Z"), ...p(WHITE, starPath(50, 15, 7)),
    ],
    ink: [
      ...eyes(50, 43, 10, 5.6, 2.4), { d: "M53 36Q60 33 68 36Q69 50 60 51Q52 49 53 36Z", width: 0 }, line("M66 37L74 33M54 37L30 31", 1.6),
      ...grin(48, 55, 6), ...[[16, 66], [24, 68], [27, 86], [73, 86], [71, 80], [29, 80], [82, 52]].map(([x, y]) => dot(x, y, 1.5, "#ffc4ea")), ...blush(50, 53, 18),
    ],
  },
  {
    id: "patlak", name: "Patlak Mısır", about: "Heyecanlanınca pat diye patlar.",
    scene: scene("#ff9fb8", "#ffcf5c"),
    parts: [
      ...p("#e8433c", "M33 96Q32 89 41 89Q48 89 48 96Z", "M52 96Q52 89 59 89Q68 89 67 96Z"),
      ...p("#ffd33d", "M50 14Q71 18 71 50Q70 82 50 85Q30 82 29 50Q29 18 50 14Z"),
      ...p("#4db05a", "M50 88Q22 88 19 60Q18 48 24 40Q28 60 42 68Q50 74 50 88Z", "M50 88Q78 88 81 60Q82 48 76 40Q72 60 58 68Q50 74 50 88Z"),
      ...p("#8fd16a", "M50 89Q36 84 36 66Q44 70 50 78Q56 70 64 66Q64 84 50 89Z"),
      ...p("#4db05a", "M23 60Q10 58 8 44Q12 39 16 43Q18 51 27 53Z", "M77 60Q90 58 92 44Q88 39 84 43Q82 51 73 53Z"),
      ...p("#fff7df", o(11, 39, 6), o(89, 39, 6)),
      ...p("#fff7df", "M30 26Q20 24 24 15Q28 8 35 12Q37 2 47 5Q56 -1 61 8Q71 5 74 14Q80 22 70 26Q64 31 58 26Q50 32 43 26Q36 31 30 26Z"),
      ...p("#2b3563", "M30 37H48Q50 39 52 37H70Q71 51 61 51Q53 51 51 42H49Q47 51 39 51Q29 51 30 37Z"),
    ],
    ink: [
      line("M34 40L39 40M55 40L60 40", 1.8, WHITE), ...grin(50, 57, 6), line("M36 16Q40 12 43 17M54 11Q60 9 61 15M44 22Q48 19 51 23M64 19Q68 16 70 20", 1.1),
      ...[[37, 32], [44, 34], [56, 34], [63, 32], [35, 57], [65, 57], [40, 63], [60, 63]].map(([x, y]) => line(`M${x - 1.8} ${y}Q${x} ${y + 2.6} ${x + 1.8} ${y}`, 1, "#d98f00")),
    ],
  },
  {
    id: "alev", name: "Alev", about: "Ejderha ama itfaiyeci.",
    scene: scene("#bdeed2", "#e9a25c"),
    parts: [
      ...p("#2fa88a", "M62 82Q86 92 93 74L98 78L97 64L85 68L89 71Q82 80 65 72Z"),
      ...p("#ffb35c", "M36 60Q22 40 6 44Q12 50 10 56Q16 56 17 63Q23 62 26 69Q32 66 38 70Z", "M64 60Q78 40 94 44Q88 50 90 56Q84 56 83 63Q77 62 74 69Q68 66 62 70Z"),
      ...p("#2fa88a", "M34 95Q31 82 40 78H46L48 95Z", "M66 95Q69 82 60 78H54L52 95Z", "M36 60Q50 54 64 60Q70 78 62 86Q50 91 38 86Q30 78 36 60Z"), ...p("#ffe9a0", "M42 61Q50 58 58 61Q63 76 57 84Q50 87 43 84Q37 76 42 61Z"),
      ...p("#2fa88a", "M39 63Q28 66 28 75Q32 80 36 76Q37 72 42 71Z", "M61 63Q72 66 72 75Q68 80 64 76Q63 72 58 71Z"),
      ...p("#2fa88a", o(50, 37, 24, 19)), ...p("#7fd9bd", o(50, 48, 17, 10)),
      ...p("#e8433c", "M24 28Q26 4 50 4Q74 4 76 28Q50 18 24 28Z", "M18 29Q50 13 82 29Q80 35 73 33Q50 22 27 33Q20 35 18 29Z"), ...p("#ffd33d", "M43 6Q50 3 57 6V17Q50 24 43 17Z"),
      ...p("#ff7a1f", "M56 53Q68 45 73 50Q80 46 87 51Q82 53 84 59Q77 58 74 62Q64 61 56 53Z"),
    ],
    ink: [
      ...eyes(50, 37, 10, 4.8, 1.6), dot(45, 45, 1.2), dot(55, 45, 1.2), ...grin(50, 50, 6.5), line("M42 67Q50 70 58 67M41 73Q50 76 59 73M42 79Q50 82 58 79", 1), line("M50 8V15M46.500 11.500H53.500", 1.6),
      line("M34 60Q26 50 14 48M66 60Q74 50 86 48", 1),
    ],
  },
];

export const heroOf = (id: string) => heroes.find((hero) => hero.id === id)!;
