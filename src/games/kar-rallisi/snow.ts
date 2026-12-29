import { Color, MeshStandardMaterial, RepeatWrapping, Vector3, type Texture } from "three";
import type { Ctx } from "../draw";
import { drawn, embossed } from "../stage3d/models";

const gray = (value: number, alpha = 1) => `rgb(${value} ${value} ${value} / ${alpha})`;
const rand = (from: number, to: number) => from + Math.random() * (to - from);
const repeated = <Map extends Texture>(map: Map) => Object.assign(map, { wrapS: RepeatWrapping, wrapT: RepeatWrapping });

/** Kenarından taşan leke karşı kenardan girer; doku dikişsiz yinelenir. */
function blots(ctx: Ctx, size: number, count: number, small: number, large: number, color: () => string) {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [rand(0, size), rand(0, size), rand(small, large)];
    const paint = color();
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        if (x + dx < -r || x + dx > size + r || y + dy < -r || y + dy > size + r) continue;
        const soft = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        soft.addColorStop(0, paint);
        soft.addColorStop(1, paint.replace(/\/ [\d.]+\)/, "/ 0)"));
        ctx.fillStyle = soft;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
}

/**
 * Kar: yüzeyi rastgele lekelerden (procedural noise), kabartısı normal map'ten gelir.
 * Işık karın içinde dağılır (subsurface scattering): güneşe dönük kenar parlar, gölge mavileşir, taneler ışıldar.
 */
