import { box, circle, fade, oval, path, star, type Ctx } from "../draw";

/** Yolun geçtiği yerler. Birim ölçüsü: süs -0.6 ile 0.6 arasında çizilir. */
export type Place = { id: string; hello: string; ground: number; road: number; edge: number; decor: (ctx: Ctx, kind: number) => void };

/** Kaç doğruda bir yeni yere varılır. */
const RIGHTS_PER_PLACE = 8;

export const places: Place[] = [
  {
    id: "koy", hello: "Hadi yola!", ground: 0x7ccb5c, road: 0x596279, edge: 0xffffff,
    decor: (ctx, kind) => {
      circle(ctx, 0, 0.06, 0.5, "#3c8d3a");
      for (const [x, y, r] of [[-0.2, -0.05, 0.27], [0.2, -0.02, 0.27], [0, -0.2, 0.26]]) circle(ctx, x, y, r, "#58b54c");
      for (const [x, y] of [[-0.18, 0], [0.16, -0.16], [0.08, 0.2]]) circle(ctx, x, y, 0.07, kind ? "#ff86b8" : "#ffd33d");
    },
  },
  {
    id: "sahil", hello: "Sahildesin!", ground: 0xf6d98f, road: 0x6b7288, edge: 0xffffff,
    decor: (ctx, kind) => {
      if (kind) {
        circle(ctx, 0, 0, 0.44, "#ffffff");
        for (let i = 0; i < 6; i += 2) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 0.44, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
          ctx.fillStyle = ["#ff5a5f", "", "#2f9be6", "", "#ffc928"][i];
          ctx.fill();
        }
        circle(ctx, 0, 0, 0.09, "#ffffff");
        return;
      }
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 + 0.3;
        oval(ctx, Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, 0.3, 0.12, i % 2 ? "#2f9e4f" : "#48bd62", angle);
      }
      for (const [x, y] of [[-0.07, 0.02], [0.07, 0.03], [0, -0.08]]) circle(ctx, x, y, 0.08, "#8a5a2b");
    },
  },
  {
    id: "kar", hello: "Kar yağmış!", ground: 0xe3f0fb, road: 0x7484a6, edge: 0xffffff,
    decor: (ctx, kind) => {
      if (kind) {
        circle(ctx, 0, 0.22, 0.34, "#ffffff");
        circle(ctx, 0, -0.2, 0.24, "#ffffff");
        for (const x of [-0.08, 0.08]) circle(ctx, x, -0.24, 0.035, "#23285c");
        path(ctx, "M0 -.18L.2 -.13L0 -.1Z", "#ff8a1f");
        box(ctx, -0.22, -0.05, 0.44, 0.1, 0.05, "#e8433c");
        return;
      }
      box(ctx, -0.07, 0.3, 0.14, 0.24, 0.02, "#8a5a2b");
      path(ctx, "M0 -.55L.3 -.12H-.3ZM0 -.3L.4 .16H-.4ZM0 0L.48 .4H-.48Z", "#2f8a63");
      path(ctx, "M0 -.55L.14 -.34L0 -.4L-.14 -.34ZM-.4 .16L-.24 -.02L-.1 .08L0 -.04L.12 .08L.24 -.02L.4 .16Z", "#ffffff");
    },
  },
  {
    id: "gece", hello: "Şehirde gece!", ground: 0x27305f, road: 0x434c70, edge: 0xffd84a,
    decor: (ctx, kind) => {
      box(ctx, -0.38, -0.5, 0.76, 1, 0.08, kind ? "#7a4fc4" : "#2f7fc0");
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 3; x++) box(ctx, -0.27 + x * 0.2, -0.38 + y * 0.22, 0.14, 0.13, 0.02, (x + y * 2 + kind) % 3 ? "#ffe27a" : "#1c2350");
      }
    },
  },
  {
    id: "uzay", hello: "Uzaya çıktın!", ground: 0x1a1240, road: 0x5b3fa8, edge: 0x5ff0e0,
    decor: (ctx, kind) => {
      if (kind) return star(ctx, 0, 0, 0.42, "#ffe14d");
      ctx.beginPath();
      ctx.arc(0, 0, 0.34, 0, Math.PI * 2);
      ctx.fillStyle = fade(ctx, -0.34, 0.34, "#ffb35c", "#ff5f8a");
      ctx.fill();
      path(ctx, "M-.55 .16Q0 .34 .55 -.16", "#fff0b8", 0.08);
    },
  },
];

export const placeAt = (solved: number) => places[Math.floor(solved / RIGHTS_PER_PLACE) % places.length];
