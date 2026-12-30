import { openDB } from "idb";
import { meta, type Coord, network, latLng } from "./pack.ts";
import type { Graph, Edge } from "../engine/router.ts";
export const localDesk =
  import.meta.env?.DEV &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
export type Review = {
  id: string;
  source: string;
  verifier: string;
  lastVerifiedDate: string;
  status: "verified" | "pending";
  notes: string;
};
export type Access = {
  access: string;
  surface: string;
  slope: string;
  barriers: string;
  closed: boolean;
  walkable: boolean;
  direction: "forward" | "reverse" | "both";
  accessible: boolean;
};
export type Segment = Review & Access & { kind: "segment" };
export type Building = Review & {
  kind: "building";
  name: string;
  link: string;
};
export type Entrance = Review &
  Access & {
    kind: "entrance";
    building: string;
    coord: Coord;
    accuracy: number;
    code: string;
    active: boolean;
    trace: Coord[];
    node: string;
    indoorNode: string;
  };
export type Media = Review & {
  kind: "plan" | "photo";
  building: string;
  file: string;
  filename: string;
  level: string;
  scale?: number;
  from: string;
  to: string;
};
export type RecordItem = Segment | Building | Entrance | Media;
export type Survey = RecordItem[];
export function latest(log: Survey) {
  return [...new Map(log.map((r) => [r.id, r])).values()];
}
export function eligible(e: Segment | Entrance) {
  return (
    e.status === "verified" &&
    e.access === "public" &&
    e.walkable &&
    !e.closed &&
    e.barriers === "clear"
  );
}
export const nodeCoords = new Map(network.nodes.map((n) => [n.id, latLng(n)]));
export function previewGraph(graph: Graph, records: Survey): Graph {
  const reviews = new Map(
    records
      .filter((r): r is Segment => r.kind === "segment")
      .map((r) => [r.id, r]),
  );
  const nodes = { ...graph.nodes };
  const edges: Edge[] = graph.edges.flatMap((edge, index) => {
    const raw = network.edges[index],
      review = reviews.get(raw.id);
    if (
      !review ||
      !eligible(review) ||
      !["service", "residential", "footway", "path"].includes(raw.highway) ||
      raw.access ||
      raw.foot
    )
      return [];
    return [
      {
        ...edge,
        productionEnabled: undefined,
        direction: review.direction,
        accessible: review.accessible,
      },
    ];
  });
  // Only explicitly traced, independently reviewed entrance approaches are eligible.
  for (const r of records) {
    if (
      r.kind !== "entrance" ||
      !eligible(r) ||
      !r.active ||
      !nodeCoords.has(r.node) ||
      !records.some(
        (b) =>
          b.kind === "building" &&
          b.id === r.building &&
          b.status === "verified",
      )
    )
      continue;
    const points = [r.coord, ...r.trace, nodeCoords.get(r.node)!];
    let from = r.id;
    for (let i = 0; i < points.length - 1; i++) {
      const [y, x] = points[i],
        [lat, lon] = points[i + 1];
      const to = i === points.length - 2 ? r.node : r.id + "/" + (i + 1);
      nodes[from] = {
        id: from,
        name: r.code,
        x,
        y,
        kind: i ? "bend" : "entrance",
      };
      const rad = Math.PI / 180;
      const meters =
        12742000 *
        Math.asin(
          Math.sqrt(
            Math.sin(((lat - y) * rad) / 2) ** 2 +
              Math.cos(y * rad) *
                Math.cos(lat * rad) *
                Math.sin(((lon - x) * rad) / 2) ** 2,
          ),
        );
      if (meters > 0)
        edges.push({
          from,
          to,
          meters,
          seconds: Math.ceil(meters / 1.25),
          kind: "survey",
          accessible: r.accessible,
          direction: r.direction,
        });
      from = to;
    }
  }
  return { nodes, edges };
}
const openSurvey = () =>
  openDB("nitj-survey-" + meta.asOf, 1, {
    upgrade(database) {
      database.createObjectStore("log", { autoIncrement: true });
    },
  });
let connection: ReturnType<typeof openSurvey> | undefined;
function db() {
  return (connection ??= openSurvey());
}
export async function readLog(): Promise<Survey> {
  if (!localDesk) return [];
  return (await db()).getAll("log");
}
export async function append(item: RecordItem) {
  if (!localDesk) throw Error("Local workspace only");
  const tx = (await db()).transaction("log", "readwrite");
  const log: Survey = await tx.store.getAll();
  if (
    item.kind === "entrance" &&
    log.some(
      (r) =>
        r.kind === "entrance" &&
        r.code === item.code &&
        r.building !== item.building,
    )
  )
    throw Error("Code already reserved.");
  if (
    item.kind === "building" &&
    item.link &&
    latest(log).some(
      (r) => r.kind === "building" && r.link === item.link && r.id !== item.id,
    )
  )
    throw Error("Inventory record already linked.");
  const next = [...log, item];
  await tx.store.add(item);
  await tx.done;
  return next;
}
