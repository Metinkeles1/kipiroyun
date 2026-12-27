/**
 * Boyama resimleri 100x100 birimdir. regions arkadan öne boyanan parçalardır; ink üstte kalan, boyanmayan çizgiler
 * ve ink dolgulu ayrıntılardır (width 0).
 */
export type Picture = { name: string; regions: string[]; ink: { d: string; width: number; color?: string }[] };

const o = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const r = (x: number, y: number, w: number, h: number, c = 2) =>
  `M${x + c} ${y}h${w - 2 * c}q${c} 0 ${c} ${c}v${h - 2 * c}q0 ${c} ${-c} ${c}h${2 * c - w}q${-c} 0 ${-c} ${-c}v${2 * c - h}q0 ${-c} ${c} ${-c}Z`;
const SKY = "M0 0H100V100H0Z";
const ground = (y: number) => `M0 ${y}Q50 ${y - 10} 100 ${y}V100H0Z`;
const cloud = (x: number, y: number, s = 1) =>
  `M${x} ${y}a${6 * s} ${6 * s} 0 0 1 ${3 * s} ${-11 * s}a${8 * s} ${8 * s} 0 0 1 ${14 * s} ${-2 * s}a${6.5 * s} ${6.5 * s} 0 0 1 ${3 * s} ${13 * s}Z`;
