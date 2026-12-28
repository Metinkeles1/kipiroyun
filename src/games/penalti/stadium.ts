import { BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, Vector2, Vector3 } from "three";
import { Floodlight } from "../stage3d/Floodlight";
import { block, drawn, embossed, orb, solid } from "../stage3d/models";
import { Crowd, type Seat } from "../stage3d/people/crowd";
import { dressed } from "../stage3d/people/looks";
import { GOAL, SPOT } from "./rules";

export const NET_DEEP = 1.5;
const LINE = 0.12;

export function createPitch() {
  const pitch = new Group();
  const grass = drawn(512, 512, (ctx) => {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i ? "#4d9a3c" : "#62b14a";
      ctx.fillRect(0, i * 256, 512, 256);
      // Biçilmiş çimin kısa çizgileri
      for (let k = 0; k < 420; k++) {
        ctx.fillStyle = k % 3 ? "rgb(30 90 35 / 0.24)" : "rgb(205 230 130 / 0.26)";
        ctx.fillRect(Math.random() * 508, i * 256 + Math.random() * 246, 3, 5 + Math.random() * 7);
      }
    }
  });
  const bumps = embossed(256, 2.2, (ctx) => {
    ctx.fillStyle = "#777777";
    ctx.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 2600; k++) {
      ctx.fillStyle = `rgb(${Array(3).fill(Math.floor(Math.random() * 255)).join(" ")} / 0.5)`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4 + Math.random() * 6);
    }
  });
  for (const map of [grass, bumps]) map.wrapS = map.wrapT = RepeatWrapping;
  grass.repeat.set(22, 14);
  bumps.repeat.set(44, 28);
  const lawn = new PlaneGeometry(90, 56, 90, 56);
  const places = lawn.attributes.position;
  const [tint, worn, tints] = [new Color(), new Color(3.4, 0.85, 1.9), []] as [Color, Color, number[]];
  for (let i = 0; i < places.count; i++) {
    const [x, z] = [places.getX(i), -places.getY(i)];
    // Açıklı koyulu öbekler, kale ağzında ve vuruş yerinde aşınma, panoların dibinde koyuluk
    const patch = Math.sin(x * 0.9 + z * 0.35) * Math.sin(z * 0.7 - x * 0.2) * 0.12 + (Math.random() - 0.5) * 0.05;
    const wear = Math.exp(-((x / 1.9) ** 2) - ((z - 0.3) / 0.9) ** 2) * 0.75 + Math.exp(-((x / 1.1) ** 2) - ((z - SPOT - 0.3) / 0.8) ** 2) * 0.3;
    tint.setScalar((0.98 + patch) * (z < -2.6 ? 0.62 : 1)).lerp(worn, wear);
    tints.push(tint.r, tint.g, tint.b);
  }
  lawn.setAttribute("color", new Float32BufferAttribute(tints, 3));
  const ground = new Mesh(lawn, new MeshLambertMaterial({ map: grass, normalMap: bumps, vertexColors: true }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const white = new MeshBasicMaterial({ color: "#f6fff2" });
  const line = (w: number, d: number, x: number, z: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, d), white);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.012, z);
    pitch.add(mesh);
  };
  line(40, LINE, 0, 0);
  for (const side of [-1, 1]) {
    line(LINE, 3.6, side * 5, 1.8);
    line(LINE, 12.6, side * 9, 6.3);
  }
  line(10 + LINE, LINE, 0, 3.6);
  line(18 + LINE, LINE, 0, 12.6);
  const mark = new Mesh(new CircleGeometry(0.2, 24), white);
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(0, 0.012, SPOT);
  mark.receiveShadow = true;
  const blades = createBlades(9000);
  pitch.add(ground, mark, blades);
  return { group: pitch, /** Topun altındaki beyaz nokta */ mark, blades };
}

