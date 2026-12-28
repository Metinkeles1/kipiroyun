import { BackSide, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat, type MeshToonMaterialParameters } from "three";

/** Işık üç basamakta düşer: gölge, orta, aydınlık. */
const steps = new DataTexture(new Uint8Array([150, 212, 255]), 3, 1, RedFormat);
steps.minFilter = steps.magFilter = NearestFilter;
steps.needsUpdate = true;

/** Çizgi film boyası: ön plandaki kişiler ve top için. Kenarlarına gökten ince bir ışık vurur. */
export function toon(options: MeshToonMaterialParameters = {}) {
  const material = new MeshToonMaterial({ gradientMap: steps, ...options });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float edge = 1.0 - max(0.0, dot(normal, normalize(vViewPosition)));
      outgoingLight += vec3(1.0, 0.95, 0.8) * smoothstep(0.5, 0.62, edge) * smoothstep(0.1, 0.5, normal.y) * 0.32;
      #include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => "toon-edge";
  return material;
}

/** Dış çizgi: aynı şeklin biraz şişirilmiş arka yüzü. `thickness` şeklin kendi ölçüsündedir. */
export function ink(thickness: number) {
  const material = new MeshBasicMaterial({ color: "#1d2350", side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normalize(normal) * ${thickness.toFixed(4)};`);
  };
  material.customProgramCacheKey = () => `ink-${thickness.toFixed(4)}`;
  return material;
}
