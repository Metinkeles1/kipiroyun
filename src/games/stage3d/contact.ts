import { Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { drawn } from "./models";

/** Yere basan şeyin altındaki yumuşak koyuluk; güneş gölgesi kapansa da şey havada durmuyormuş gibi görünür. */
export class Contact extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  private readonly radius: number;

  constructor(radius: number) {
    const map = drawn(64, 64, (ctx) => {
      const shade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
      shade.addColorStop(0, "rgb(16 40 40 / 0.6)");
      shade.addColorStop(1, "rgb(16 40 40 / 0)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 64, 64);
    });
    super(new PlaneGeometry(2, 2), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    this.radius = radius;
    this.rotation.x = -Math.PI / 2;
  }

  /** `height` şeyin yerden yüksekliğidir; yükseldikçe koyuluk yayılıp silinir. */
  under(x: number, z: number, height = 0) {
    this.position.set(x, 0.02, z);
    this.scale.setScalar(this.radius * (1 + height * 0.4));
    this.material.opacity = Math.max(0, 1 - height / 1.6);
  }
}
