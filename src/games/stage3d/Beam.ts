import { AdditiveBlending, ConeGeometry, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { drawn } from "./models";

/** Havada görünen ışık hüzmesi (volumetric light): kenarı yumuşak, ucuna doğru sönen koni. Gerçek ışık değildir, ucuzdur. */
export class Beam extends Mesh<ConeGeometry, ShaderMaterial> {
  constructor(from: Vector3, to: Vector3, wide: number, strength = 0.95, softness = 2.2) {
    const way = from.clone().sub(to);
    super(
      new ConeGeometry(wide, way.length(), 28, 1, true),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { power: { value: 0 } },
        vertexShader: "varying vec3 out_; varying vec3 eye; varying float along; void main() { vec4 place = modelViewMatrix * vec4(position, 1.0); out_ = normalMatrix * normal; eye = -place.xyz; along = uv.y; gl_Position = projectionMatrix * place; }",
        fragmentShader: `uniform float power; varying vec3 out_; varying vec3 eye; varying float along; void main() { float soft = pow(abs(dot(normalize(out_), normalize(eye))), ${softness.toFixed(1)}); gl_FragColor = vec4(vec3(0.86, 0.92, 1.0), soft * pow(along, 1.6) * power * ${strength.toFixed(3)}); }`,
      }),
    );
    this.position.copy(from).add(to).multiplyScalar(0.5);
    this.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
  }

  set power(value: number) {
    this.material.uniforms.power.value = value;
  }
}

/** Ampulün çevresindeki yumuşak parıltı */
export function createHalo(size: number, color = "#ffffff") {
  const map = drawn(128, 128, (ctx) => {
    const shine = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    shine.addColorStop(0, "rgb(255 255 255 / 1)");
    shine.addColorStop(0.18, "rgb(230 240 255 / 0.55)");
    shine.addColorStop(1, "rgb(190 215 255 / 0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 128, 128);
  });
  return new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color, map, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
}
