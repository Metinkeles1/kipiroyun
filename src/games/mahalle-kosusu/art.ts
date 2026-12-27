import { INK, box, circle, eye, oval, path, star, type Ctx } from "../draw";
import type { PowerKind } from "./rules";
import { runnerLayers, type Pose } from "./runners";

type Side = "houses" | "stalls" | "sea" | "trees";
export type Region = {
  name: string;
  sky: [string, string];
  haze: string;
  road: string;
  dash: string;
  walk: string;
  ground: string;
  left: Side;
  right: Side;
  walls: string[];
  roof: string;
  lit?: boolean;
  snow?: boolean;
};

export const regions: Region[] = [
  { name: "Bizim Mahalle", sky: ["#5cc4ff", "#d8f3ff"], haze: "#cdeeff", road: "#6d6a86", dash: "#ffffff", walk: "#e8d3b0", ground: "#8edb6d", left: "houses", right: "houses", walls: ["#ff9f6b", "#ffd166", "#7fd1c7", "#f58fa8", "#9db7ff"], roof: "#d9534a" },
  { name: "Pazar Yeri", sky: ["#ffb35c", "#ffeec9"], haze: "#ffe9c4", road: "#b98a68", dash: "#ffe9c4", walk: "#f3d9ac", ground: "#d9b27c", left: "stalls", right: "houses", walls: ["#ffe08a", "#ff9f7a", "#c6e08a", "#ffc4a3", "#f5a6c8"], roof: "#a8553a" },
  { name: "Sahil Yolu", sky: ["#38b6e8", "#e9fbff"], haze: "#d3f4fb", road: "#7f86a8", dash: "#ffffff", walk: "#ffe7b0", ground: "#ffe0a0", left: "houses", right: "sea", walls: ["#ffffff", "#bfe6ff", "#ffe9b8", "#ffc9d6", "#d9f2e2"], roof: "#2f8fd0" },
  { name: "Karlı Yokuş", sky: ["#8fb8e8", "#f4faff"], haze: "#eaf4ff", road: "#8b9ab8", dash: "#ffffff", walk: "#f4f9ff", ground: "#eef6ff", left: "trees", right: "houses", walls: ["#c98f8f", "#b5a0d8", "#e8b98a", "#8fb5c9", "#d8a0b5"], roof: "#ffffff", snow: true },
  { name: "Gece Çarşısı", sky: ["#1a1650", "#7a4fa8"], haze: "#5a3f90", road: "#3f3b66", dash: "#ffde6b", walk: "#6a5a94", ground: "#3b3570", left: "houses", right: "stalls", walls: ["#5a4a9c", "#7d4a94", "#3f5a9c", "#8a4f7a", "#4a6a94"], roof: "#2a2454", lit: true },
];

/** Koşan kahraman; 100x100 birimlik kareye çizilir. */
export function drawRunner(ctx: Ctx, runner: Parameters<typeof runnerLayers>[0], pose: Pose) {
  for (const { parts, ink } of runnerLayers(runner, pose)) {
    for (const { d, color, isRight } of parts) {
      ctx.save();
      if (isRight) {
        ctx.translate(100, 0);
        ctx.scale(-1, 1);
      }
      path(ctx, d, color);
      path(ctx, d, INK, 1.3);
      ctx.restore();
    }
    for (const { d, width, color = INK } of ink) path(ctx, d, color, width);
  }
}

const outlined = (ctx: Ctx, d: string, color: string, width = 2) => {
  path(ctx, d, color);
  path(ctx, d, INK, width);
};

/** Üstünden zıplanan engeller: karpuz kasası, çiçek saksıları, bariyer. Kare 100x50 birimdir, yer alttadır. */
export function drawLow(ctx: Ctx, look: number) {
  if (look === 0) {
    for (const x of [18, 39, 61, 82]) {
      circle(ctx, x, 18, 14, INK);
      circle(ctx, x, 18, 12.4, "#3f9e4d");
      path(ctx, `M${x - 6} 8Q${x - 10} 18 ${x - 6} 28M${x + 6} 8Q${x + 10} 18 ${x + 6} 28M${x} 6V30`, "#a6e077", 2.6);
    }
    outlined(ctx, "M3 20H97V49H3Z", "#d99a55");
    path(ctx, "M4 34H96", "#8a5429", 2);
    path(ctx, "M14 21V48M86 21V48", "#8a5429", 3);
  } else if (look === 1) {
    for (const [i, x] of [18, 50, 82].entries()) {
      path(ctx, `M${x} 30V14M${x} 26L${x - 9} 18M${x} 26L${x + 9} 18`, "#3f9e4d", 3.500);
      for (const [dx, y] of [[0, 11], [-10, 16], [10, 16]]) {
        circle(ctx, x + dx, y, 6.800, INK);
        circle(ctx, x + dx, y, 5.400, ["#ff5f9e", "#ffd33d", "#ff7a4d"][i]);
        circle(ctx, x + dx, y, 2, "#ffffff");
      }
      outlined(ctx, `M${x - 14} 27H${x + 14}L${x + 10} 49H${x - 10}Z`, "#e07a4a");
      path(ctx, `M${x - 13} 33H${x + 13}`, "#b9542c", 2.500);
    }
  } else {
    path(ctx, "M18 20V48M82 20V48M10 48H26M74 48H90", INK, 6);
    outlined(ctx, "M3 8H97V32H3Z", "#ffffff");
    for (const x of [8, 32, 56, 80]) path(ctx, `M${x} 31L${x + 9} 9H${Math.min(96, x + 20)}L${x + 11 > 96 ? 96 : x + 11} 31Z`, "#e8433c");
    path(ctx, "M3 8H97V32H3Z", INK, 2);
  }
}

