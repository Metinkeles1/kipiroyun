import { CircleGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Plane, RingGeometry, SphereGeometry, Vector3 } from "three";
import { readPick } from "@/lib/picks";
import { playSound, vibrate } from "@/lib/sound";
import { star } from "../draw";
import type { Point } from "../input";
import { paletteColors } from "../palette";
import { MOODS, Stage } from "../stage3d/Stage";
import { Person, drawn } from "../stage3d/models";
import { BALL_KEY, KIT_KEY, balls, kits, type Ball } from "./looks";
import { BALL, GOAL, HEARTS, SPOT, WALL_AWAY, MAN, ballAt, type Outcome, type Shot } from "./rules";
import { WINDUP_SECONDS, type Session, type SessionEvent } from "./session";
import { NET_DEEP, createGoal, createPitch, createStands } from "./stadium";

const KEEPER_SIZE = 1.5;
/** Kalecinin ayağından kaldırdığı eldivenine kadar boyu */
const KEEPER_REACH = 1.14 * KEEPER_SIZE;
const DOTS = 12;
const PLACES = [MOODS.day, MOODS.sunset, MOODS.night];
const GOALS_PER_PLACE = 10;
const WORDS: Record<Outcome, readonly string[]> = {
  goal: ["GOL!", "Harika gol!", "Ağlar sallandı!"],
  save: ["Kaleci tuttu!", "Kaleci uçtu!"],
  post: ["Direk!"],
  out: ["Dışarı!"],
  wall: ["Baraja çarptı!"],
};
const goalPlane = new Plane(new Vector3(0, 0, 1), 0);
const any = <Item>(list: readonly Item[]) => list[Math.floor(Math.random() * list.length)];

