import { Color, PlaneGeometry, type ShaderMaterial } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { Lake } from "./rules";
import { icePattern } from "./snow";

const [WIDE, LONG] = [84, 200];

/** Donmuş göl (planar reflection): sahne aynadaki gibi bir kez daha çizilir, buz onu biraz bulandırır. Yalnızca göl görünürken çalışır. */
export class Ice extends Reflector {
  readonly light = new Color("#ffffff");
  readonly mist = new Color("#ffffff");

  constructor() {
    const geometry = new PlaneGeometry(WIDE, LONG);
    super(geometry, {
      textureWidth: 512,
      textureHeight: 512,
      multisample: 0,
      shader: {
        name: "Ice",
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 seen; varying vec2 at; varying vec3 eye;
          void main() { seen = textureMatrix * vec4(position, 1.0); at = position.xy; vec4 place = modelViewMatrix * vec4(position, 1.0); eye = place.xyz; gl_Position = projectionMatrix * place; }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D pattern; uniform vec3 light; uniform vec3 mist; varying vec4 seen; varying vec2 at; varying vec3 eye;
          float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.0), f.x), f.y); }
          void main() {
            vec4 mark = texture2D(pattern, at / 26.0);
            vec2 wobble = vec2(soft(at * 1.7) - 0.5, soft(at * 1.7 + 40.0) - 0.5) * 0.012;
            vec2 mirror = seen.xy / seen.w + wobble;
            // Dört örnek yansımayı buz gibi yumuşatır.
            vec3 view = (texture2D(tDiffuse, mirror + vec2(0.0, 0.004)).rgb + texture2D(tDiffuse, mirror - vec2(0.0, 0.004)).rgb + texture2D(tDiffuse, mirror + vec2(0.003, 0.0)).rgb + texture2D(tDiffuse, mirror - vec2(0.003, 0.0)).rgb) * 0.25;
            float away = length(eye);
            float slant = 1.0 - abs(eye.y) / away;
            float shine = mix(0.34, 0.86, pow(slant, 3.0));
            vec3 deep = mix(vec3(0.03, 0.15, 0.25), vec3(0.09, 0.32, 0.44), soft(at * 0.13)) * light;
            vec3 color = mix(deep, view, shine);
            color = mix(color, light * vec3(0.8, 0.9, 1.0) * 0.85, mark.a * mix(0.75, 0.4, smoothstep(10.0, 60.0, away)));
            color = mix(color, mist, smoothstep(60.0, 190.0, away));
            gl_FragColor = vec4(color, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      },
    });
    const { uniforms } = this.material as ShaderMaterial;
    uniforms.pattern = { value: icePattern() };
    uniforms.light = { value: this.light };
    uniforms.mist = { value: this.mist };
    this.rotation.x = -Math.PI / 2;
    this.visible = false;
  }

  /** En yakın gölün yerine geçer; göl yoksa görünmez. */
  show(lake: Lake | undefined) {
    this.visible = lake !== undefined;
    if (lake) this.position.set(lake.x, lake.y - 0.03, -(lake.from + lake.to) / 2);
  }

  release() {
    (this.material as ShaderMaterial).uniforms.pattern.value.dispose();
    this.dispose();
  }
}