/** Ön plandaki çim telleri; uzaktaki çim dokudan ibarettir. */
function createBlades(count: number) {
  const blade = new BufferGeometry();
  blade.setAttribute("position", new Float32BufferAttribute([-0.011, 0, 0, 0.011, 0, 0, 0.014, 0.1, 0.025], 3));
  blade.setAttribute("normal", new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  blade.setAttribute("color", new Float32BufferAttribute([0.8, 0.85, 0.8, 0.8, 0.85, 0.8, 1.35, 1.25, 1.1], 3));
  // İki yüzü de örülür; tek yüzlü boya ışığı hep yukarıdan alır.
  blade.setIndex([0, 1, 2, 0, 2, 1]);
  const blades = new InstancedMesh(blade, new MeshLambertMaterial({ vertexColors: true }), count);
  const [one, color] = [new Object3D(), new Color()];
  for (let i = 0; i < count; i++) {
    // Bize yaklaştıkça sıklaşır.
    const z = 12.6 - 7.5 * Math.random() ** 1.5;
    one.position.set((Math.random() - 0.5) * 9, 0, z);
    one.rotation.set((Math.random() - 0.5) * 0.7, Math.random() * 6.3, (Math.random() - 0.5) * 0.7);
    one.scale.set(1, 0.5 + Math.random() * 0.7, 1);
    one.updateMatrix();
    blades.setMatrixAt(i, one.matrix);
    const light = (((28 - z) / 4) % 1) > 0.5;
    blades.setColorAt(i, color.set(light ? "#62b14a" : "#4d9a3c").multiplyScalar(0.9 + Math.random() * 0.2));
  }
  blades.receiveShadow = true;
  blades.frustumCulled = false;
  return blades;
}

/** Kale ve top çarpınca esneyen file */
export function createGoal() {
  const goal = new Group();
  const { wide, tall, post } = GOAL;
  const metal = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.28, metalness: 0.15 });
  const pole = (length: number) => new CylinderGeometry(post, post, length, 14);
  for (const side of [-1, 1]) goal.add(solid(pole(tall + post), metal, side * (wide / 2 + post), (tall + post) / 2, 0));
  const bar = solid(pole(wide + post * 4), metal, 0, tall + post, 0);
  bar.rotation.z = Math.PI / 2;
  goal.add(bar);

  /** Örgüsü her yüzde aynı büyüklükte görünen file */
  const cords = (across: number, up: number) => {
    const map = drawn(64, 64, (ctx) => {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 9;
      ctx.strokeRect(0, 0, 64, 64);
    });
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(across, up);
    return new MeshBasicMaterial({ map, transparent: true, opacity: 0.75, side: DoubleSide, depthWrite: false });
  };
  const geometry = new PlaneGeometry(wide + post * 2, tall, 24, 12);
  const back = new Mesh(geometry, cords(16, 7));
  back.position.set(0, tall / 2, -NET_DEEP);
  goal.add(back);
  // Yanlar ve üst
  const sheet = (points: number[], net: MeshBasicMaterial) => {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(points, 3));
    shape.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    goal.add(new Mesh(shape, net));
  };
  const x = wide / 2 + post;
  for (const side of [-x, x]) sheet([side, 0, 0, side, 0, -NET_DEEP, side, tall, -NET_DEEP, side, tall, 0], cords(4, 7));
  sheet([-x, tall, 0, x, tall, 0, x, tall, -NET_DEEP, -x, tall, -NET_DEEP], cords(16, 4));

  const places = geometry.attributes.position;
  let hit = { x: 0, y: 0 };
  let age = 9;
  return {
    group: goal,
    strike(x: number, y: number) {
      hit = { x, y: y - tall / 2 };
      age = 0;
    },
    update(seconds: number) {
      if (age > 2) return;
      age += seconds;
      const push = Math.exp(-age * 3) * Math.cos(age * 11) * Math.min(1, age * 14) * 0.75;
      for (let i = 0; i < places.count; i++) {
        const away = Math.hypot(places.getX(i) - hit.x, places.getY(i) - hit.y);
        places.setZ(i, -push * Math.exp(-(away ** 2) * 0.7));
      }
      places.needsUpdate = true;
    },
  };
}

/** Seyircilerin formaları */
const FANS = ["#ff5f6d", "#ffd33d", "#4aa8ff", "#8be04e", "#ff9440", "#c77dff"].map((shirt, i) => dressed(i, shirt, i % 2 ? "#23285c" : "#ffffff"));

