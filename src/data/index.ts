import { demo } from "./demo";
export type { Place } from "./demo";
export const campus = demo;
export const { nodes, places, sites } = campus;
export const floorName = (level: number) =>
  level ? "First floor" : "Ground floor";