/** Top deseni, yön yön boyanır. */
const ballSkin = (ball: Ball) =>
  drawn(256, 128, (ctx) => {
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const [around, down] = [(x / 256) * Math.PI * 2, ((y + 1) / 128) * Math.PI];
        ctx.fillStyle = ball.color([-Math.cos(around) * Math.sin(down), Math.cos(down), Math.sin(around) * Math.sin(down)]);
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

class PenaltyStage extends Stage {
  private readonly session: Session;
  private readonly ball = new Mesh(new SphereGeometry(BALL, 28, 20), new MeshLambertMaterial());
  private readonly keeper = new Person({ shirt: "#ff8a1f", shorts: "#23285c", socks: "#ff8a1f", shoes: "#23285c", skin: "#f2bd90", hair: "#6b3f22", gloves: "#ffffff" });
  private readonly kicker = new Person({ shirt: kits[0].shirt, shorts: "#ffffff", socks: "#ffffff", shoes: "#23285c", skin: "#ffd2ac", hair: "#2a1a3e" });
  private readonly wall: Person[] = Array.from({ length: 3 }, (_, i) => new Person({ shirt: "#8a4fd0", shorts: "#ffffff", socks: "#8a4fd0", shoes: "#2a1a3e", skin: ["#ffd2ac", "#c98f62", "#f2bd90"][i], hair: ["#2a1a3e", "#1d1420", "#c9772b"][i] }));
  private readonly goal = createGoal();
  private readonly stands = createStands(["HAYDİ!", "KIPIR OYUN", "GOL GOL GOL"]);
  private readonly target = new Group();
  private readonly marker = new Group();
  private readonly dots = new InstancedMesh(new SphereGeometry(0.075, 8, 6), new MeshBasicMaterial({ color: "#ffffff" }), DOTS);
  private touch: { id: number; path: (Point & { at: number })[] } | null = null;
  private keys: { x: number; y: number } | null = null;
  /** Sonuçtan sonra serbest kalan topun hızı */
  private loose: Vector3 | null = null;
  private inNet = false;
  private skin: Ball | null = null;
  private clock = 0;
  private sinceKick = 9;
  private joy = 0;
  private windup = 0;
  private view = 0;

  constructor(parent: HTMLElement, session: Session) {
    super(parent);
    this.session = session;
  }

  protected build() {
    this.light(-7, 14, 9, 13, 3);
    this.keeper.scale.setScalar(KEEPER_SIZE);
    this.kicker.scale.setScalar(1.05);
    this.kicker.rotation.y = Math.PI;
    this.wall.forEach((man) => man.scale.setScalar(MAN.tall / 1.33));
    this.ball.castShadow = true;
    const face = new Mesh(
      new CircleGeometry(1, 32),
      new MeshBasicMaterial({
        transparent: true,
        map: drawn(128, 128, (ctx) => {
          for (const [r, color] of [[64, "#ffffff"], [56, "#e8433c"], [40, "#ffffff"]] as const) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(64, 64, r, 0, Math.PI * 2);
            ctx.fill();
          }
          star(ctx, 64, 66, 34, "#ffb800");
        }),
      }),
    );
    this.target.add(face);
    this.marker.add(new Mesh(new RingGeometry(0.24, 0.34, 28), new MeshBasicMaterial({ color: "#ffd33d", depthTest: false, transparent: true })), new Mesh(new CircleGeometry(0.08, 16), new MeshBasicMaterial({ color: "#ffd33d", depthTest: false, transparent: true })));
    this.marker.renderOrder = 5;
    this.dots.frustumCulled = false;
    this.scene.add(createPitch(), this.goal.group, this.stands.group, this.ball, this.keeper, this.kicker, ...this.wall, this.target, this.marker, this.dots);
    this.view = this.session.kick.spot;
    this.next();
    this.onCleanUp(this.session.subscribe(this.handleSession));

    this.listen("pointerdown", (point, event) => {
      if (this.session.status.phase !== "aim" || this.touch) return;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      this.keys = null;
      this.touch = { id: event.pointerId, path: [{ ...point, at: event.timeStamp }] };
    });
    this.listen("pointermove", (point, event) => {
      if (this.touch?.id === event.pointerId) this.touch.path.push({ ...point, at: event.timeStamp });
    });
    this.listen("pointerup", (_point, event) => {
      if (this.touch?.id !== event.pointerId) return;
      const shot = this.aim();
      this.touch = null;
      if (shot) this.session.shoot(shot);
    });
    this.listen("pointercancel", () => (this.touch = null));
    this.listenKeys((event) => {
      if (this.session.status.phase !== "aim") return;
      const move = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[event.key];
      if (!move && event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      const { x, y } = this.keys ?? { x: 0, y: 1.2 };
      if (move) this.keys = { x: Math.max(-3.8, Math.min(3.8, x + move[0])), y: Math.max(0.3, Math.min(3.4, y + move[1])) };
      else if (this.keys && !event.repeat) {
        this.session.shoot({ x, y, curve: 0, power: 0.7 });
        this.keys = null;
      }
    });
  }

  protected fit(aspect: number) {
    // Dar ekranda kale enine, geniş ekranda top boyuna sığar.
    const narrow = (2 * Math.atan(0.3 / aspect) * 180) / Math.PI;
    this.camera.fov = Math.max(47, narrow);
  }

  /** Parmağın çizdiği yoldan atış: bitiş yeri köşeyi, kıvrım falsoyu, hız gücü verir. */
  private aim(): Shot | null {
    if (this.keys) return { ...this.keys, curve: 0, power: 0.7 };
    const path = this.touch?.path;
    if (!path || path.length < 2) return null;
    const [start, end] = [path[0], path[path.length - 1]];
    const [dx, dy] = [end.x - start.x, end.y - start.y];
    const length = Math.hypot(dx, dy);
    if (length < this.size.height * 0.06 || dy > -length * 0.25) return null;
    // Kısa fiske aynı yönde kaleye kadar uzatılır.
    let hit = this.toPlane(end, goalPlane);
    for (let part = 1.1; hit && hit.y < 0.35 && part < 9; part += 0.1) {
      hit = this.toPlane({ x: start.x + dx * part, y: start.y + dy * part }, goalPlane);
      if (hit && hit.y >= 0.35 && hit.y < 0.9) hit.y = 0.9;
    }
    if (!hit) return null;
    let bend = 0;
    for (const { x, y } of path) {
      const away = (-(x - start.x) * dy + (y - start.y) * dx) / length;
      if (Math.abs(away) > Math.abs(bend)) bend = away;
    }
    const curve = Math.abs(bend / length) < 0.035 ? 0 : bend / length / 0.24;
    const speed = length / this.size.height / Math.max(0.05, (end.at - start.at) / 1000);
    return { x: hit.x, y: Math.max(BALL, hit.y), curve: Math.max(-1, Math.min(1, curve)), power: Math.max(0, Math.min(1, (speed - 0.4) / 1.8)) };
  }

  /** Seçilen top ve forma */
  private dress() {
    const chosen = readPick(balls, BALL_KEY);
    if (chosen !== this.skin) {
      this.skin = chosen;
      const material = this.ball.material;
      material.map?.dispose();
      material.map = ballSkin(chosen);
      material.needsUpdate = true;
    }
    const kit = readPick(kits, KIT_KEY);
    this.kicker.dress(kit.shirt);
  }

  private next() {
    const { kick } = this.session;
    this.dress();
    this.loose = null;
    this.inNet = false;
    this.joy = 0;
    this.sinceKick = 9;
    this.target.visible = kick.target !== null;
    if (kick.target) {
      this.target.position.set(kick.target.x, kick.target.y, -0.05);
      this.target.scale.setScalar(kick.target.r);
    }
    this.wall.forEach((man, i) => (man.visible = kick.wall !== null && i < kick.wall.count));
    this.ball.material.emissive.set(kick.golden ? "#a87400" : "#000000");
    this.hud.score(this.session.score);
    this.hud.hearts(this.session.hearts, HEARTS);
    if (kick.golden && this.session.status.phase === "aim") this.say("Altın top!", { x: kick.spot, y: 1, z: SPOT }, "#ffd33d");
  }

  private say(text: string, at: { x: number; y: number; z: number }, color?: string, big = false) {
    this.hud.say(text, this.toScreen(new Vector3(at.x, at.y, at.z)), { color, big });
  }

  private handleSession = (event: SessionEvent) => {
    if (event.type === "result") return this.finish(event);
    if (event.type === "next") this.next();
    if (event.type === "windup") this.windup = 0;
    if (event.type === "kick") {
      this.sinceKick = 0;
      playSound("drop");
      vibrate(12);
    }
  };

  private finish({ outcome, points, bullseye, heart }: Extract<SessionEvent, { type: "result" }>) {
    const { ball, hearts, score } = this.session;
    const side = Math.sign(ball.x - this.session.hands.x) || 1;
    this.hud.score(score);
    this.hud.hearts(hearts, HEARTS);
    this.say(any(WORDS[outcome]), { x: 0, y: GOAL.tall + 1.2, z: 0 }, outcome === "goal" ? "#ffd33d" : "#ffffff", true);
    if (outcome === "goal") {
      this.loose = new Vector3(ball.x * 0.25, 0.5, -9);
      this.joy = 1;
      this.stands.cheer();
      this.effects.confetti(paletteColors, bullseye ? 110 : 60, 10, 5, 1);
      this.say(`+${points}`, ball);
      if (bullseye) {
        this.target.visible = false;
        this.effects.burst(ball, ["#ffd33d", "#ffffff", "#e8433c"], 26, 4);
        this.say("Tam isabet!", { x: ball.x, y: ball.y + 0.9, z: 0 }, "#ffd33d");
      }
      if (heart) this.say("+1 can", { x: 0, y: 1, z: 3 }, "#ff8fa3");
      playSound(bullseye ? "win" : "complete");
      return vibrate([15, 40, 25]);
    }
    if (outcome === "out") {
      this.loose = new Vector3(ball.x * 0.9, 1, -10);
      return playSound("wrong");
    }
    this.loose = outcome === "wall" ? new Vector3(side * 1.5, 2.4, 5) : outcome === "post" ? new Vector3(-Math.sign(ball.x) * 1.6, 2, 6) : new Vector3(side * 2.2, 2.6, 4.5);
    this.effects.burst(ball, ["#ffffff", "#dfe8ff"], 12, 2.4, 0.08);
    this.rock(outcome === "post" ? 0.8 : 0.4);
    playSound(outcome === "post" ? "boing" : "smash");
    vibrate(40);
  }

  protected frame(seconds: number) {
    const { session } = this;
    this.clock += seconds;
    session.update(seconds);
    const { phase } = session.status;
    this.sinceKick += seconds;
    if (phase === "ready") this.dress();
    this.hud.visible(phase !== "ready");
    this.setMood(PLACES[Math.floor(session.scored / GOALS_PER_PLACE) % PLACES.length], Math.min(1, seconds * 1.5));
    this.moveBall(seconds);
    this.poseKeeper(seconds);
    this.poseKicker(seconds);
    this.poseWall();
    this.showAim();
    this.goal.update(seconds);
    this.stands.update(seconds, this.calm);
    if (this.target.visible && !this.calm) this.target.rotation.z = Math.sin(this.clock * 2.4) * 0.14;
    this.moveCamera(seconds);
  }

  private moveCamera(seconds: number) {
    const { spot } = this.session.kick;
    this.view += (spot - this.view) * Math.min(1, seconds * 6);
    const flying = this.session.status.phase === "flight" || this.session.status.phase === "after";
    const push = this.calm ? 0 : flying ? 0.7 : 0;
    const { position } = this.camera;
    const away = SPOT + 4.3 - push;
    position.set((this.view * (SPOT + 4.3)) / SPOT, 2.45, position.z ? position.z + (away - position.z) * Math.min(1, seconds * 3) : away);
    this.camera.lookAt(0, 0.55, 0);
  }

  private moveBall(seconds: number) {
    const { ball, loose, session } = this;
    const before = ball.position.clone();
    if (!loose) ball.position.copy(session.ball);
    else {
      loose.y -= 9.8 * seconds;
      ball.position.addScaledVector(loose, seconds);
      if (ball.position.y < BALL) {
        ball.position.y = BALL;
        loose.set(loose.x * 0.7, Math.abs(loose.y) * 0.5, loose.z * 0.7);
      }
      const caught = this.joy > 0;
      if (caught && !this.inNet && ball.position.z < BALL - NET_DEEP) {
        this.inNet = true;
        this.goal.strike(ball.position.x, ball.position.y);
        loose.set(0, 0, 0.9);
        playSound("slice");
      }
      // Dışarı giden top panolardan veya tribünden döner.
      if (!caught && ball.position.z < -4.3 && loose.z < 0) loose.z *= -0.35;
    }
    const { status } = session;
    if (status.phase === "flight" && this.skin) this.effects.trail(ball.position, session.kick.golden ? "#ffd33d" : this.skin.trail, 0.11);
    const moved = ball.position.clone().sub(before);
    if (moved.length() > 2) return;
    ball.rotateOnWorldAxis(new Vector3(1, 0, 0), moved.z / BALL / 2);
    ball.rotateOnWorldAxis(new Vector3(0, 1, 0), -(session.shot?.curve ?? 0) * moved.length() * 1.6);
  }

  private poseKeeper(seconds: number) {
    const { keeper, session, clock } = this;
    const { phase } = session.status;
    const { hands } = session;
    if (phase === "ready" || phase === "aim" || phase === "windup") {
      const shuffle = Math.cos(clock * session.kick.keeper.pace) * Math.min(1, session.kick.keeper.sway);
      keeper.position.set(session.keeper, Math.abs(Math.sin(clock * 5)) * 0.05, 0.4);
      keeper.rotation.z = 0;
      keeper.run(clock * 9, 0.28 * Math.abs(shuffle));
      keeper.raise(0.3 + Math.sin(clock * 3) * 0.05);
      return;
    }
    const across = hands.x - session.keeper;
    const lean = Math.max(-1, Math.min(1, across / 1.6)) * 1.35;
    const up = Math.min(1, Math.max(Math.abs(across) / 0.8, (hands.y - 1.1) / 0.6, 0));
    const high = Math.max(0, hands.y - Math.cos(lean) * KEEPER_REACH);
    if (phase === "flight") {
      keeper.position.set(session.keeper + across - Math.sin(lean) * KEEPER_REACH * Math.max(up, Math.abs(across) / 2), high * up, 0.4);
      keeper.rotation.z = -lean;
      keeper.raise(0.3 + 0.7 * up);
      keeper.legs[0].rotation.set(0, 0, -0.3 * up);
      keeper.legs[1].rotation.set(0, 0, 0.3 * up);
      return;
    }
    // Uçuştan sonra yere iner; yere yatınca gövdesi çimin üstünde kalır.
    const floor = Math.abs(Math.sin(lean)) * 0.28;
    keeper.position.y += (floor - keeper.position.y) * Math.min(1, seconds * 7);
  }

  private poseKicker(seconds: number) {
    const { kicker, session } = this;
    const { phase } = session.status;
    const { spot } = session.kick;
    const [restX, restZ] = [spot - 0.95, SPOT + 0.45];
    const [ballX, ballZ] = [spot - 0.7, SPOT + 0.25];
    kicker.rotation.y = Math.PI;
    if (phase === "windup") {
      this.windup = Math.min(1, this.windup + seconds / WINDUP_SECONDS);
      const part = this.windup;
      kicker.position.set(restX + (ballX - restX) * part, 0, restZ + (ballZ - restZ) * part);
      kicker.rotation.y = Math.PI - 0.5 * (1 - part);
      kicker.run(part * 7, 0.8);
      if (part > 0.6) kicker.legs[1].rotation.x = 0.9;
      return;
    }
    // Sola giden topu kapatmasın diye vuruştan sonra kenara çekilir.
    if (phase === "after" || phase === "over" || phase === "flight") kicker.position.x += (spot - 1.35 - kicker.position.x) * Math.min(1, seconds * 6);
    if (this.sinceKick < 0.35) {
      kicker.legs[1].rotation.x = -1.4 * Math.sin((this.sinceKick / 0.35) * Math.PI);
      return;
    }
    if (phase === "after" || phase === "over" || phase === "flight") {
      const hop = this.joy > 0 && !this.calm ? Math.abs(Math.sin(this.clock * 8)) * 0.28 : 0;
      kicker.position.y = hop;
      kicker.run(0, 0);
      if (this.joy > 0) kicker.raise(1);
      return;
    }
    kicker.position.set(restX, 0, restZ);
    kicker.rotation.y = Math.PI - 0.35;
    kicker.run(0, 0);
    kicker.raise(Math.sin(this.clock * 2.5) * 0.03);
  }

  private poseWall() {
    const { kick, status } = this.session;
    if (!kick.wall) return;
    const hop = status.phase === "flight" && !this.calm ? Math.sin(Math.min(1, this.sinceKick / 0.5) * Math.PI) * 0.12 : 0;
    this.wall.forEach((man, i) => {
      man.position.set(this.session.wall + (i - (kick.wall!.count - 1) / 2) * MAN.wide, hop, SPOT - WALL_AWAY);
      man.run(0, 0);
    });
  }

  /** Nişan halkası ve topun izleyeceği yol */
  private showAim() {
    const shot = this.session.status.phase === "aim" ? this.aim() : null;
    this.marker.visible = this.dots.visible = shot !== null;
    if (!shot) return;
    this.marker.position.set(shot.x, shot.y, 0.05);
    const dummy = new Object3D();
    for (let i = 0; i < DOTS; i++) {
      const { x, y, z } = ballAt(this.session.kick.spot, shot, (i + 1) / (DOTS + 1));
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      this.dots.setMatrixAt(i, dummy.matrix);
    }
    this.dots.instanceMatrix.needsUpdate = true;
  }
}

export const createGame = (parent: HTMLElement, session: Session) => new PenaltyStage(parent, session).run();
