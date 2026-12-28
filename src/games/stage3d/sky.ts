import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from "three";

/** Ufukta açılan, tepede koyulaşan gökyüzü */
export class Sky extends Mesh<SphereGeometry, ShaderMaterial> {
  readonly top = new Color();
  readonly horizon = new Color();

  constructor() {
    super(
      new SphereGeometry(100, 24, 12),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        vertexShader: "varying float high; void main() { high = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform vec3 top; uniform vec3 horizon; varying float high; void main() { gl_FragColor = vec4(mix(horizon, top, smoothstep(0.02, 0.42, high)), 1.0);\n#include <colorspace_fragment>\n}",
      }),
    );
    this.material.uniforms = { top: { value: this.top }, horizon: { value: this.horizon } };
    this.renderOrder = -1;
    this.frustumCulled = false;
  }
}
