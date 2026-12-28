import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { drawn } from "./models";

/** Projektör: ampuller, çevresindeki parıltı ve havada görünen ışık hüzmesi. Gerçek ışık değildir, ucuzdur. */
export class Floodlight extends Group {
  private readonly cone: Mesh;
  private readonly beam: ShaderMaterial;
  private readonly halo: MeshBasicMaterial;
  private readonly bulb = new MeshBasicMaterial({ color: "#ffffff" });

  constructor(from: Vector3, to: Vector3, wide = 3.4) {
    super();
    const way = from.clone().sub(to);
    this.beam = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: "varying vec3 out_; varying vec3 eye; varying float along; void main() { vec4 place = modelViewMatrix * vec4(position, 1.0); out_ = normalMatrix * normal; eye = -place.xyz; along = uv.y; gl_Position = projectionMatrix * place; }",
      fragmentShader: "uniform float power; varying vec3 out_; varying vec3 eye; varying float along; void main() { float soft = pow(abs(dot(normalize(out_), normalize(eye))), 2.2); gl_FragColor = vec4(vec3(0.86, 0.92, 1.0), soft * pow(along, 1.6) * power * 0.95); }",
    });
    this.cone = new Mesh(new ConeGeometry(wide, way.length(), 28, 1, true), this.beam);
    this.cone.position.copy(from).add(to).multiplyScalar(0.5);
    this.cone.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
    const map = drawn(128, 128, (ctx) => {
      const shine = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      shine.addColorStop(0, "rgb(255 255 255 / 1)");
      shine.addColorStop(0.18, "rgb(230 240 255 / 0.55)");
      shine.addColorStop(1, "rgb(190 215 255 / 0)");
      ctx.fillStyle = shine;
      ctx.fillRect(0, 0, 128, 128);
    });
    this.halo = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
    const halo = new Mesh(new PlaneGeometry(8.5, 8.5), this.halo);
    halo.position.copy(from).z += 0.6;
    this.add(this.cone, halo);
    const ball = new SphereGeometry(0.26, 10, 8);
    for (let i = 0; i < 6; i++) {
      const bulb = new Mesh(ball, this.bulb);
      bulb.position.set(from.x + ((i % 3) - 1) * 0.66, from.y + (i < 3 ? 0.33 : -0.33), from.z + 0.3);
      this.add(bulb);
    }
  }

  /** Yavaş telefonda hüzme çizilmez, ampul ve parıltı kalır. */
  hideBeam() {
    this.cone.visible = false;
  }

  /** 0 kapalı, 1 gece yarısı */
  set power(value: number) {
    this.beam.uniforms.power.value = value;
    this.halo.opacity = value;
    this.bulb.color.set("#b9c4d8").lerp(this.halo.color, value);
  }
}
