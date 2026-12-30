import { BoxGeometry, Matrix4, Vector3, type BufferGeometry } from "three";
import { dyed } from "../stage3d/models";
import type { ModelName } from "../stage3d/props/catalog";
import type { Models } from "../stage3d/props/load";
import { createFlower, createTree, joined } from "../stage3d/props/plants";
import { DEEP, TALL, WIDE, type RoomName } from "./rules";

type Item = [name: ModelName | "tree" | "flower", x: number, z: number, turn?: number, y?: number, scale?: number];
type Plan = { wall: string; side: string; floor: string; trim: string; /** Arka duvardaki pencerelerin yeri */ windows: readonly number[]; items: readonly Item[] };

const Q = Math.PI / 2;
/** Döşeme ve duvar kalınlığı */
const SLAB = 0.17;
const SIDE = 0.13;

const PLANS: Record<RoomName, Plan> = {
  bedroom: { wall: "#a98bff", side: "#8f6cf0", floor: "#d9a066", trim: "#7a4fe0", windows: [1.05], items: [["bigBed", -0.75, -0.3], ["cabinet", 1.15, -0.9, 0, 0, 0.85], ["pillow", 0.75, 0.75, 0.5], ["bluePillow", 1.3, 0.6, -0.4], ["smallCactus", -1.6, 1]] },
  living: { wall: "#ffc95e", side: "#f5ab36", floor: "#c98a56", trim: "#ef8a1d", windows: [-0.8, 1.25], items: [["rug", -0.4, 0.35], ["couch", -0.7, -0.72], ["lowTable", -0.65, 0.5, 0, 0.05, 0.85], ["floorLamp", 0.65, -0.85], ["armchair", 1.25, 0, -Q + 0.25], ["books", -0.65, 0.5, 0.3, 0.3, 0.8]] },
  kitchen: { wall: "#7fe0c6", side: "#54c9ab", floor: "#f1e3c8", trim: "#1fa98a", windows: [1.05], items: [["fridge", -1.2, -0.55], ["oven", 0.05, -0.52], ["pot", 0.05, -0.5, 0.3, 1.2], ["cabinet", 1.2, -0.92, 0, 0, 0.85], ["cafeTable", 1.1, 0.55], ["stool", 0.3, 0.75], ["tomato", -0.55, 0.85], ["carrot", -1.05, 0.95, 0, 0, 0.8]] },
  cafe: { wall: "#ff9c88", side: "#f2765f", floor: "#8d5a3c", trim: "#e0503a", windows: [-1, 0.9], items: [["cafeTable", -0.95, 0.05], ["cafeTable", 0.95, 0.05], ["cafeChair", -1.62, 0.1, Q], ["cafeChair", -0.25, 0.1, -Q], ["cafeChair", 0.28, 0.1, Q], ["cafeChair", 1.62, 0.1, -Q], ["bush", -1.6, -0.95], ["bush", 1.6, -0.95], ["burger", -0.95, 0.95], ["stew", 0.95, 0.95]] },
  market: { wall: "#8fd0ff", side: "#5fb2f2", floor: "#e6c98e", trim: "#2f86dc", windows: [0], items: [["crateTomato", -1.2, 0.45], ["crateLettuce", 0, 0.45], ["crateCarrot", 1.2, 0.45], ["crateBun", -1.2, -0.75], ["jar", -0.3, -0.9], ["pickles", 0.05, -0.9], ["ketchup", 0.35, -0.9], ["mustard", 0.6, -0.9], ["crateCheese", 1.2, -0.75]] },
  garage: { wall: "#b9c4dc", side: "#94a2c4", floor: "#76809a", trim: "#4a5680", windows: [-1.1], items: [["taxi", -0.35, 0.15, Q, 0, 1.12], ["boxBig", 1.4, -0.75, 0.2, 0, 1.2], ["boxSmall", 1.4, -0.75, 0.6, 0.42, 1.2], ["boxSmall", 1, -0.85, 0.1, 0, 1.2], ["hydrant", 1.55, 0.7], ["dumpster", 0.2, -0.98, 0, 0, 0.8]] },
  garden: { wall: "#a9e887", side: "#7fd05c", floor: "#5fb548", trim: "#3a9a45", windows: [-0.4, 0.75], items: [["tree", -1.35, -0.5, 0, 0, 0.74], ["tree", 1.4, -0.55, 1, 0, 0.7], ["bench", 0, -0.55, 0, 0, 1.4], ["bush", -0.75, -0.95], ["cactus", 0.75, 0.6], ["flower", -1.4, 0.7], ["flower", -1.05, 0.95, 0, 0, 0.9], ["flower", -0.7, 0.7], ["flower", 0, 0.9], ["lettuce", 0.2, 0.45], ["flower", 1.45, 0.8]] },
  library: { wall: "#ff9fcb", side: "#f277af", floor: "#b9774e", trim: "#d8488c", windows: [0.95], items: [["cabinet", -1.2, -0.92, 0, 0, 0.9], ["books", -0.1, -0.95], ["books", -0.1, -0.95, 0.1, 0.3], ["books", -0.1, -0.95, -0.1, 0.6], ["books", 0.45, -0.95], ["books", 0.45, -0.95, 0.15, 0.3], ["armchair", 1.2, -0.25, -0.6], ["floorLamp", -1.55, 0.35], ["rug", 0, 0.65, 0, 0, 0.85], ["bluePillow", -0.4, 0.6, 0.4, 0.05], ["cactus", 1.55, 0.95, 0, 0, 0.8]] },
};

