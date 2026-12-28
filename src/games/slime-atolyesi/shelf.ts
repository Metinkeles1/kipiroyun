import type { Pigment } from "./slime.ts";

/** Malzeme çizimleri 40x60 ölçüsündedir ve ağız üst ortadadır (20, 0). Hem düğmede hem kabın üstünde aynısı görünür. */
export type Shape = { d: string; fill: string };
export type Topping = { name: string; /** Slime birimiyle */ size: number; colors: string[]; /** 24x24 */ d: string; shine?: string };
export type ToolId = "glue" | "water" | "starch" | "fluff" | "spoon" | `dye-${number}` | `topping-${number}`;
export type Tool = { id: ToolId; name: string; shapes: Shape[]; /** Bu bölümden önce kilitlidir */ from?: number };

export const dyes: { name: string; color: string; dark: string; pigment: Pigment }[] = [
  { name: "Kırmızı", color: "#ff2e58", dark: "#c4123c", pigment: [1, 0, 0, 0] },
  { name: "Sarı", color: "#ffd61a", dark: "#e09a00", pigment: [0, 1, 0, 0] },
  { name: "Mavi", color: "#1a84ff", dark: "#0a55c4", pigment: [0, 0, 1, 0] },
  { name: "Beyaz", color: "#ffffff", dark: "#c3cbe6", pigment: [0, 0, 0, 0] },
  { name: "Siyah", color: "#3a3848", dark: "#17161f", pigment: [0, 0, 0, 1] },
];

