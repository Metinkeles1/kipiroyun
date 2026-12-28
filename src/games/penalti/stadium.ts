import { BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, SphereGeometry, Vector2 } from "three";
import { block, drawn, orb, solid } from "../stage3d/models";
import { Crowd, type Seat } from "../stage3d/people/crowd";
import { dressed } from "../stage3d/people/looks";
import { GOAL, SPOT } from "./rules";

export const NET_DEEP = 1.5;
const LINE = 0.12;

export function createPitch() {
  const pitch = new Group();
  const grass = drawn(512, 512, (ctx) => {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i ? "#5cc04a" : "#6fd257";
      ctx.fillRect(0, i * 256, 512, 256);
      // Biçilmiş çimin kısa çizgileri
      for (let k = 0; k < 420; k++) {
        ctx.fillStyle = k % 3 ? "rgb(40 130 45 / 0.22)" : "rgb(210 255 150 / 0.3)";
        ctx.fillRect(Math.random() * 508, i * 256 + Math.random() * 246, 3, 5 + Math.random() * 7);
      }
    }
  });
  grass.wrapS = grass.wrapT = RepeatWrapping;
  grass.repeat.set(22, 14);
  const ground = new Mesh(new PlaneGeometry(90, 56), new MeshLambertMaterial({ map: grass }));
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
  pitch.add(ground, mark);
  return { group: pitch, /** Topun altındaki beyaz nokta */ mark };
}

/** Kale ve top çarpınca esneyen file */
export function createGoal() {
  const goal = new Group();
  const { wide, tall, post } = GOAL;
  const pole = (length: number) => new CylinderGeometry(post, post, length, 14);
  for (const side of [-1, 1]) goal.add(solid(pole(tall + post), "#ffffff", side * (wide / 2 + post), (tall + post) / 2, 0));
  const bar = solid(pole(wide + post * 4), "#ffffff", 0, tall + post, 0);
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
  const stand = (x: number, z: number, turn: number, wide: number) => {
    const group = new Group();
    for (let row = 0; row < 4; row++) {
      group.add(block(row % 2 ? "#4c5abf" : "#3e4ba8", wide, 0.9 * (row + 1), 1.2, 0, 0.45 * (row + 1), -row * 1.2), block("#8f9be0", wide, 0.26, 0.3, 0, 0.9 * (row + 1) + 0.13, -row * 1.2 - 0.2));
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
  for (const side of [-1, 1]) {
    stands.add(block("#dfe6f5", 0.3, 10, 0.3, side * 13.5, 5, -9));
    for (let i = 0; i < 6; i++) stands.add(new Mesh(new SphereGeometry(0.34, 10, 8), new MeshBasicMaterial({ color: "#fffbe0" })).translateX(side * 13.5 + (i % 3 - 1) * 0.85).translateY(9.7 + Math.floor(i / 3) * 0.85).translateZ(-8.7));
  }
  for (const [x, y, z, r] of [[-11, 13, -34, 2.2], [9, 15, -36, 2.6], [22, 11, -32, 2]] as const) {
    for (const [dx, dy, size] of [[0, 0, 1], [1.1, -0.2, 0.75], [-1.1, -0.25, 0.7]]) {
      const puff = orb(new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, fog: false }), r * size, x + dx * r, y + dy * r, z);
      puff.scale.y = 0.6;
      puff.castShadow = false;
      stands.add(puff);
    }
  }

  return { group: stands, crowd };
}
