import { CircleGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Plane, RingGeometry, SphereGeometry, Vector3 } from "three";
import { readPick } from "@/lib/picks";
import { playSound, vibrate } from "@/lib/sound";
import { star } from "../draw";
import type { Point } from "../input";
import { paletteColors } from "../palette";
import { MOODS, Stage } from "../stage3d/Stage";
import { block, drawn } from "../stage3d/models";
import { Contact } from "../stage3d/contact";
import { ink } from "../stage3d/toon";
import { Person, frameOf } from "../stage3d/people/Person";
import type { Look } from "../stage3d/people/body";
import { blend, emptyFrame, mirror } from "../stage3d/people/frames";
import { dressed } from "../stage3d/people/looks";
import { cheer, hug, kneel, leap, sad } from "../stage3d/people/poses";
import { BALL_KEY, KIT_KEY, balls, kits, type Ball, type Kit } from "./looks";
import { BALL, GOAL, HEARTS, LINE, SPOT, WALL_AWAY, MAN, ballAt, helpAt, type Outcome, type Shot } from "./rules";
import { KICK_AT, crouch, diveHigh, diveLow, guard, jump, kick as kickMotion, ready, stepLeft, stepRight } from "./poses";
import { WINDUP_SECONDS, type Session, type SessionEvent } from "./session";
import { NET_DEEP, createGoal, createPitch, createStands } from "./stadium";