/** Tribünler, seyirciler, reklam panoları ve ışıklar */
export function createStands(slogans: readonly string[]) {
  const stands = new Group();
  const seats: Seat[] = [];
  // Basamakların dibi karanlıktır.
  const risers = ["#3e4ba8", "#4c5abf"].map((color) => new MeshLambertMaterial({
    map: drawn(4, 64, (ctx) => {
      const shade = ctx.createLinearGradient(0, 0, 0, 64);
      shade.addColorStop(0, color);
      shade.addColorStop(1, "#141a4c");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 4, 64);
    }),
  }));
  const stand = (x: number, z: number, turn: number, wide: number) => {
    const group = new Group();
    for (let row = 0; row < 4; row++) {
      group.add(block(risers[row % 2], wide, 0.9 * (row + 1), 1.2, 0, 0.45 * (row + 1), -row * 1.2), block("#8f9be0", wide, 0.26, 0.3, 0, 0.9 * (row + 1) + 0.13, -row * 1.2 - 0.2));
      for (let at = -wide / 2 + 0.5; at < wide / 2 - 0.3; at += 0.86) {
        if (Math.random() < 0.1) continue;
        const [sx, sz] = [at + (row % 2) * 0.35, -row * 1.2 + 0.1];
        seats.push({ x: x + sx * Math.cos(turn) + sz * Math.sin(turn), y: 0.9 * (row + 1), z: z - sx * Math.sin(turn) + sz * Math.cos(turn), turn });
      }
    }
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    stands.add(group);
  };
  stand(0, -6.2, 0, 24);
  stand(-15.5, 1.5, Math.PI / 2.6, 16);
  stand(15.5, 1.5, -Math.PI / 2.6, 16);

  const crowd = new Crowd(seats, FANS, { tint: "#a9b4e0" });
  stands.add(crowd);

  // Tribünün üstünde sarkan bayraklar
  const flags = new Shape([new Vector2(-0.24, 0), new Vector2(0.24, 0), new Vector2(0, -0.62)]);
  const bunting = new InstancedMesh(new ShapeGeometry(flags), new MeshBasicMaterial({ side: DoubleSide }), 44);
  const [flag, color] = [new Object3D(), new Color()];
  for (let i = 0; i < bunting.count; i++) {
    const at = i / (bunting.count - 1);
    flag.position.set((at - 0.5) * 24, 7.2 - Math.sin(((at * 4) % 1) * Math.PI) * 0.8, -11);
    flag.updateMatrix();
    bunting.setMatrixAt(i, flag.matrix);
    bunting.setColorAt(i, color.set(["#ffd33d", "#e8433c", "#ffffff", "#19b5b5"][i % 4]));
  }
  stands.add(bunting);
  for (const x of [-12, -6, 0, 6, 12]) stands.add(block("#f2f5ff", 0.12, 3.6, 0.12, x, 5.4, -11));

  slogans.forEach((text, i) => {
    const board = drawn(400, 96, (ctx) => {
      ctx.fillStyle = ["#ffd33d", "#e8433c", "#2f6fe0"][i % 3];
      ctx.fillRect(0, 0, 400, 96);
      ctx.fillStyle = i % 3 === 0 ? "#23285c" : "#ffffff";
      ctx.font = "900 62px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 200, 52);
    });
    const sign = new Mesh(new PlaneGeometry(3.45, 0.83), new MeshLambertMaterial({ map: board }));
    sign.position.set((i - (slogans.length - 1) / 2) * 3.52, 0.46, -4.6);
    stands.add(sign);
  });
  const lamps = [-1, 1].map((side) => {
    stands.add(block("#8792b8", 0.26, 8.8, 0.26, side * 5.7, 4.4, -13), block("#5d6890", 2.2, 1.5, 0.3, side * 5.7, 8.7, -13));
    const lamp = new Floodlight(new Vector3(side * 5.7, 8.7, -12.8), new Vector3(-side * 1.2, 0, 4));
    stands.add(lamp);
    return lamp;
  });
  for (const [x, y, z, r] of [[-11, 13, -34, 2.2], [9, 15, -36, 2.6], [22, 11, -32, 2]] as const) {
    for (const [dx, dy, size] of [[0, 0, 1], [1.1, -0.2, 0.75], [-1.1, -0.25, 0.7]]) {
      const puff = orb(new MeshLambertMaterial({ color: "#ffffff", emissive: "#6f7d9c", transparent: true, opacity: 0.92, fog: false }), r * size, x + dx * r, y + dy * r, z);
      puff.scale.y = 0.6;
      puff.castShadow = false;
      stands.add(puff);
    }
  }

  // Tribünün gölgesi alçak güneşte bütün sahayı kaplardı.
  stands.traverse((part) => (part.castShadow = false));
  return { group: stands, crowd, lamps };
}