const star = (x: number, y: number, size: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const [length, angle] = [i % 2 === 0 ? size : size * 0.45, (i * Math.PI) / 5 - Math.PI / 2];
    return `${(x + Math.cos(angle) * length).toFixed(1)} ${(y + Math.sin(angle) * length).toFixed(1)}`;
  }).join("L")}Z`;
const line = (d: string, width = 1.2) => ({ d, width });
const dot = (x: number, y: number, size: number) => ({ d: o(x, y, size), width: 0 });
const smile = (x: number, y: number, w: number) => line(`M${x - w} ${y}Q${x} ${y + w * 1.2} ${x + w} ${y}`, 1.5);

export const pictures: Picture[] = [
  {
    name: "Balık",
    regions: [
      SKY, ground(88),
      "M7 92Q1 84 7 78Q12 72 8 65Q19 71 16 80Q13 86 17 92Z",
      "M70 50L94 30Q88 50 94 72Z", "M36 30Q48 10 64 31Z", "M42 68Q46 84 60 68Z",
      o(46, 50, 29, 22), "M32 30.7Q43 50 32 69.3Q17 63 17 50Q17 37 32 30.7Z", "M50 28.4Q59 50 50 71.6Q56 71 61 69Q69 50 61 31Q56 29 50 28.4Z",
      o(20, 24, 5), o(30, 12, 3.6), o(11, 10, 3),
    ],
    ink: [dot(28, 45, 3), smile(25, 55, 3.2), line("M78 46L88 41M78 54L88 60")],
  },
  {
    name: "Çiçek",
    regions: [
      SKY, o(86, 14, 10), ground(84),
      "M48 52H53V92H48Z", "M48 80Q28 80 24 62Q44 62 48 76Z", "M53 74Q70 74 76 56Q56 56 53 70Z",
      ...Array.from({ length: 6 }, (_, i) => o(50.5 + Math.cos((i * Math.PI) / 3) * 17, 38 + Math.sin((i * Math.PI) / 3) * 17, 10.5)),
      o(50.5, 38, 11.5),
    ],
    ink: [dot(46.5, 36, 1.5), dot(54.5, 36, 1.5), smile(50.5, 40, 4)],
  },
  {
    name: "Ev",
    regions: [
      SKY, cloud(8, 24), o(84, 16, 9), ground(80),
      r(62, 20, 9, 20, 1), r(22, 44, 56, 44, 1), "M14 47L50 16L86 47Z", r(43, 62, 15, 26, 1), r(27, 54, 12, 12, 1), r(62, 54, 12, 12, 1), o(50, 36, 6),
      o(10, 80, 9, 11), o(91, 82, 8, 10),
    ],
    ink: [line("M33 54V66M27 60H39M68 54V66M62 60H74"), dot(54.5, 76, 1.3), line("M10 91V84M91 92V86", 1.6)],
  },
  {
    name: "Araba",
    regions: [
      SKY, cloud(10, 26), cloud(64, 18, 0.9), r(-4, 72, 108, 32, 1),
      "M24 50Q28 30 44 30H58Q70 30 78 50Z", "M30 49Q34 35 44 35H48V49Z", "M52 49V35H58Q66 36 71 49Z",
      "M8 72V58Q9 50 20 49H80Q93 51 94 62V72Z", r(86, 55, 8, 7, 2), r(7, 57, 6, 7, 2),
      o(27, 73, 10.5), o(75, 73, 10.5), o(27, 73, 5), o(75, 73, 5),
    ],
    ink: [line("M50 50V71M54 56H60"), line("M6 92H22M38 92H56M72 92H90", 2)],
  },
  {
    name: "Kedi",
    regions: [
      SKY, ground(86),
      "M72 84Q96 80 90 56Q88 48 82 52Q84 70 68 72Z", o(50, 74, 23, 19), o(50, 78, 12, 13),
      "M26 32L24 8L44 20ZM74 32L76 8L56 20Z", "M29 25L28.5 14L38 20ZM71 25L71.5 14L62 20Z", o(50, 38, 27, 23),
      o(39, 91, 8, 5), o(61, 91, 8, 5), "M46 42H54L50 47Z", r(36, 57, 28, 6, 3), o(50, 65, 4),
    ],
    ink: [dot(39, 35, 3.2), dot(61, 35, 3.2), line("M50 47Q46 53 42 50M50 47Q54 53 58 50"), line("M30 42L15 39M30 46L16 49M70 42L85 39M70 46L84 49")],
  },
  {
    name: "Kelebek",
    regions: [
      SKY, ground(90),
      "M47 44Q30 8 12 20Q2 40 24 52Q38 56 47 50Z", "M53 44Q70 8 88 20Q98 40 76 52Q62 56 53 50Z",
      "M47 52Q24 54 20 70Q24 88 38 80Q46 72 47 60Z", "M53 52Q76 54 80 70Q76 88 62 80Q54 72 53 60Z",
      o(24, 33, 7), o(76, 33, 7), o(33, 69, 5), o(67, 69, 5), o(50, 54, 4.6, 23), o(50, 28, 7),
    ],
    ink: [line("M47 22Q44 12 37 12M53 22Q56 12 63 12"), dot(37, 12, 1.6), dot(63, 12, 1.6), dot(47.5, 27, 1.1), dot(52.5, 27, 1.1), smile(50, 29.5, 2.4), line("M46 46H54M45.6 56H54.4M46.4 66H53.6")],
  },
  {
    name: "Dondurma",
    regions: [
      SKY, "M30 52L50 96L70 52Z", o(35, 44, 15), o(65, 44, 15), o(50, 27, 16),
      "M27 50Q50 58 73 50V56Q50 64 27 56Z", o(50, 9, 5), "M66 24L82 6L87 10L70 30Z", star(14, 20, 8), star(87, 72, 8), star(14, 78, 7),
    ],
    ink: [line("M37 66L58 60M42 78L64 66M63 66L42 60M58 78L36 66M47 89L57 80M53 89L43 80", 0.9), dot(45, 27, 1.8), dot(55, 27, 1.8), smile(50, 31, 4), line("M50 4Q52 0 57 1")],
  },
  {
    name: "Roket",
    regions: [
      SKY, o(18, 80, 14), o(13, 76, 3.5), o(23, 85, 3), star(16, 20, 7), star(84, 34, 7), star(80, 84, 6),
      "M42 74Q38 88 50 98Q62 88 58 74Z", "M46 74Q44 84 50 90Q56 84 54 74Z",
      "M35 48Q22 56 23 74L37 68ZM65 48Q78 56 77 74L63 68Z", "M35 74Q28 34 50 6Q72 34 65 74Z", "M39 26Q43 14 50 6Q57 14 61 26Q50 30 39 26Z",
      o(50, 42, 9), o(50, 42, 6), r(35, 62, 30, 6, 1),
    ],
    ink: [line("M46 40Q48 37 51 37", 1.4)],
  },
  {
    name: "Dinozor",
    regions: [
      SKY, o(14, 14, 9), "M58 78L78 34L100 78Z", ground(80),
      "M34 22L28 14L25 25ZM29 34L20 30L23 40ZM28 46L18 45L23 53ZM29 57L19 60L27 65Z",
      "M32 88V70Q8 84 6 66Q18 70 28 56Q26 40 28 30Q32 14 50 14Q70 15 70 28Q69 38 52 38Q54 46 58 54Q64 66 60 88H50V78H42V88Z",
      "M46 40Q52 52 54 60Q56 70 50 76H42Q38 58 46 40Z", "M56 52Q68 50 70 57Q66 60 58 58Z",
      "M78 88Q70 80 78 74Q86 80 78 88Z", o(86, 90, 5, 4),
    ],
    ink: [dot(48, 22, 2.6), line("M56 31Q63 33 68 29", 1.4), dot(65, 22, 1), line("M46 56H52M46 63H53M44 70H51", 0.9)],
  },
  {
    name: "Balon",
    regions: [
      SKY, cloud(4, 34), cloud(70, 74, 1.05), ground(94),
      "M50 6Q18 8 18 38Q20 52 40 66H60Q80 52 82 38Q82 8 50 6Z", "M50 6Q30 14 32 38Q34 52 44 66H56Q66 52 68 38Q70 14 50 6Z", "M50 6Q42 18 42 38Q43 54 48 66H52Q57 54 58 38Q58 18 50 6Z",
      r(39, 76, 22, 14, 3), r(37, 74, 26, 5, 2), "M8 60L22 54L20 62Z",
    ],
    ink: [line("M42 66V74M50 66V74M58 66V74"), line("M39 84H61M46 79V90M54 79V90", 0.8)],
  },
  {
    name: "Tren",
    regions: [
      SKY, cloud(8, 22, 0.8), o(70, 20, 6), o(80, 11, 8), ground(84),
      r(12, 34, 30, 42, 2), r(8, 28, 38, 8, 3), r(18, 41, 18, 14, 2), r(42, 48, 42, 28, 3), r(66, 30, 10, 18, 1), r(63, 26, 16, 6, 2), o(54, 47, 5, 5),
      "M84 66L97 80H84Z", o(84, 56, 4), o(24, 78, 10), o(48, 80, 8), o(70, 80, 8), o(24, 78, 4), o(48, 80, 3), o(70, 80, 3),
    ],
    ink: [line("M24 78L48 80L70 80", 1.8), line("M42 62H84", 1), line("M2 90H98", 1.6)],
  },
  {
    name: "Kale",
    regions: [
      SKY, o(14, 16, 8), cloud(70, 20, 0.9), ground(84),
      "M30 88V46H36V52H43V46H57V52H64V46H70V88Z", r(14, 38, 18, 50, 1), r(68, 38, 18, 50, 1), "M11 39L23 16L35 39Z", "M65 39L77 16L89 39Z",
      "M42 88V72Q42 62 50 62Q58 62 58 72V88Z", o(23, 52, 4, 6), o(77, 52, 4, 6), "M23 16V6L33 10L23 13ZM77 16V6L87 10L77 13Z", "M50 46V30L62 35L50 40Z",
    ],
    ink: [line("M50 62V88M42 76H58", 1), dot(47.5, 80, 0.9), line("M17 66H23M73 74H79M34 58H39M61 60H66", 1)],
  },
];

export const LEVELS = pictures.length;
export const PAPER = "#ffffff";
/** Boya kutusu; sıra, düğmelerin sırasıdır. */
export const paints = [
  { name: "Kırmızı", color: "#e8433c" },
  { name: "Turuncu", color: "#ff9440" },
  { name: "Sarı", color: "#ffd33d" },
  { name: "Yeşil", color: "#4db05a" },
  { name: "Açık yeşil", color: "#a6e077" },
  { name: "Açık mavi", color: "#8fdcff" },
  { name: "Mavi", color: "#2f7de1" },
  { name: "Mor", color: "#8a55d7" },
  { name: "Pembe", color: "#ff86b8" },
  { name: "Ten rengi", color: "#ffcfa3" },
  { name: "Kahverengi", color: "#9a5f34" },
  { name: "Gri", color: "#8d99ab" },
];