const KEEPER_SIZE = 1.4;
const KICKER_SIZE = 1.1;
/** Boyu 1,35 olan karakteri barajın boyuna getirir. */
const MAN_SIZE = MAN.tall / 1.35;
const KEEPER: Look = { ...dressed(1, "#ff8a1f", "#23285c", "#23285c"), sleeve: "#ff8a1f", hair: "#3a2014", gloves: "#ffffff", shoes: "#23285c", fierce: true };
const kicker = ({ shirt, shorts }: Kit): Look => ({ ...dressed(0, shirt, shorts), shoes: "#ff4d6a" });
/** Golden sonra ağır çekimin süresi ve hızı */
const SLOW_SECONDS = 0.55;
const SLOW_RATE = 0.35;
/** Yere değen kemiğin merkezi çimden bu kadar yüksektedir. */
const FLOOR = 0.1;
/** Kaleci çizginin üstünde durur, elleri topla LINE uzaklığında buluşur. */
const STAND = 0.05;
const DOTS = 12;
const PLACES = [MOODS.day, MOODS.sunset, MOODS.night];
const GOALS_PER_PLACE = 10;
const WORDS: Record<Outcome, readonly string[]> = {
  goal: ["GOL!", "Harika gol!", "Ağlar sallandı!"],
  save: ["Kaleci çeldi!", "Kaleci uçtu!"],
  post: ["Direk!"],
  out: ["Dışarı!"],
  wall: ["Baraja çarptı!"],
};
const goalPlane = new Plane(new Vector3(0, 0, 1), 0);
const [diveHighRight, diveLowRight] = [mirror(diveHigh), mirror(diveLow)];
const part = (value: number) => Math.max(0, Math.min(1, value));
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
  private readonly ball = new Mesh(new SphereGeometry(BALL, 32, 24), new MeshStandardMaterial({ roughness: 0.32, bumpScale: 1.5 }));
  private readonly keeper = new Person(KEEPER, 0.75);
  private readonly kicker = new Person(kicker(kits[0]), 0.85);
  private readonly wall = Array.from({ length: 3 }, (_, i) => new Person(dressed(i + 2, "#8a4fd0", "#ffffff"), 0.6));
  private readonly shades = { ball: new Contact(0.32), keeper: new Contact(0.62), kicker: new Contact(0.5), wall: this.wall.map(() => new Contact(0.5)) };
  private readonly ghosts = [0.34, 0.2, 0.1].map((opacity) => new Mesh(this.ball.geometry, new MeshBasicMaterial({ transparent: true, opacity, depthWrite: false })));
  private readonly path: Vector3[] = [];
  private readonly pitch = createPitch();
  private readonly goal = createGoal();
  private readonly stands = createStands(["HAYDİ!", "KIPIR OYUN", "GOL GOL!"]);
  private readonly target = new Group();
  private readonly marker = new Group();
  private readonly dots = new InstancedMesh(new SphereGeometry(0.06, 8, 6), new MeshBasicMaterial({ color: "#ffffff" }), DOTS);
  private touch: { id: number; path: (Point & { at: number })[] } | null = null;
  private keys: { x: number; y: number } | null = null;
  /** Sonuçtan sonra serbest kalan topun hızı */
  private loose: Vector3 | null = null;
  private inNet = false;
  /** Kaleci topu elinde tuttu */
  private held = false;
  /** Tutulan topun kaleciye göre yeri */
  private readonly grip = new Vector3();
  /** Yere düşen kalecinin hızı */
  private fall = 0;
  private skin: Ball | null = null;
  private kit: Kit = kits[0];
  private readonly frames = [emptyFrame(), emptyFrame(), emptyFrame()] as const;
  private readonly watchers = [new Person(dressed(4, "#ffd33d", "#23285c"), 0.6), new Person(dressed(1, "#8be04e", "#ffffff"), 0.6)];
  private clock = 0;
  private sinceKick = 9;
  private joyful = false;
  private sinceResult = 9;
  private dancing = false;
  private windup = 0;
  /** Vuruş dışında kamera açısı */
  private wide = 47;
  private view = 0;
  private gaze = 0;

  constructor(parent: HTMLElement, session: Session) {
    super(parent);
    this.session = session;
  }

  protected build() {
    this.light(13, 3);
    this.keeper.scale.setScalar(KEEPER_SIZE);
    this.kicker.scale.setScalar(KICKER_SIZE);
    this.kicker.badge("10", "#ffffff");
    this.wall.forEach((man) => {
      man.scale.setScalar(MAN_SIZE);
      man.show(guard, 0);
      man.update(0);
    });
    // Kalenin yanında fotoğrafçı ve top toplayan çocuk
    const [photographer, helper] = this.watchers;
    photographer.position.set(-4.7, 0, -1.4);
    photographer.rotation.y = 0.5;
    photographer.show(kneel, 0);
    photographer.add(block("#2a2f45", 0.22, 0.15, 0.1, 0, 0.72, 0.4), block("#11142a", 0.09, 0.09, 0.12, 0, 0.72, 0.5));
    helper.position.set(4.7, 0, -1.6);
    helper.rotation.y = -0.5;
    this.ball.castShadow = true;
    this.ball.add(new Mesh(this.ball.geometry, ink(0.012)));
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
    this.scene.add(this.pitch.group, this.goal.group, this.stands.group, this.ball, ...this.ghosts, this.keeper, this.kicker, ...this.wall, ...this.watchers, this.shades.ball, this.shades.keeper, this.shades.kicker, ...this.shades.wall, this.target, this.marker, this.dots);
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

  protected simplify() {
    this.pitch.blades.visible = false;
    for (const lamp of this.stands.lamps) lamp.hideBeam();
  }

  protected fit(aspect: number) {
    // Dar ekranda kale enine, geniş ekranda top boyuna sığar.
    const narrow = (2 * Math.atan(0.3 / aspect) * 180) / Math.PI;
    this.wide = Math.max(47, narrow);
    this.camera.fov = this.wide;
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
      material.map = material.bumpMap = ballSkin(chosen);
      material.needsUpdate = true;
    }
    const kit = readPick(kits, KIT_KEY);
    if (kit === this.kit) return;
    this.kit = kit;
    this.kicker.dress(kicker(kit));
  }

  private next() {
    const { kick } = this.session;
    this.dress();
    this.loose = null;
    this.inNet = this.held = false;
    this.joyful = false;
    this.sinceKick = this.sinceResult = 9;
    this.pitch.mark.position.x = kick.spot;
    this.target.visible = kick.target !== null;
    if (kick.target) this.target.scale.setScalar(kick.target.r);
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
      const place = { x: this.session.kick.spot, y: BALL, z: SPOT };
      this.effects.ring(place, "#ffffff", 0.7);
      this.effects.burst({ ...place, y: 0.08 }, ["#4fae3e", "#7bdc5e", "#7a5a34"], 18, 2.6, 0.05);
      this.sinceKick = 0;
      playSound("drop");
      vibrate(12);
    }
  };

  private finish({ outcome, points, bullseye, heart }: Extract<SessionEvent, { type: "result" }>) {
    const { ball, hearts, score } = this.session;
    const { hands, keeper } = this.session;
    const side = Math.sign(ball.x - keeper) || 1;
    this.sinceResult = 0;
    this.held = outcome === "save" && Math.hypot(ball.x - hands.x, ball.y - hands.y) < 0.3;
    this.hud.score(score);
    this.hud.hearts(hearts, HEARTS);
    this.say(this.held ? "Kaleci tuttu!" : any(WORDS[outcome]), { x: 0, y: GOAL.tall + 1.2, z: 0 }, outcome === "goal" ? "#ffd33d" : "#ffffff", true);
    if (outcome === "goal") {
      this.loose = new Vector3(ball.x * 0.25, 0.5, -9);
      this.effects.ring(ball, "#ffd33d", 1.1);
      this.joyful = true;
      this.dancing = bullseye;
      if (!this.calm) this.stands.crowd.cheer();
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
    this.effects.ring(ball, "#ffffff", 0.85);
    this.rock(outcome === "post" ? 0.8 : 0.4);
    playSound(outcome === "post" ? "boing" : "smash");
    vibrate(40);
  }

  protected frame(real: number) {
    const { session } = this;
    this.sinceResult += real;
    const seconds = this.joyful && !this.calm && this.sinceResult < SLOW_SECONDS ? real * SLOW_RATE : real;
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
    for (const person of this.watchers) person.update(this.calm ? 0 : seconds);
    if (session.target) this.target.position.set(session.target.x, session.target.y, -0.05);
    this.showAim();
    this.shade();
    this.goal.update(seconds);
    this.stands.crowd.update(this.calm ? 0 : seconds, this.camera);
    if (this.target.visible && !this.calm) this.target.rotation.z = Math.sin(this.clock * 2.4) * 0.14;
    for (const lamp of this.stands.lamps) lamp.power = this.lamps;
    this.blur();
    this.moveCamera(real);
  }

  private moveCamera(seconds: number) {
    const { spot } = this.session.kick;
    this.view += (spot - this.view) * Math.min(1, seconds * 6);
    const flying = this.session.status.phase === "flight" || this.session.status.phase === "after";
    const push = this.calm ? 0 : this.joyful ? 2.6 : flying ? 0.7 : 0;
    const { position } = this.camera;
    // Vuruşta görüş bir an genişler.
    const jolt = this.calm ? 0 : Math.sin(Math.min(1, this.sinceKick / 0.45) * Math.PI) * 0.06;
    this.camera.fov = this.wide * (1 + jolt);
    this.camera.updateProjectionMatrix();
    const away = SPOT + 4.3 - push;
    position.set((this.view * (SPOT + 4.3)) / SPOT, 2.45, position.z ? position.z + (away - position.z) * Math.min(1, seconds * 3) : away);
    this.gaze += ((this.joyful && !this.calm ? this.session.ball.x * 0.35 : 0) - this.gaze) * Math.min(1, seconds * 4);
    this.camera.lookAt(this.gaze, 0.55, 0);
  }

  private moveBall(seconds: number) {
    const { ball, loose, session } = this;
    const before = ball.position.clone();
    // Tutulan topu kalecinin elleri taşır.
    if (this.held) return;
    if (!loose) ball.position.copy(session.ball);
    else {
      loose.y -= 9.8 * seconds;
      ball.position.addScaledVector(loose, seconds);
      if (ball.position.y < BALL) {
        ball.position.y = BALL;
        loose.set(loose.x * 0.7, Math.abs(loose.y) * 0.5, loose.z * 0.7);
      }
      const caught = this.joyful;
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
    if (status.phase === "flight" && this.skin) this.effects.trail(ball.position, session.kick.golden ? "#ffd33d" : this.skin.trail, BALL * 0.75);
    const moved = ball.position.clone().sub(before);
    if (moved.length() > 2) return;
    ball.rotateOnWorldAxis(new Vector3(1, 0, 0), moved.z / BALL / 2);
    ball.rotateOnWorldAxis(new Vector3(0, 1, 0), -(session.shot?.curve ?? 0) * moved.length() * 1.6);
  }

  private poseKeeper(seconds: number) {
    const { keeper, session, clock } = this;
    const { phase } = session.status;
    const [frame, stand, dive] = this.frames;
    if (phase === "ready" || phase === "aim" || phase === "windup") {
      const { pace, sway } = session.kick.keeper;
      const stride = Math.sin(clock * 9);
      const moving = Math.min(1, sway) * Math.abs(Math.cos(clock * pace)) + 0.12;
      keeper.set(blend(frameOf(ready), frameOf(stride > 0 ? stepLeft : stepRight), Math.abs(stride) * moving, frame));
      keeper.position.set(session.keeper, 0, STAND);
      return keeper.look(this.ball.position);
    }
    if (phase === "flight" || this.sinceResult < 0.02) {
      const { reach: hands, ball } = session;
      const across = hands.x - session.keeper;
      const right = across < 0;
      blend(frameOf(ready), frameOf(hands.y < 1.1 ? crouch : jump), part(Math.abs(hands.y - 1.1) / (hands.y < 1.1 ? 0.75 : 0.9)), stand);
      blend(frameOf(right ? diveLowRight : diveLow), frameOf(right ? diveHighRight : diveHigh), part((hands.y - 0.4) / 1.6), dive);
      keeper.set(blend(stand, dive, part(Math.abs(across) / 1.2), frame));
      // Kişi, eldivenleri kurallardaki yere gelecek kadar kaydırılır.
      keeper.position.set(session.keeper, 0, STAND);
      keeper.updateMatrixWorld(true);
      const goal = new Vector3(hands.x, hands.y, LINE);
      keeper.position.addScaledVector(goal.clone().sub(keeper.palms()), part(Math.hypot(across, hands.y - 1.1) / 0.5));
      keeper.position.y += Math.max(0, FLOOR - keeper.lowest());
      this.fall = 0;
      keeper.look(this.ball.position);
      // Top yaklaşınca avuçlar ona döner.
      keeper.grab(goal, BALL, part((LINE + 4 - ball.z) / 3));
      if (this.held) this.grip.copy(this.ball.position.copy(goal)).sub(keeper.position);
      return;
    }
    // Yana uçtuysa önce yere yatar, sonra kalkıp sevinir veya üzülür.
    const across = session.reach.x - session.keeper;
    // Çeldiği topta elleri kısa bir an kalır.
    const waiting = !this.held && this.sinceResult < 0.16;
    if (!waiting && Math.abs(across) > 0.55 && this.sinceResult < 0.95) keeper.show(across < 0 ? diveLowRight : diveLow, 0.3);
    else if (!waiting) keeper.show(this.joyful ? sad : this.held ? hug : cheer, 0.45);
    keeper.update(seconds);
    this.fall += 9.8 * seconds;
    keeper.position.y -= this.fall * seconds;
    const under = FLOOR - keeper.lowest();
    if (under > 0) {
      keeper.position.y += under;
      if (this.fall > 1.6) this.effects.burst({ ...keeper.place("pelvis"), y: 0.06 }, ["#5cc04a", "#8be07a", "#8a6a40"], 12, 1.6, 0.05);
      this.fall = 0;
    }
    if (!this.held) return;
    // Topu tuttuğu yerden, duruşunun elverdiği yere yumuşakça çeker.
    const pull = part(this.sinceResult / 0.35);
    this.ball.position.copy(this.grip).add(keeper.position).lerp(keeper.holding(BALL), pull * pull * (3 - 2 * pull));
    this.ball.position.y = Math.max(BALL, this.ball.position.y);
    keeper.grab(this.ball.position, BALL);
  }

  private poseKicker(seconds: number) {
    const { kicker, session } = this;
    const { phase } = session.status;
    const { spot } = session.kick;
    const [restX, restZ] = [spot - 0.78, SPOT + 0.55];
    const [ballX, ballZ] = [spot - 0.24, SPOT + 0.3];
    if (phase === "windup") {
      this.windup = Math.min(WINDUP_SECONDS, this.windup + seconds);
      const run = part(this.windup / (WINDUP_SECONDS - 0.08));
      kicker.position.set(restX + (ballX - restX) * run, 0, restZ + (ballZ - restZ) * run);
      kicker.rotation.y = Math.PI - 0.45 * (1 - run);
      if (this.windup < WINDUP_SECONDS - KICK_AT) kicker.play("jog", { fade: 0.08, speed: 1.5 });
      else kicker.act(kickMotion);
    } else if (phase === "ready" || phase === "aim") {
      kicker.position.set(restX, 0, restZ);
      kicker.rotation.y = Math.PI - 0.45;
      kicker.play("idle");
    } else {
      if (this.joyful) this.celebrate(seconds);
      else {
        // Sola giden topu kapatmasın diye vuruştan sonra kenara çekilir.
        if (this.sinceKick > 0.2) kicker.position.x += (spot - 1.35 - kicker.position.x) * Math.min(1, seconds * 6);
        if (this.sinceResult < 9 && this.sinceKick > 0.45) kicker.show(sad);
      }
    }
    kicker.update(seconds);
  }

  /** Golü atan öne koşar, bize dönüp sevinir; hedefi vurduysa dans eder. */
  private celebrate(seconds: number) {
    const { kicker } = this;
    const side = this.session.ball.x > 0 ? -1 : 1;
    const way = new Vector3(side * 0.8, 0, 4.6).sub(kicker.position.setY(0));
    const away = way.length();
    if (away > 0.15) {
      kicker.position.addScaledVector(way.normalize(), Math.min(away, seconds * 6.5));
      kicker.rotation.y = Math.atan2(way.x, way.z);
      return kicker.play("jog", { fade: 0.12, speed: 1.7 });
    }
    kicker.rotation.y += (Math.round(kicker.rotation.y / Math.PI / 2) * Math.PI * 2 - kicker.rotation.y) * Math.min(1, seconds * 12);
    if (this.dancing) return kicker.play("dance");
    const hop = this.calm ? 0 : Math.max(0, Math.sin(this.clock * 7));
    kicker.show(hop > 0 ? leap : cheer, 0.15);
    kicker.position.y = hop * 0.3;
  }

  private poseWall() {
    const { kick, status } = this.session;
    if (!kick.wall) return;
    const hop = status.phase === "flight" && !this.calm ? Math.sin(Math.min(1, this.sinceKick / 0.5) * Math.PI) * 0.12 : 0;
    this.wall.forEach((man, i) => man.position.set(this.session.wall + (i - (kick.wall!.count - 1) / 2) * MAN.wide, hop, SPOT - WALL_AWAY));
  }

  /** Hızlı topun arkasında kalan soluk kopyaları */
  private blur() {
    const fast = this.session.status.phase === "flight" && !this.calm;
    if (fast) this.path.unshift(this.ball.position.clone());
    else this.path.length = 0;
    this.path.length = Math.min(this.path.length, 6);
    this.ghosts.forEach((ghost, i) => {
      const at = this.path[(i + 1) * 2 - 1];
      ghost.visible = at !== undefined;
      if (at) ghost.position.copy(at);
    });
  }

  private shade() {
    const { ball, kicker, keeper, wall, shades } = this;
    shades.ball.under(ball.position.x, ball.position.z, ball.position.y - BALL);
    shades.kicker.under(kicker.position.x, kicker.position.z, kicker.position.y);
    const hip = keeper.place("pelvis");
    shades.keeper.under(hip.x, hip.z, Math.max(0, keeper.lowest() - FLOOR));
    wall.forEach((man, i) => {
      shades.wall[i].visible = man.visible;
      shades.wall[i].under(man.position.x, man.position.z, man.position.y);
    });
  }

  /** Nişan halkası ve topun izleyeceği yol */
  private showAim() {
    const shot = this.session.status.phase === "aim" ? this.aim() : null;
    this.marker.visible = this.dots.visible = shot !== null;
    if (!shot) return;
    this.marker.position.set(shot.x, shot.y, 0.05);
    // Goller arttıkça yolun yalnızca başı görünür.
    const help = helpAt(this.session.scored);
    this.marker.visible = help > 0.6;
    this.dots.count = Math.ceil(DOTS * help);
    const dummy = new Object3D();
    for (let i = 0; i < this.dots.count; i++) {
      const { x, y, z } = ballAt(this.session.kick.spot, shot, (i + 1) / (DOTS + 1));
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      this.dots.setMatrixAt(i, dummy.matrix);
    }
    this.dots.instanceMatrix.needsUpdate = true;
  }
}

export const createGame = (parent: HTMLElement, session: Session) => new PenaltyStage(parent, session).run();