/** Altından kayılan çamaşır ipi. Kare 100x150 birimdir, yer alttadır. */
export function drawHigh(ctx: Ctx, look: number) {
  path(ctx, "M6 149V20M94 149V20", INK, 8);
  path(ctx, "M6 149V20M94 149V20", "#a86b3c", 5);
  path(ctx, "M6 24Q50 32 94 24", INK, 2);
  const colors = [["#ff5f6d", "#ffd33d"], ["#2fb5c0", "#ff86b8"], ["#8a55d7", "#a6e077"]][look];
  outlined(ctx, "M14 26L30 28L46 26L52 42L45 45V88H17V45L9 42Z", colors[0]);
  path(ctx, "M24 28Q30 36 37 28", INK, 2);
  star(ctx, 31, 60, 9, "#ffffff");
  outlined(ctx, "M57 27H88V54L85 92H75L72 58L69 92H59L57 54Z", colors[1]);
  path(ctx, "M57 36H88M72 36V56", INK, 1.6);
  for (const x of [18, 42, 60, 85]) box(ctx, x - 1.500, 21, 3, 9, 1, "#ffffff");
}

/** Yandan geçilen engeller: simit arabası, çöp kutusu, büfe. Kare 100x140 birimdir, yer alttadır. */
export function drawWall(ctx: Ctx, look: number) {
  if (look === 0) {
    path(ctx, "M14 72V28M86 72V28", INK, 5);
    outlined(ctx, "M4 30Q8 8 50 8Q92 8 96 30Z", "#e8433c");
    path(ctx, "M27 29Q29 11 42 8.500H58Q71 11 73 29Z", "#ffffff");
    path(ctx, "M42 29L46 8.500H54L58 29Z", "#e8433c");
    path(ctx, "M4 30Q8 8 50 8Q92 8 96 30Z", INK, 2);
    outlined(ctx, "M10 40H90V74H10Z", "#d3f1fb");
    for (const y of [50, 65]) for (const x of [22, 41, 60, 79]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#d98a3a";
      ctx.lineWidth = 4.600;
      ctx.stroke();
    }
    outlined(ctx, "M6 74H94V116H6Z", "#ffc94d");
    path(ctx, "M7 84H93M7 106H93", "#e08a00", 2.500);
    for (const x of [24, 76]) {
      circle(ctx, x, 121, 18, INK);
      circle(ctx, x, 121, 13, "#cdd8e6");
      path(ctx, `M${x - 12} 121H${x + 12}M${x} 109V133`, INK, 2);
    }
  } else if (look === 1) {
    outlined(ctx, "M9 34H91L85 128H15Z", "#3fae6a");
    path(ctx, "M28 48L31 116M50 48V116M72 48L69 116", "#2b8350", 5);
    outlined(ctx, "M4 22Q50 6 96 22V36H4Z", "#4fc97e");
    path(ctx, "M38 16V9H62V16", INK, 4);
    for (const x of [24, 76]) circle(ctx, x, 131, 8, INK);
    eye(ctx, 36, 66, 11, 0.4);
    eye(ctx, 64, 66, 11, -0.4);
    path(ctx, "M36 90Q50 100 64 90", INK, 4);
  } else {
    outlined(ctx, "M10 30H90V138H10Z", "#4f8fe8");
    outlined(ctx, "M20 52H80V92H20Z", "#fff1c9");
    for (const [x, color] of [[29, "#ff5f6d"], [42, "#ffd33d"], [55, "#6fcf6a"], [68, "#b06be8"]] as const) outlined(ctx, `M${x} 66H${x + 9}V91H${x}Z`, color, 1.4);
    path(ctx, "M11 104H89M11 120H89", "#2f6bc0", 3);
    for (let i = 0; i < 5; i++) outlined(ctx, `M${3 + i * 19} 30H${22 + i * 19}L${22 + i * 19} 46Q${12.500 + i * 19} 56 ${3 + i * 19} 46Z`, i % 2 ? "#ffffff" : "#ff7a4d", 1.6);
    outlined(ctx, "M22 8H78V28H22Z", "#ffd33d");
    star(ctx, 50, 18, 8, "#e8433c");
  }
}

