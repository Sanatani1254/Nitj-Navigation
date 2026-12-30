import type { Feature, Polygon, LineString } from "geojson";
import type { Graph, Point } from "../engine/router.ts";
import meta from "../../mapping/2026-12-30/metadata.json" with { type: "json" };
import inventory from "../../mapping/2026-12-30/campus_location_inventory.json" with { type: "json" };
import faculty from "../../mapping/2026-12-30/cse_faculty_offices.json" with { type: "json" };
import labels from "../../mapping/2026-12-30/osm_named_locations.json" with { type: "json" };
import network from "../../mapping/2026-12-30/candidate_routing_graph.json" with { type: "json" };
export { meta, inventory, faculty, labels, network };
export type Coord = [number, number];
export type Shape = Feature<
  Polygon | LineString,
  {
    osmId: string;
    kind: string;
    name?: string;
    building?: string;
    centroid?: Coord;
    productionEnabled?: boolean;
    routable?: boolean;
  }
> & { id: string };
const [west, south, east, north] = meta.boundsWGS84;
export const bounds: [Coord, Coord] = [
  [south, west],
  [north, east],
];
export const latLng = (p: { latitude: number; longitude: number }): Coord => [
  p.latitude,
  p.longitude,
];
export const inBounds = ([lat, lng]: Coord) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= south &&
  lat <= north &&
  lng >= west &&
  lng <= east;
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw Error("Invalid NITJ pack: " + field);
}
function unique(ids: string[], count: number) {
  check(
    ids.length === count &&
      new Set(ids).size === count &&
      ids.every((x) => typeof x === "string" && x.trim()),
    "missing or duplicate record",
  );
}
export function loadPack(raw: string, graph = network) {
  const data = JSON.parse(raw);
  check(
    data.type === "FeatureCollection" &&
      meta.geometryOrder === "longitude,latitude" &&
      inBounds(latLng(meta.mapCenter)),
    "geometry",
  );
  const features: Shape[] = data.features;
  unique(
    features.map((f) => f.id),
    171,
  );
  const byId = new Map(features.map((f) => [f.id, f]));
  for (const [kind, n] of Object.entries(meta.featureCounts))
    check(
      features.filter((f) => f.properties.kind === kind).length === n,
      kind,
    );
  for (const f of features) {
    const path = f.properties.kind === "candidate_walkway";
    check(
      f.id === f.properties.osmId &&
        f.type === "Feature" &&
        (path
          ? f.geometry.type === "LineString" &&
            f.properties.productionEnabled === false
          : f.geometry.type === "Polygon"),
      f.id,
    );
    if (f.properties.kind === "building")
      check(f.properties.routable === false, f.id);
    const lines =
      f.geometry.type === "Polygon"
        ? f.geometry.coordinates
        : [f.geometry.coordinates];
    for (const line of lines)
      check(
        line.length >= (path ? 2 : 4) &&
          line.every(([lng, lat]) => inBounds([lat, lng])),
        f.id,
      );
  }
  const boundary = byId.get(meta.campusBoundaryId);
  check(boundary?.properties.kind === "campus_boundary", "boundary");
  unique(
    labels.map((p) => p.id),
    meta.namedLocations,
  );
  for (const p of labels) {
    const b = byId.get(p.id)?.properties;
    check(
      b?.name === p.name &&
        b.centroid?.[0] === p.longitude &&
        b.centroid[1] === p.latitude &&
        p.coordinateType === "footprint_centroid_not_entrance",
      p.id,
    );
  }
  unique(
    inventory.map((p) => p.name),
    meta.inventoryLocations,
  );
  for (const p of inventory)
    check(
      p.source &&
        p.status &&
        p.latitude === null &&
        p.longitude === null &&
        p.entranceLatitude === null &&
        p.entranceLongitude === null,
      p.name,
    );
  unique(
    faculty.map((p) => p.profileUrl + p.publishedRoom),
    meta.publishedFacultyOfficeRecords,
  );
  for (const p of faculty)
    check(
      p.name &&
        p.publishedRoom &&
        p.profileUrl.startsWith("https://departments.nitj.ac.in/") &&
        p.floor === null &&
        p.destinationNodeId === null,
      p.name,
    );
  unique(
    graph.nodes.map((n) => n.id),
    meta.candidateGraphNodes,
  );
  unique(
    graph.edges.map((e) => e.id),
    meta.candidateGraphEdges,
  );
  check(graph.productionRoutingEnabled === false, "routing gate");
  const nodes: Record<string, Point> = Object.create(null);
  for (const p of graph.nodes) {
    check(inBounds(latLng(p)), p.id);
    nodes[p.id] = {
      id: p.id,
      name: p.id,
      x: p.longitude,
      y: p.latitude,
      kind: "osm",
    };
  }
  const segments = new Set<string>();
  const edges = graph.edges.map((e) => {
    const line = byId.get("way/" + e.osmWayId)?.geometry;
    const i = Number(e.id.split(":")[1]);
    check(
      line?.type === "LineString" &&
        e.id === e.osmWayId + ":" + i &&
        e.productionEnabled === false &&
        e.surveyStatus === "unverified" &&
        Number.isFinite(e.distanceMeters) &&
        e.distanceMeters > 0,
      e.id,
    );
    const index = line.coordinates.findIndex(
      ([x, y], k) =>
        nodes[e.from]?.x === x &&
        nodes[e.from].y === y &&
        nodes[e.to]?.x === line.coordinates[k + 1]?.[0] &&
        nodes[e.to]?.y === line.coordinates[k + 1]?.[1],
    );
    const key = e.osmWayId + ":" + index;
    check(index >= 0 && !segments.has(key), e.id);
    segments.add(key);
    return {
      ...e,
      productionEnabled: false,
      direction: undefined,
      meters: e.distanceMeters,
      seconds: Math.ceil(e.distanceMeters / 1.25),
      kind: e.highway,
      accessible: false,
    };
  });
  const candidate: Graph = { nodes, edges };
  return { features, byId, boundary, candidate };
}
export type Entry = {
  id: string;
  name: string;
  group: "Mapped" | "Inventory" | "Faculty";
  detail: string;
  source: string;
  notes: string;
  terms: string;
  coord?: Coord;
};
export const directory: Entry[] = [
  ...labels.map((p) => ({
    ...p,
    group: "Mapped" as const,
    detail: "OSM centroid · Entrance unknown",
    terms: p.category,
    coord: latLng(p),
  })),
  ...inventory.map((p, i) => ({
    ...p,
    id: "LOC-" + String(i + 1).padStart(3, "0"),
    group: "Inventory" as const,
    detail:
      (p.source.startsWith("https")
        ? "Official inventory"
        : "Reference label") + " · Survey pending",
    terms: p.aliases + " " + p.category,
  })),
  ...faculty.map((p, i) => ({
    ...p,
    id: "office-" + i,
    group: "Faculty" as const,
    detail:
      "Published office · " +
      [p.publishedRoom, p.publishedBuilding].filter(Boolean).join(" · "),
    terms: "CSE " + p.department,
    source: p.profileUrl,
  })),
];
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function similar(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a))
    return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
export function matches(item: Entry, query: string) {
  const text = [item.name, item.detail, item.terms].join(" ");
  return query
    .trim()
    .split(/\s+/)
    .map(normalize)
    .every(
      (q) =>
        normalize(text).includes(q) ||
        text.split(/\s+/).some((w) => similar(q, normalize(w))),
    );
}
