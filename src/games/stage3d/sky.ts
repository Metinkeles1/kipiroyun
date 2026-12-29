import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three";

/** Ufukta açılan, tepede koyulaşan gökyüzü; güneşin çevresi parlar, gece yıldız çıkar. */
export class Sky extends Mesh<SphereGeometry, ShaderMaterial> {
  readonly top = new Color();
  readonly horizon = new Color();
  readonly glow = new Color();
  /** Güneşin yönü */
  readonly sun = new Vector3(0, 1, 0);

  constructor() {
    super(
      new SphereGeometry(100, 32, 16),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `
          uniform vec3 top; uniform vec3 horizon; uniform vec3 glow; uniform vec3 sun; uniform float stars;
          varying vec3 way;
          void main() {
            vec3 look = normalize(way);
            float near = max(0.0, dot(look, sun));
            vec3 color = mix(horizon, top, smoothstep(0.02, 0.42, look.y));
            color += glow * (pow(near, 7.0) * 0.4 + pow(near, 60.0) * 0.6 + smoothstep(0.9975, 0.9985, near) * 2.0);
            vec2 cell = vec2(atan(look.x, look.z), look.y) * 46.0;
            vec2 seat = fract(sin(vec2(dot(floor(cell), vec2(127.1, 311.7)), dot(floor(cell), vec2(269.5, 183.3)))) * 43758.5453);
            float dice = fract(seat.x * 91.7 + seat.y * 47.3);
            color += stars * step(0.93, dice) * smoothstep(0.16, 0.0, length(fract(cell) - 0.2 - seat * 0.6)) * smoothstep(0.1, 0.35, look.y);
            gl_FragColor = vec4(color, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.material.uniforms = { top: { value: this.top }, horizon: { value: this.horizon }, glow: { value: this.glow }, sun: { value: this.sun }, stars: { value: 0 } };
    this.renderOrder = -1;
    this.frustumCulled = false;
  }

  set stars(value: number) {
    this.material.uniforms.stars.value = value;
  }
}