export function snowPaint() {
  const map = repeated(drawn(512, 512, (ctx) => {
    ctx.fillStyle = "#f1f5fb";
    ctx.fillRect(0, 0, 512, 512);
    blots(ctx, 512, 90, 30, 110, () => (Math.random() < 0.5 ? "rgb(208 222 242 / 0.35)" : "rgb(255 255 255 / 0.5)"));
    blots(ctx, 512, 700, 2, 7, () => "rgb(196 212 236 / 0.3)");
  }));
  const normalMap = repeated(embossed(512, 2.6, (ctx) => {
    ctx.fillStyle = gray(128);
    ctx.fillRect(0, 0, 512, 512);
    blots(ctx, 512, 160, 20, 70, () => gray(Math.random() < 0.5 ? 40 : 220, 0.3));
    blots(ctx, 512, 1600, 2, 8, () => gray(Math.random() < 0.5 ? 60 : 210, 0.3));
  }));
  const material = new MeshStandardMaterial({ map, normalMap, roughness: 0.82, envMapIntensity: 0.35, vertexColors: true });
  material.normalScale.setScalar(0.8);
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `vec3 sunWay = directionalLights[0].direction;
      vec3 look = normalize(vViewPosition);
      float face = dot(normal, sunWay);
      // Işık gölgeye geçerken karın içinden biraz sızar.
      float seep = smoothstep(-0.55, 0.1, face) * (1.0 - smoothstep(0.05, 0.5, face));
      float through = pow(max(0.0, -dot(look, sunWay)), 5.0);
      outgoingLight += diffuseColor.rgb * (vec3(0.1, 0.2, 0.42) * seep * 0.5 + directionalLights[0].color * vec3(1.0, 0.72, 0.6) * through * 0.05);
      vec2 grain = floor(vMapUv * 330.0);
      float dice = fract(sin(dot(grain, vec2(12.9898, 78.233))) * 43758.5453);
      float glint = step(0.986, dice) * pow(abs(sin(dice * 900.0 + dot(look, vec3(37.0, 61.0, 29.0)))), 24.0);
      outgoingLight += directionalLights[0].color * glint * 0.5 * smoothstep(26.0, 5.0, length(vViewPosition)) * smoothstep(0.0, 0.3, face);
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => "snow";
  return material;
}

const ROAD = 512;
const RUTS = [0.31, 0.69];

/** Yol: sıkışmış kar, iki tekerlek izi. Pürüz haritasında (roughness map) buz tutan yerler parlar. */
export function roadPaint() {
  const rows = (ctx: Ctx, draw: (y: number) => void) => {
    for (let y = 0; y < ROAD; y += 8) draw(y);
    return ctx;
  };
  const patches = Array.from({ length: 7 }, () => ({ x: rand(110, 400), y: rand(70, 440), w: rand(18, 55), h: rand(35, 65) }));
  const ice = (ctx: Ctx, color: string) => {
    for (const { x, y, w, h } of patches) {
      const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      soft.addColorStop(0, color);
      soft.addColorStop(0.65, color);
      soft.addColorStop(1, color.replace(/\/ [\d.]+\)/, "/ 0)"));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w, h);
      ctx.fillStyle = soft;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  };
  const rut = (ctx: Ctx, color: string, width: number) => {
    for (const at of RUTS) {
      const soft = ctx.createLinearGradient(at * ROAD - width, 0, at * ROAD + width, 0);
      soft.addColorStop(0, color.replace(/\/ [\d.]+\)/, "/ 0)"));
      soft.addColorStop(0.35, color);
      soft.addColorStop(0.65, color);
      soft.addColorStop(1, color.replace(/\/ [\d.]+\)/, "/ 0)"));
      ctx.fillStyle = soft;
      ctx.fillRect(at * ROAD - width, 0, width * 2, ROAD);
    }
  };
  const map = repeated(drawn(ROAD, ROAD, (ctx) => {
    ctx.fillStyle = "#cddbec";
    ctx.fillRect(0, 0, ROAD, ROAD);
    blots(ctx, ROAD, 120, 14, 60, () => (Math.random() < 0.5 ? "rgb(170 192 220 / 0.35)" : "rgb(240 246 255 / 0.45)"));
    rut(ctx, "rgb(128 156 192 / 0.6)", 62);
    ice(ctx, "rgb(108 152 196 / 0.55)");
    blots(ctx, ROAD, 500, 1.5, 5, () => "rgb(245 250 255 / 0.6)");
    // Kenarda yol kara karışır.
    ctx.globalCompositeOperation = "destination-out";
    for (let y = 0; y < ROAD; y += 4) {
      const wave = Math.sin((y / ROAD) * Math.PI * 6) * 9 + Math.sin((y / ROAD) * Math.PI * 14) * 5;
      for (const side of [0, 1]) {
        const edge = ctx.createLinearGradient(side ? ROAD : 0, 0, side ? ROAD - 62 - wave : 62 + wave, 0);
        edge.addColorStop(0, "rgb(0 0 0 / 1)");
        edge.addColorStop(0.35, "rgb(0 0 0 / 1)");
        edge.addColorStop(1, "rgb(0 0 0 / 0)");
        ctx.fillStyle = edge;
        ctx.fillRect(side ? ROAD - 90 : 0, y, 90, 4);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }));
  const normalMap = repeated(embossed(ROAD, 2.4, (ctx) => {
    ctx.fillStyle = gray(150);
    ctx.fillRect(0, 0, ROAD, ROAD);
    blots(ctx, ROAD, 900, 3, 14, () => gray(Math.random() < 0.5 ? 70 : 220, 0.3));
    rut(ctx, "rgb(60 60 60 / 0.75)", 60);
    // Lastiğin diş izleri
    rows(ctx, (y) => {
      for (const at of RUTS) for (const lane of [-26, -9, 9, 26]) {
        ctx.fillStyle = gray(150, 0.55);
        ctx.fillRect(at * ROAD + lane - 6, y + (Math.abs(lane) > 20 ? 4 : 0), 12, 4);
      }
    });
    ice(ctx, "rgb(110 110 110 / 0.95)");
  }));
  const roughnessMap = repeated(drawn(ROAD, ROAD, (ctx) => {
    ctx.fillStyle = gray(215);
    ctx.fillRect(0, 0, ROAD, ROAD);
    rut(ctx, "rgb(120 120 120 / 0.8)", 58);
    ice(ctx, "rgb(28 28 28 / 0.95)");
  }));
  roughnessMap.colorSpace = "";
  const material = new MeshStandardMaterial({ map, normalMap, roughnessMap, envMapIntensity: 0.75, transparent: true, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  material.normalScale.setScalar(0.9);
  return material;
}

/** Arabanın kendi açtığı izin dokusu: iki yanı kabarık, içi dişli */
export function trackPaint() {
  const normalMap = repeated(embossed(128, 3, (ctx) => {
    ctx.fillStyle = gray(130);
    ctx.fillRect(0, 0, 128, 128);
    const wall = ctx.createLinearGradient(0, 0, 128, 0);
    for (const [at, tone] of [[0, 130], [0.12, 240], [0.24, 60], [0.76, 60], [0.88, 240], [1, 130]]) wall.addColorStop(at, gray(tone));
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = gray(135);
    for (let y = 0; y < 128; y += 32) for (const [x, shift] of [[36, 0], [56, 16], [76, 0]]) ctx.fillRect(x, y + shift, 16, 14);
  }));
  return new MeshStandardMaterial({ color: "#a9bfdc", normalMap, roughness: 0.7, envMapIntensity: 0.4, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}

/** Buzun beyaz çatlakları ve üstüne savrulmuş kar */
export function icePattern() {
  return repeated(drawn(1024, 1024, (ctx) => {
    ctx.clearRect(0, 0, 1024, 1024);
    blots(ctx, 1024, 26, 40, 150, () => "rgb(255 255 255 / 0.4)");
    ctx.lineCap = "round";
    const crack = (x: number, y: number, angle: number, length: number, width: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i < length; i++) {
        angle += rand(-0.35, 0.35);
        x += Math.cos(angle) * 16;
        y += Math.sin(angle) * 16;
        ctx.lineTo(x, y);
        if (width > 1 && Math.random() < 0.14) {
          ctx.stroke();
          crack(x, y, angle + rand(0.5, 1.2) * (Math.random() < 0.5 ? -1 : 1), length * 0.5, width * 0.55);
          ctx.beginPath();
          ctx.moveTo(x, y);
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = `rgb(238 249 255 / ${0.35 + width * 0.12})`;
      }
      ctx.stroke();
    };
    for (let i = 0; i < 16; i++) crack(rand(80, 944), rand(80, 944), rand(0, 6.28), 22, rand(1.4, 3.6));
  }));
}

export const SNOW_SHADE = new Color("#8fa9d6");
export const UP = new Vector3(0, 1, 0);
