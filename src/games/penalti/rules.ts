/** Kale z = 0'dadır, top SPOT kadar uzaktan vurulur. Ölçüler metredir; kale oyuncağa benzesin diye biraz dar ve yüksektir. */
export const GOAL = { wide: 6.4, tall: 2.8, post: 0.1 };
export const SPOT = 9;
export const BALL = 0.18;
export const HEARTS = 3;
/** Barajın topa uzaklığı ve bir oyuncusunun ölçüsü */
export const WALL_AWAY = 3.2;
export const MAN = { wide: 0.6, tall: 1.6 };
/** Kaleci çizginin bu kadar önünde durur. */
export const LINE = 0.4;
/** Falsolu topun yana açılması */
const BEND = 1.9;
const KEEPER_REACH = 2.6;
/** Eldivenin ve gövdenin topa değme uzaklığı */
const GRAB = 0.46;

export const GOAL_POINTS = 10;
export const BULLSEYE_POINTS = 10;
export const MAX_STREAK_BONUS = 10;
/** Bu kadar golde bir altın top gelir; gol olursa eksik can dolar. */
const GOLDEN_EVERY = 10;

export type Spot = { x: number; y: number };
/** curve -1 ile 1, power 0 ile 1 arasındadır. */
export type Shot = Spot & { curve: number; power: number };
type Keeper = { reaction: number; speed: number; /** Falsoyu ne kadar okuduğu */ read: number; sway: number; pace: number; /** Bir yana atlar gibi yapmasının büyüklüğü */ feint: number };
type Wall = { x: number; count: number; sway: number };
export type Kick = { spot: number; keeper: Keeper; wall: Wall | null; target: (Spot & { r: number; /** Hedefin gezindiği uzaklık */ roam: number }) | null; golden: boolean };
export type Outcome = "goal" | "save" | "post" | "out" | "wall";

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Sıradaki atış. Goller arttıkça kaleci hızlanır, top yana kayar, baraj gelir. */
export function createKick(random: () => number, goals: number): Kick {
  const hard = 1 - Math.exp(-goals / 16);
  const spot = goals < 4 ? 0 : (random() * 2 - 1) * 2.4;
  const walled = goals >= 7 && random() < 0.6;
  const side = random() < 0.5 ? -1 : 1;
  return {
    spot,
    keeper: {
      reaction: 0.31 - 0.12 * hard,
      speed: 3.9 + 1.6 * hard,
      read: 0.15 + 0.45 * hard,
      sway: goals < 2 ? 0 : 0.35 + 0.85 * hard,
      pace: 1.1 + 1.3 * hard,
      feint: goals < 6 ? 0 : 0.3 + 0.35 * hard,
    },
    wall: walled ? { x: spot * 0.65 + side * (0.3 + random() * 0.6), count: goals < 18 ? 2 : 3, sway: goals < 14 ? 0 : 0.5 } : null,
    target: goals < 2 || random() < 0.6 ? { x: (random() < 0.5 ? -1 : 1) * (2 + random() * 0.6), y: random() < 0.5 ? 0.65 : 2.05, r: 0.5 - 0.14 * hard, roam: goals < 10 ? 0 : 0.45 } : null,
    golden: goals % GOLDEN_EVERY === GOLDEN_EVERY - 1,
  };
}

/** Nişan yardımı: 1 bütün yolu ve halkayı gösterir, goller arttıkça yalnızca topun ilk yönü kalır. */
export const helpAt = (goals: number) => Math.max(0.25, Math.min(1, 1 - (goals - 2) * 0.15));

/** Çok sert vurulan top nişandan şaşar; en sert vuruşta en çok bu kadar metre. */
const STRAY = 0.55;
const CALM_POWER = 0.7;
export function stray(shot: Shot, random: () => number): Shot {
  const wild = (Math.max(0, shot.power - CALM_POWER) / (1 - CALM_POWER)) * STRAY;
  return { ...shot, x: shot.x + (random() * 2 - 1) * wild, y: Math.max(BALL, shot.y + (random() * 2 - 1) * wild * 0.7) };
}

export function targetAt({ target }: Kick, clock: number): Spot | null {
  if (!target) return null;
  return { x: target.x - Math.sign(target.x) * (0.5 + 0.5 * Math.sin(clock * 1.4)) * target.roam, y: target.y + Math.cos(clock * 1.1) * target.roam * 0.4 };
}

/** Topun havada kalma süresi */
export const flightSeconds = ({ power }: Shot) => 0.98 - 0.34 * power;

/** Topun t anındaki yeri; t = 0 vuruş, t = 1 kale çizgisidir. */
export function ballAt(spot: number, shot: Shot, t: number) {
  const bow = 4 * t * (1 - t);
  return {
    x: spot + (shot.x - spot) * t + shot.curve * BEND * bow,
    y: BALL + (Math.max(BALL, shot.y) - BALL) * t + (0.75 - 0.5 * shot.power) * bow,
    z: SPOT * (1 - t),
  };
}

/** Kaleci vuruştan önce iki direk arasında gidip gelir, arada bir yana atlar gibi yapıp döner. */
export function keeperX({ spot, keeper }: Kick, clock: number) {
  const feint = Math.sin(clock * 2.3) * Math.max(0, Math.sin(clock * 0.9)) ** 6 * keeper.feint;
  return spot * 0.12 + Math.sin(clock * keeper.pace) * keeper.sway + feint;
}
export const wallX = (wall: Wall, clock: number) => wall.x + Math.sin(clock * 1.3) * wall.sway;

/** Kalecinin gideceğini sandığı yer; falsolu top onu yanıltır. */
export function guess({ keeper }: Kick, shot: Shot): Spot {
  return { x: clamp(shot.x + shot.curve * BEND * (1 - keeper.read), -GOAL.wide / 2, GOAL.wide / 2), y: clamp(shot.y, 0.35, 2.5) };
}

/** Vuruştan `seconds` sonra eldivenlerin yeri */
export function gloves(kick: Kick, from: number, shot: Shot, seconds: number): Spot {
  const rest = { x: from, y: 1.1 };
  const aim = guess(kick, shot);
  const away = Math.hypot(aim.x - rest.x, aim.y - rest.y);
  const gone = Math.min(away, KEEPER_REACH, Math.max(0, seconds - kick.keeper.reaction) * kick.keeper.speed);
  const part = away === 0 ? 0 : gone / away;
  return { x: rest.x + (aim.x - rest.x) * part, y: rest.y + (aim.y - rest.y) * part };
}

/** Top, kalecinin ayağından eldivenine uzanan gövdesine değiyor mu? */
export function touchesKeeper(ball: Spot, from: number, hands: Spot) {
  const foot = { x: from + (hands.x - from) * 0.2, y: 0.3 };
  const [dx, dy] = [hands.x - foot.x, hands.y - foot.y];
  const along = clamp(((ball.x - foot.x) * dx + (ball.y - foot.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(ball.x - foot.x - dx * along, ball.y - foot.y - dy * along) < GRAB;
}

export const touchesWall = (ball: Spot, x: number, count: number) =>
  ball.y < MAN.tall + BALL * 0.6 && Math.abs(ball.x - x) < (count * MAN.wide) / 2 + BALL * 0.6;

/** Kale çizgisindeki top: içeride, direkte veya dışarıda */
export function atGoal({ x, y }: Spot): "goal" | "post" | "out" {
  const [side, top] = [Math.abs(x) - GOAL.wide / 2, y - GOAL.tall];
  if (side < -BALL * 0.7 && top < -BALL * 0.7) return "goal";
  return side < BALL * 0.8 && top < BALL * 0.8 ? "post" : "out";
}