export const BUS_COLORS = [["#ffc928", "#d99400", "#ffe07a"], ["#4fb8f0", "#2a83bd", "#a3deff"], ["#ff7a8a", "#c94a5c", "#ffb8c1"]];
/** Dolmuşun arkası. Kare 100x135 birimdir, yer alttadır. */
export function drawBusBack(ctx: Ctx, look: number) {
  const [color, dark, light] = BUS_COLORS[look];
  box(ctx, 12, 116, 22, 18, 5, INK);
  box(ctx, 66, 116, 22, 18, 5, INK);
  outlined(ctx, "M4 122V20Q5 4 20 3H80Q95 4 96 20V122Z", color, 2.600);
  path(ctx, "M10 14Q14 8 24 8H76", light, 3);
  outlined(ctx, "M14 24Q14 18 20 18H80Q86 18 86 24V58H14Z", "#bfeaff", 2.200);
  path(ctx, "M22 50L38 24M34 52L48 28", "#ffffff", 3);
  path(ctx, "M5 70H95", dark, 5);
  outlined(ctx, "M30 78H70V94H30Z", "#ffffff", 2);
  path(ctx, "M36 86H64", INK, 4);
  for (const x of [8, 78]) outlined(ctx, `M${x} 78H${x + 14}V96H${x}Z`, "#ff4d4d", 2);
  outlined(ctx, "M2 106H98V118H2Z", "#dfe6f0", 2.200);
}

export function drawCoinFace(ctx: Ctx) {
  circle(ctx, 0, 0, 1, "#b87500");
  circle(ctx, 0, 0, 0.9, "#ffc21a");
  circle(ctx, 0, 0, 0.68, "#ffde6b");
  star(ctx, 0, 0.02, 0.5, "#d98f00");
}

export function drawPower(ctx: Ctx, kind: PowerKind) {
  circle(ctx, 0, 0, 1, "#ffffff");
  circle(ctx, 0, 0, 0.88, { magnet: "#ff6f91", shield: "#3aa9f0", kite: "#8a55d7" }[kind]);
  if (kind === "magnet") {
    path(ctx, "M-.42 -.45V.05A.42 .42 0 0 0 .42 .05V-.45", "#ffffff", 0.32);
    path(ctx, "M-.42 -.5V-.3M.42 -.5V-.3", INK, 0.32);
  } else if (kind === "shield") {
    path(ctx, "M0 -.6Q.3 -.4 .52 -.42Q.56 .3 0 .62Q-.56 .3 -.52 -.42Q-.3 -.4 0 -.6Z", "#ffffff");
    star(ctx, 0, -0.02, 0.3, "#ffc21a");
  } else drawKite(ctx, 0.6);
}

export function drawKite(ctx: Ctx, size: number) {
  ctx.save();
  ctx.scale(size, size);
  path(ctx, "M0 -1L.75 -.1H0Z", "#ff5f3d");
  path(ctx, "M0 -1L-.75 -.1H0Z", "#ffd33d");
  path(ctx, "M0 1L.75 -.1H0Z", "#2fb5c0");
  path(ctx, "M0 1L-.75 -.1H0Z", "#ff86b8");
  path(ctx, "M0 -1L.75 -.1L0 1L-.75 -.1ZM0 -1V1M-.75 -.1H.75", INK, 0.07);
  ctx.restore();
}

/** Kaldırım süsleri: ağaç, lamba, şemsiye. Kare 100x200 birimdir, yer alttadır. */
export function drawProp(ctx: Ctx, kind: "tree" | "pine" | "lamp" | "umbrella", lit: boolean) {
  if (kind === "tree") {
    path(ctx, "M50 198V110", "#8a5429", 11);
    for (const [x, y, size] of [[32, 92, 28], [68, 92, 28], [50, 62, 34]]) circle(ctx, x, y, size, "#3fa65a");
    for (const [x, y, size] of [[28, 84, 14], [44, 50, 18]]) circle(ctx, x, y, size, "#6bcb77");
  } else if (kind === "pine") {
    path(ctx, "M50 198V160", "#8a5429", 12);
    for (const [y, w] of [[168, 46], [128, 38], [88, 28]]) {
      path(ctx, `M${50 - w} ${y}L50 ${y - 66}L${50 + w} ${y}Z`, "#2f8a6e");
      path(ctx, `M${50 - w * 0.5} ${y - 33}L50 ${y - 66}L${50 + w * 0.5} ${y - 33}Q50 ${y - 22} ${50 - w * 0.5} ${y - 33}Z`, "#ffffff");
    }
  } else if (kind === "lamp") {
    path(ctx, "M50 198V34", "#3d4468", 6);
    path(ctx, "M36 198H64", "#3d4468", 8);
    if (lit) {
      ctx.globalAlpha = 0.3;
      circle(ctx, 50, 26, 26, "#ffe98a");
      ctx.globalAlpha = 1;
    }
    circle(ctx, 50, 26, 15, lit ? "#fff0a8" : "#ffffff");
    path(ctx, "M36 14Q50 2 64 14Z", "#3d4468");
  } else {
    path(ctx, "M50 198V90", "#ffffff", 5);
    path(ctx, "M4 108Q10 60 50 58Q90 60 96 108Q50 92 4 108Z", "#ff5f6d");
    path(ctx, "M32 98Q34 66 50 58Q66 66 68 98Q50 93 32 98Z", "#ffffff");
    oval(ctx, 50, 197, 20, 3, "#d9b56a");
  }
}