export const toppings: (Topping & { from?: number })[] = [
  { name: "Sim", size: 0.45, colors: ["#ffe45c", "#ffffff", "#7df0ff", "#ff9ae0"], d: "M12 1 21 6.5V17.5L12 23 3 17.5V6.5Z" },
  { name: "Boncuk", size: 0.95, colors: ["#ff5d8f", "#ffd23f", "#3ddc97", "#4da3ff", "#b57bff"], d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", shine: "M8.5 5.5a3 2.2 0 1 0 .1 0Z" },
  { name: "Yıldız", size: 1.2, colors: ["#ffd23f", "#ff8fc7", "#7de3ff"], d: "M12 1.5l3.2 6.8 7.3.9-5.4 5.1 1.4 7.4L12 18l-6.5 3.7 1.4-7.4L1.5 9.2l7.3-.9Z", shine: "M11.8 5.2l1.3 3-2.6.3Z", from: 4 },
  { name: "Kalp", size: 1.15, colors: ["#ff3f6e", "#ff9ac2", "#c06bff"], d: "M12 21.5C-3 12 2.5 2 8 2.6c2 .2 3.3 1.5 4 3 .7-1.5 2-2.8 4-3C21.5 2 27 12 12 21.5Z", shine: "M6.5 6a2.2 1.6 0 1 0 .1 0Z", from: 8 },
  { name: "Çiçek", size: 1.3, colors: ["#ffffff", "#ffb3d9", "#ffe066"], d: "M12 1.5a4.5 4.5 0 0 1 4.3 5.7 4.5 4.5 0 1 1 1 9.1 4.5 4.5 0 1 1-8.2 2.3A4.5 4.5 0 1 1 6.7 7.2 4.5 4.5 0 0 1 12 1.5Z", shine: "M12 9a3 3 0 1 0 .1 0Z", from: 12 },
];
export const FLUFF_FROM = 6;

const BODY = "M9 24Q9 17 16 17H24Q31 17 31 24V52Q31 59 24 59H16Q9 59 9 52Z";
const GLOW: Shape[] = [
  { d: "M12 25Q12 21 15 20.500V54Q12 53 12 50Z", fill: "rgb(255 255 255 / 0.6)" },
  { d: "M31 24V52Q31 59 24 59H20Q27 58 27 51V24Q27 19 24.5 17Q31 17.5 31 24Z", fill: "rgb(30 20 90 / 0.14)" },
];
const LABEL = "M9 31H31V47H9Z";

const dyeTool = ({ name, color, dark }: (typeof dyes)[number], index: number): Tool => ({
  id: `dye-${index}`,
  name,
  shapes: [
    { d: "M18.5 0H21.500L24 11H16Z", fill: dark },
    { d: "M14 10H26Q27 10 27 11V17H13V11Q13 10 14 10Z", fill: "#ffffff" },
    { d: "M14 14H27V17H13V14Z", fill: "rgb(30 20 90 / 0.14)" },
    { d: BODY, fill: color },
    { d: "M9 44Q15 40 20 44T31 44V52Q31 59 24 59H16Q9 59 9 52Z", fill: dark },
    { d: "M20 25Q24.5 31 24.5 34A4.5 4.5 0 0 1 15.5 34Q15.5 31 20 25Z", fill: "rgb(255 255 255 / 0.85)" },
    ...GLOW,
  ],
});

/** Süs kavanozu: içindeki süsler çizilir, kapağı deliklidir. */
const jarTool = ({ name, colors, d, from }: (typeof toppings)[number], index: number): Tool => ({
  id: `topping-${index}`,
  name,
  from,
  shapes: [
    { d: "M9 6Q9 1 14 1H26Q31 1 31 6V13H9Z", fill: "#ff7ab8" },
    { d: "M9 9H31V13H9Z", fill: "#d94a92" },
    { d: "M14 4.500a1.3 1.3 0 1 0 .1 0ZM20 3.500a1.3 1.3 0 1 0 .1 0ZM26 4.500a1.3 1.3 0 1 0 .1 0Z", fill: "#8a1f58" },
    { d: "M7 19Q7 13 13 13H27Q33 13 33 19V53Q33 59 27 59H13Q7 59 7 53Z", fill: "#e4f4ff" },
    ...(index === 0
      ? [[12, 30], [20, 27], [28, 31], [15, 38], [24, 37], [30, 42], [11, 46], [19, 45], [26, 50], [14, 53], [21, 54]]
      : [[14, 31], [25, 29], [19, 40], [29, 42], [12, 48], [23, 52]]
    ).map(([x, y], i) => ({ d: place(d, x, y, index === 0 ? 0.24 : 0.42), fill: colors[i % colors.length] })),
    { d: "M10 20Q10 16.5 13 16V56Q10 55 10 52Z", fill: "rgb(255 255 255 / 0.75)" },
    { d: "M33 19V53Q33 59 27 59H24Q30 58 30 52V19Q30 14 27 13Q33 13 33 19Z", fill: "rgb(30 60 120 / 0.12)" },
  ],
});

/** 24x24 yolu küçültüp (x, y) merkezine taşır. Yaylar için sayılar komut komut okunur. */
function place(d: string, x: number, y: number, scale: number) {
  const size: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, T: 2, A: 7, Z: 0 };
  const round = (value: number) => Number(value.toFixed(2));
  return [...d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)]
    .map(([, command, text]) => {
      const kind = command.toUpperCase();
      const moves = command === kind;
      const numbers = readNumbers(text, kind === "A");
      return command + numbers.map((value, i) => {
        const at = i % (size[kind] || 1);
        if (kind === "A" && at < 5) return at < 2 ? round(value * scale) : value;
        const vertical = kind === "V" || (kind === "A" ? at === 6 : kind !== "H" && at % 2 === 1);
        return round(value * scale + (moves ? (vertical ? y : x) - 12 * scale : 0));
      }).join(" ");
    })
    .join("");
}

/** Yay komutunun bayrakları bitişik yazılabilir ("0 1 0" veya "010"). */
function readNumbers(text: string, arc: boolean) {
  const numbers: number[] = [];
  let rest = text;
  while ((rest = rest.replace(/^[\s,]+/, "")) !== "") {
    const flag = arc && [3, 4].includes(numbers.length % 7);
    const match = rest.match(flag ? /^[01]/ : /^-?(\d+\.?\d*|\.\d+)/);
    if (!match) throw new Error(`Yol okunamadı: ${text}`);
    numbers.push(Number(match[0]));
    rest = rest.slice(match[0].length);
  }
  return numbers;
}

