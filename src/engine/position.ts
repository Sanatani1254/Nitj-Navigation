import type { Graph } from "./router.ts";
// Synthetic test origin (0°, 0°). Replace with a surveyed projection.
export function project({
  longitude,
  latitude,
  accuracy,
}: GeolocationCoordinates): [number, number, number] {
  return [
    610 + (longitude * 111320) / 0.55,
    395 - (latitude * 111320) / 0.55,
    accuracy,
  ];
}
export function match(
  graph: Graph,
  [x, y, accuracy]: [number, number, number],
) {
  if (accuracy > 30) return;
  let best = 35,
    result;
  for (const n of Object.values(graph.nodes)) {
    if (n.level !== undefined) continue;
    const d = Math.hypot(x - n.x, y - n.y) * 0.55;
    if (d < best) {
      best = d;
      result = n.id;
    }
  }
  return result;
}
