import type { Picture } from "../boyama/pictures.ts";
import { heroes } from "../heroes.ts";

export const album: Picture[] = heroes.map(({ name, scene, parts, ink }) => ({ name, regions: [...scene, ...parts].map(({ d }) => d), ink }));