const spoon: Tool = {
  id: "spoon",
  name: "Karıştır",
  shapes: [
    { d: "M17.5 18H22.500L24 56Q24 60 20 60T16 56Z", fill: "#d98f4a" },
    { d: "M20.5 18H22.500L24 56Q24 60 20 60Q22 58 21.5 54Z", fill: "#b56d2f" },
    { d: "M20 0C28 0 31 6 31 12S26 23 20 23 9 18 9 12 12 0 20 0Z", fill: "#e8a662" },
    { d: "M20 3C26 3 28 7.5 28 12S25 20 20 20 12 16.5 12 12 14 3 20 3Z", fill: "#c98142" },
    { d: "M15 7Q17 4.5 20 4.500Q16 7 15 12Q13.5 9.5 15 7Z", fill: "rgb(255 255 255 / 0.5)" },
  ],
};

export const steps: { name: string; tools: Tool[] }[] = [
  {
    name: "Karışım",
    tools: [
      {
        id: "glue",
        name: "Tutkal",
        shapes: [
          { d: "M18 0H22L25 13H15Z", fill: "#ff8a1f" },
          { d: "M20 0H22L25 13H20Z", fill: "#e06a00" },
          { d: "M13 12H27V17H13Z", fill: "#ffb45e" },
          { d: BODY, fill: "#fdfdff" },
          { d: LABEL, fill: "#8a5cf0" },
          { d: "M20 32.500l2 4.2 4.6.6-3.4 3.2.9 4.600L20 42.900l-4.1 2.2.9-4.6-3.4-3.2 4.6-.6Z", fill: "#ffd84a" },
          ...GLOW,
        ],
      },
      {
        id: "water",
        name: "Su",
        shapes: [
          { d: "M16 0H24V6H16Z", fill: "#2f8fe8" },
          { d: "M14 5H26V10H14Z", fill: "#1c6fc4" },
          { d: "M15 10H25L31 21V52Q31 59 24 59H16Q9 59 9 52V21Z", fill: "#d8f3ff" },
          { d: "M9 28Q14.5 24 20 28T31 28V52Q31 59 24 59H16Q9 59 9 52Z", fill: "#4dbcff" },
          { d: "M15 38a2.5 2.5 0 1 0 .1 0ZM24 45a2 2 0 1 0 .1 0ZM19 50a1.5 1.5 0 1 0 .1 0Z", fill: "rgb(255 255 255 / 0.7)" },
          ...GLOW,
        ],
      },
      {
        id: "starch",
        name: "Nişasta",
        shapes: [
          { d: "M10 7Q10 2 15 2H25Q30 2 30 7V14H10Z", fill: "#e2543f" },
          { d: "M15 5a1.3 1.3 0 1 0 .1 0ZM20 4a1.3 1.3 0 1 0 .1 0ZM25 5a1.3 1.3 0 1 0 .1 0Z", fill: "#7c1d12" },
          { d: "M8 14H32V53Q32 59 26 59H14Q8 59 8 53Z", fill: "#ffe7b0" },
          { d: "M8 24H32V46H8Z", fill: "#fff8e6" },
          { d: "M20 26Q26 33 20 43Q14 33 20 26Z", fill: "#ffc53d" },
          { d: "M13 32Q19 35 19.5 44Q12 41 13 32ZM27 32Q21 35 20.5 44Q28 41 27 32Z", fill: "#58b368" },
          ...GLOW,
        ],
      },
      {
        id: "fluff",
        name: "Köpük",
        from: FLUFF_FROM,
        shapes: [
          { d: "M17 0H23V7H27V11H13V7H17Z", fill: "#ffffff" },
          { d: "M12 11H28Q31 11 31 17H9Q9 11 12 11Z", fill: "#c7d3ee" },
          { d: "M9 17H31V54Q31 59 26 59H14Q9 59 9 54Z", fill: "#5fd6c8" },
          { d: "M14 42a4.5 4.5 0 0 1 1.5-8.5 6 6 0 0 1 10.5 1 4 4 0 0 1 0 7.500Z", fill: "#ffffff" },
          { d: "M9 21H31V24H9ZM9 49H31V52H9Z", fill: "#2fa99b" },
          ...GLOW,
        ],
      },
      spoon,
    ],
  },
  { name: "Renk", tools: [...dyes.map(dyeTool), spoon] },
  { name: "Süs", tools: toppings.map(jarTool) },
];

const tools = new Map(steps.flatMap((step) => step.tools).map((tool) => [tool.id, tool]));
export const toolOf = (id: ToolId) => tools.get(id)!;
