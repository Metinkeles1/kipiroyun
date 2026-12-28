import { BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, RepeatWrapping, SphereGeometry } from "three";
import { block, drawn, orb, solid } from "../stage3d/models";
import { GOAL } from "./rules";

export const NET_DEEP = 1.5;
const LINE = 0.12;

export function createPitch() {
  const pitch = new Group();
  const grass = drawn(64, 256, (ctx) => {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i ? "#5cc04a" : "#6fd257";
      ctx.fillRect(0, i * 128, 64, 128);
    }
  });
  grass.wrapS = grass.wrapT = RepeatWrapping;
  grass.repeat.set(1, 14);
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
  pitch.add(ground);
  return pitch;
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

const FANS = ["#ff5f6d", "#ffd33d", "#4aa8ff", "#8be04e", "#ff9440", "#c77dff", "#ffffff"];
const SKINS = ["#ffd2ac", "#e9b184", "#b87a4f"];

/** Tribünler, seyirciler, reklam panoları ve ışıklar */
export function createStands(slogans: readonly string[]) {
  const stands = new Group();
  const seats: { x: number; y: number; z: number; turn: number }[] = [];
  const stand = (x: number, z: number, turn: number, wide: number) => {
    const group = new Group();
    for (let row = 0; row < 4; row++) {
      group.add(block(row % 2 ? "#5b6bd6" : "#4a58bf", wide, 0.9 * (row + 1), 1.2, 0, 0.45 * (row + 1), -row * 1.2));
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

  const bodies = new InstancedMesh(new CapsuleGeometry(0.26, 0.34, 3, 8), new MeshLambertMaterial(), seats.length);
  const heads = new InstancedMesh(new SphereGeometry(0.21, 10, 8), new MeshLambertMaterial(), seats.length);
  const color = new Color();
  seats.forEach((_, i) => {
    bodies.setColorAt(i, color.set(FANS[Math.floor(Math.random() * FANS.length)]));
    heads.setColorAt(i, color.set(SKINS[i % SKINS.length]));
  });
  bodies.frustumCulled = heads.frustumCulled = false;
  stands.add(bodies, heads);

  slogans.forEach((text, i) => {
    const board = drawn(512, 96, (ctx) => {
      ctx.fillStyle = ["#ffd33d", "#e8433c", "#2f6fe0"][i % 3];
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = i % 3 === 0 ? "#23285c" : "#ffffff";
      ctx.font = "900 62px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 256, 52);
    });
    const sign = new Mesh(new PlaneGeometry(4.6, 0.86), new MeshLambertMaterial({ map: board }));
    sign.position.set((i - (slogans.length - 1) / 2) * 4.7, 0.46, -4.6);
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

  const dummy = new Object3D();
  let joy = 0;
  let clock = 0;
  const place = () => {
    seats.forEach(({ x, y, z, turn }, i) => {
      const hop = Math.abs(Math.sin(clock * (7 + (i % 5) * 0.6) + i)) * joy * 0.55 + Math.sin(clock * 1.6 + i * 1.7) * 0.025;
      dummy.rotation.y = turn;
      dummy.position.set(x, y + 0.38 + hop, z);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.52;
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  };
  place();
  return {
    group: stands,
    cheer: () => (joy = 1),
    update(seconds: number, calm: boolean) {
      if (calm) return;
      clock += seconds;
      joy = Math.max(0, joy - seconds * 0.55);
      place();
    },
  };
}


