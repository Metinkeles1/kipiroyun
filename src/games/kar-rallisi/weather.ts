import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";

const BOX = new Vector3(26, 15, 34);

/** Yağan kar. Taneler ekran kartında uçar; araba hızlandıkça uzayıp çizgi olur (motion blur). */
export class Snowfall extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly tint = new Color("#ffffff");
  private readonly shift = new Vector3();
  private readonly streak = new Vector3();

  constructor(count: number) {
    const geometry = new InstancedBufferGeometry();
    const plane = new PlaneGeometry(1, 1);
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.attributes.position);
    geometry.setAttribute("seat", new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => Math.random()), 4));
    super(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute vec4 seat; uniform vec3 shift; uniform vec3 streak; uniform vec3 box; varying vec2 at; varying float seen;
          void main() {
            vec3 place = (fract(seat.xyz - shift / box) - vec3(0.5, 0.35, 0.92)) * box;
            vec4 head = viewMatrix * vec4(cameraPosition + place, 1.0);
            vec4 tail = viewMatrix * vec4(cameraPosition + place + streak, 1.0);
            vec2 way = tail.xy / max(0.3, -tail.z) - head.xy / max(0.3, -head.z);
            vec2 along = length(way) > 0.0005 ? normalize(way) : vec2(0.0, 1.0);
            float size = 0.03 + seat.w * 0.045;
            vec4 eye = mix(head, tail, position.y + 0.5);
            eye.xy += (vec2(-along.y, along.x) * position.x + along * position.y) * size;
            at = position.xy * 2.0;
            seen = smoothstep(0.8, 3.0, -eye.z) * smoothstep(30.0, 12.0, -eye.z) / (1.0 + length(streak) * 1.1);
            gl_Position = projectionMatrix * eye;
          }`,
        fragmentShader: `uniform vec3 tint; varying vec2 at; varying float seen;
          void main() { gl_FragColor = vec4(tint, smoothstep(1.0, 0.25, length(at)) * seen * 0.95);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.material.uniforms = { tint: { value: this.tint }, shift: { value: this.shift }, streak: { value: this.streak }, box: { value: BOX } };
    this.frustumCulled = false;
    this.renderOrder = 4;
  }

  /** camera: kameranın yeri, speed: kameranın hızı */
  update(clock: number, camera: Vector3, speed: Vector3) {
    // Taneler dünyada durur, rüzgârla yavaşça iner.
    this.shift.set(camera.x + Math.sin(clock * 0.4) * 1.5, camera.y + clock * 1.7, camera.z);
    this.streak.copy(speed).multiplyScalar(0.028);
  }
}
