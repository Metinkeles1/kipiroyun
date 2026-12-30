import { BoxGeometry, BufferAttribute, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { block, solid } from "../stage3d/models";
import { ink, toon } from "../stage3d/toon";
import type { Crane } from "./looks";
import { TALL, WIDE } from "./rules";

/** Kancanın odanın tavanından yüksekliği */
const ABOVE = 1.15;
/** Eğilen kulede odanın konacağı yanı gösteren ok; ucu 0 yüksekliğindedir. */
export function createArrow() {
  const paint = new MeshBasicMaterial({ color: "#2fd45a" });
  const edge = new MeshBasicMaterial({ color: "#ffffff" });
  const arrow = new Group();
  for (const [grow, z, material] of [[0.12, 0, edge], [0, 0.35, paint]] as const) {
    const tip = new Mesh(new ConeGeometry(0.62 + grow * 1.7, 0.85 + grow * 2.4, 4).rotateY(Math.PI / 4).rotateX(Math.PI).translate(0, 0.42, z), material);
    const stem = new Mesh(new BoxGeometry(0.4 + grow * 2, 0.8 + grow * 2, 0.3).translate(0, 1.15, z), material);
    arrow.add(tip, stem);
  }
  return arrow;
}

const UP = new Vector3(0, 1, 0);

/** Vincin kancası: odayı dört halatla taşır, kendi halatı ekranın dışına çıkar. */
export class Hook extends Group {
  private readonly body = toon();
  private readonly stripe = toon();
  private readonly slings = new Group();
  /** Düşeceği yeri gösteren ışıklı şerit */
  readonly guide = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true }));

  constructor() {
    super();
    // Şerit aşağıda belirgindir, yukarı doğru kaybolur.
    this.guide.geometry.setAttribute("color", new BufferAttribute(new Float32Array([1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1]), 4));
    const rope = toon({ color: "#3a3f5c" });
    const head = block(this.body, 1, 0.5, 0.6);
    const line = new Mesh(new BoxGeometry(1, 0.5, 0.6), ink(0.045));
    const wire = solid(new CylinderGeometry(0.05, 0.05, 30, 6), rope, 0, 15, 0);
    this.add(head, line, block(this.stripe, 0.24, 0.52, 0.62), wire);
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const end = new Vector3(x * WIDE * 0.44, -ABOVE, z);
        const start = new Vector3(x * 0.3, -0.2, z * 0.15);
        const sling = solid(new CylinderGeometry(0.03, 0.03, end.distanceTo(start), 5), rope);
        sling.position.copy(start).add(end).multiplyScalar(0.5);
        sling.quaternion.setFromUnitVectors(UP, end.clone().sub(start).normalize());
        this.slings.add(sling);
      }
    }
    this.add(this.slings);
  }

  dress({ body, stripe }: Crane) {
    this.body.color.set(body);
    this.stripe.color.set(stripe);
  }

  /** Odanın üstünde durur; oda bırakılınca halatlar toplanır, kanca yükselir. */
  carry(x: number, y: number, tilt: number, holding: boolean, away: number) {
    this.position.set(x - Math.sin(tilt) * (TALL + ABOVE), y + Math.cos(tilt) * (TALL + ABOVE) + away * away * 26, 0);
    this.rotation.z = tilt;
    this.slings.visible = holding;
  }
}
