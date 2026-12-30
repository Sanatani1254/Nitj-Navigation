export type Point = {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: string;
  level?: number;
  code?: string;
};
export type Edge = {
  from: string;
  to: string;
  meters: number;
  seconds: number;
  kind: string;
  accessible: boolean;
  closed?: boolean;
  productionEnabled?: boolean;
  direction?: "both" | "forward" | "reverse";
};
export type Graph = { nodes: Record<string, Point>; edges: Edge[] };
export function checkpoint(graph: Graph, input: string) {
  return Object.values(graph.nodes).find(
    (p) => p.code && p.code === input.trim().toUpperCase(),
  );
}
export function shortest(
  graph: Graph,
  start: string,
  end: string,
  accessible = false,
) {
  const queue = new Set(Object.keys(graph.nodes));
  if (!queue.has(start) || !queue.has(end)) return null;
  const distance = new Map([[start, 0]]);
  const prev = new Map<string, [string, Edge]>();
  const cost = (id: string) => distance.get(id) ?? Infinity;
  while (queue.size) {
    let best = "";
    for (const id of queue) if (cost(id) < cost(best)) best = id;
    if (!best) return null;
    if (best === end) break;
    queue.delete(best);
    for (const e of graph.edges) {
      if (
        e.productionEnabled === false ||
        e.closed ||
        (accessible && (!e.accessible || e.kind === "stairs"))
      )
        continue;
      const next =
        e.from === best && e.direction !== "reverse"
          ? e.to
          : e.to === best && e.direction !== "forward"
            ? e.from
            : "";
      if (queue.has(next) && cost(best) + e.meters < cost(next)) {
        distance.set(next, cost(best) + e.meters);
        prev.set(next, [best, e]);
      }
    }
  }
  const path = [end],
    links: Edge[] = [];
  while (path[0] !== start) {
    const [id, edge] = prev.get(path[0])!;
    path.unshift(id);
    links.unshift(edge);
  }
  return {
    path,
    links,
    meters: cost(end),
    seconds: links.reduce((n, e) => n + e.seconds, 0),
  };
}
