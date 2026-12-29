import { Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { Beam, createHalo } from "./Beam";

/** Projektör: ampuller, çevresindeki parıltı ve havada görünen ışık hüzmesi. */
export class Floodlight extends Group {
  private readonly beam: Beam;
  private readonly halo = createHalo(8.5);
  private readonly bulb = new MeshBasicMaterial({ color: "#ffffff" });

  constructor(from: Vector3, to: Vector3, wide = 3.4) {
    super();
    this.beam = new Beam(from, to, wide);
    this.halo.position.copy(from).z += 0.6;
    this.add(this.beam, this.halo);
    const ball = new SphereGeometry(0.26, 10, 8);
    for (let i = 0; i < 6; i++) {
      const bulb = new Mesh(ball, this.bulb);
      bulb.position.set(from.x + ((i % 3) - 1) * 0.66, from.y + (i < 3 ? 0.33 : -0.33), from.z + 0.3);
      this.add(bulb);
    }
  }

  /** Yavaş telefonda hüzme çizilmez, ampul ve parıltı kalır. */
  hideBeam() {
    this.beam.visible = false;
  }

  /** 0 kapalı, 1 gece yarısı */
  set power(value: number) {
    this.beam.power = value;
    this.halo.material.opacity = value;
    this.bulb.color.set("#b9c4d8").lerp(this.halo.material.color, value);
  }
}
