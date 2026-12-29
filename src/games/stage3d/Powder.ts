import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type Vector3 } from "three";

type Puff = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; grow: number; life: number; span: number; alpha: number };

/** Yumuşak toz bulutu: savrulan kar, duman, toz. Hepsi tek çizim komutudur. */
export class Powder extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly tint = new Color("#ffffff");
  private readonly puffs: Puff[];
  private readonly places: InstancedBufferAttribute;
  private readonly looks: InstancedBufferAttribute;
  private next = 0;

  constructor(count: number) {
    const geometry = new InstancedBufferGeometry();
    const plane = new PlaneGeometry(1, 1);
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.attributes.position);
    const places = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    const looks = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    geometry.setAttribute("place", places);
    geometry.setAttribute("look", looks);
    super(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute vec3 place; attribute vec3 look; varying vec2 at; varying vec2 kind;
          void main() { at = position.xy * 2.0; kind = look.yz; vec4 eye = viewMatrix * vec4(place, 1.0); eye.xy += position.xy * look.x; gl_Position = projectionMatrix * eye; }`,
        fragmentShader: `uniform vec3 tint; varying vec2 at; varying vec2 kind;
          float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.0), f.x), f.y); }
          void main() {
            float cloud = soft(at * 2.2 + kind.y * 37.0) * 0.6 + soft(at * 5.0 + kind.y * 71.0) * 0.4;
            float shape = smoothstep(0.95, 0.0, length(at) + (cloud - 0.5) * 0.7);
            // Üstü aydınlık, altı gölgelidir.
            gl_FragColor = vec4(tint * (0.8 + 0.26 * at.y + 0.16 * cloud), shape * kind.x);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.material.uniforms = { tint: { value: this.tint } };
    this.places = places;
    this.looks = looks;
    this.puffs = Array.from({ length: count }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, size: 0, grow: 0, life: 0, span: 1, alpha: 0 }));
    for (let i = 0; i < count; i++) looks.setZ(i, Math.random());
    this.frustumCulled = false;
    this.renderOrder = 3;
  }

  /** Bir noktadan verilen hızla toz çıkarır. */
  puff(at: { x: number; y: number; z: number }, speed: { x: number; y: number; z: number } | Vector3, size: number, seconds = 0.8, alpha = 0.6) {
    const loose = () => (Math.random() - 0.5) * size * 1.6;
    const life = seconds * (0.7 + Math.random() * 0.6);
    this.puffs[this.next++ % this.puffs.length] = {
      x: at.x + loose() * 0.4, y: at.y, z: at.z + loose() * 0.4,
      vx: speed.x + loose(), vy: speed.y * (0.6 + Math.random() * 0.8), vz: speed.z + loose(),
      size: size * (0.5 + Math.random() * 0.5), grow: size * 2.2, life, span: life, alpha,
    };
  }

  update(seconds: number) {
    this.puffs.forEach((puff, i) => {
      if (puff.life <= 0) return this.looks.setX(i, 0);
      puff.life -= seconds;
      const slow = Math.exp(-seconds * 1.8);
      puff.vx *= slow;
      puff.vz *= slow;
      puff.vy = puff.vy * slow - 2.6 * seconds;
      puff.x += puff.vx * seconds;
      puff.y += puff.vy * seconds;
      puff.z += puff.vz * seconds;
      puff.size += puff.grow * seconds;
      const left = Math.max(0, puff.life / puff.span);
      this.places.setXYZ(i, puff.x, puff.y, puff.z);
      this.looks.setX(i, left > 0 ? puff.size : 0);
      this.looks.setY(i, puff.alpha * Math.min(1, left * 1.6) * Math.min(1, (1 - left) * 9 + 0.25));
    });
    this.places.needsUpdate = this.looks.needsUpdate = true;
  }
}