const box = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) => dyed(new BoxGeometry(w, h, d).translate(x, y, z), color);

/** Önü açık odaların her biri eşyasıyla birlikte tek şekildir; tabanı 0, ortası x = 0'dır. */
export function createRooms(models: Models) {
  const drawn = { tree: createTree(), flower: createFlower("#ff5f9e") };
  const rooms = new Map<RoomName, BufferGeometry>();
  for (const [name, { wall, side, floor, trim, windows, items }] of Object.entries(PLANS) as [RoomName, Plan][]) {
    const inside = TALL - SLAB * 2;
    const back = -DEEP / 2 + SIDE / 2;
    const parts = [
      box(trim, WIDE + 0.12, SLAB, DEEP + 0.12, 0, SLAB / 2, 0),
      box(floor, WIDE - SIDE * 2, 0.02, DEEP - SIDE, 0, SLAB + 0.005, 0.02),
      box("#fff6e6", WIDE + 0.02, SLAB, DEEP + 0.02, 0, TALL - SLAB / 2, 0),
      box(wall, WIDE, inside, SIDE, 0, TALL / 2, back),
      ...[-1, 1].map((edge) => box(side, SIDE, inside, DEEP, edge * (WIDE - SIDE) / 2, TALL / 2, 0)),
      // Yan duvarların dışında da pencere vardır.
      ...[-1, 1].flatMap((edge) => [box("#ffffff", 0.05, 0.9, 1, edge * (WIDE / 2 + 0.01), 1.12, 0), box("#8fd8ff", 0.06, 0.72, 0.82, edge * (WIDE / 2 + 0.02), 1.12, 0)]),
      ...windows.flatMap((x) => [box("#ffffff", 0.82, 0.74, 0.04, x, 1.38, back + SIDE / 2), box("#bdeaff", 0.68, 0.6, 0.05, x, 1.38, back + SIDE / 2 + 0.005), box("#ffffff", 0.05, 0.6, 0.06, x, 1.38, back + SIDE / 2 + 0.01)]),
    ];
    for (const [model, x, z, turn = 0, y = 0, scale = 1] of items) {
      const shape = model === "tree" || model === "flower" ? drawn[model] : models.get(model)!;
      parts.push(shape.clone().applyMatrix4(new Matrix4().makeRotationY(turn).scale(new Vector3(scale, scale, scale)).setPosition(x, SLAB + 0.015 + y, z)));
    }
    rooms.set(name, joined(parts));
  }
  Object.values(drawn).forEach((shape) => shape.dispose());
  return rooms;
}
