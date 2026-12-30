import type { Point, Edge } from "../engine/router.ts";
const nodes: Record<string, Point> = {},
  edges: Edge[] = [];
function point(
  id: string,
  name: string,
  x: number,
  y: number,
  kind: string,
  code?: string,
  level?: number,
) {
  nodes[id] = { id, name, x, y, kind, level, code };
}
function link(from: string, to: string, kind = "walk", length?: number) {
  const a = nodes[from],
    b = nodes[to];
  const meters =
    length ??
    Math.round(
      Math.hypot(a.x - b.x, a.y - b.y) * (kind === "walk" ? 0.55 : 0.1),
    );
  edges.push({
    from,
    to,
    kind,
    meters,
    seconds:
      kind === "lift"
        ? 55
        : Math.ceil(meters / (kind === "stairs" ? 0.5 : 1.25)),
    accessible: kind !== "stairs",
  });
}
function chain(...ids: string[]) {
  ids.slice(1).forEach((id, i) => link(ids[i], id));
}
const sites = [
  ["cs", "Computer Science", "Academic building", 480, 345, "CS-001"],
  ["lib", "Central Library", "Library", 770, 345, "LIB-001"],
  ["h1", "Hostel 1", "Boys’ hostel", 210, 300, "H1-001"],
  ["admin", "Admin Block", "Administration", 480, 595, "AD-001"],
  ["sport", "Sports Complex", "Sports & recreation", 790, 595, "SP-001"],
  ["food", "Campus Café", "Food & dining", 375, 120, "CF-001"],
  ["ee", "Electronics", "Academic building", 805, 120, "EC-001"],
  ["gate", "Main Gate", "Entrance", 610, 760, "MG-001"],
  ["h2", "Hostel 2", "Boys’ hostel", 210, 540, "H2-001"],
  ["health", "Health Centre", "Medical services", 985, 465, "HC-001"],
] as const;
export type Place = {
  id: string;
  name: string;
  detail: string;
  target: string;
  category: string;
};
const places: Place[] = sites.map(([id, name, detail, x, y, code]) => {
  point(
    id,
    name,
    x,
    y,
    id.startsWith("h") && id !== "health" ? "hostel" : "entrance",
    code,
  );
  return { id, name, detail, target: id, category: "Places" };
});
for (const x of [285, 610, 915])
  for (const y of [160, 395, 650])
    point(x + "-" + y, "Path junction", x, y, "intersection");
for (const [id, x, y] of [
  ["a", 375, 160],
  ["b", 805, 160],
  ["c", 480, 395],
  ["d", 770, 395],
  ["e", 480, 650],
  ["f", 790, 650],
  ["g", 285, 300],
  ["h", 285, 540],
  ["i", 915, 465],
] as const)
  point(id, "Path junction", x, y, "intersection");
chain("285-160", "a", "610-160", "b", "915-160");
chain("285-395", "c", "610-395", "d", "915-395");
chain("285-650", "e", "610-650", "f", "915-650");
chain("285-160", "g", "285-395", "h", "285-650");
chain("610-160", "610-395", "610-650", "gate");
chain("915-160", "915-395", "i", "915-650");
["food", "ee", "cs", "lib", "admin", "sport", "h1", "h2", "health"].forEach(
  (id, i) => link("abcdefghi"[i], id),
);
for (const level of [0, 1]) {
  const add = (
    key: string,
    name: string,
    x: number,
    y: number,
    kind: string,
    code: string,
  ) => point(key + level, name, x, y, kind, "CS-" + level + code, level);
  add("stairs", "Staircase", 80, 200, "stairs", level ? "01" : "04");
  add("hall", "Central corridor", 300, 200, "corridor", "02");
  add("lift", "Lift", 520, 200, "lift", "03");
  link("stairs" + level, "hall" + level, "corridor");
  link("lift" + level, "hall" + level, "corridor");
  for (const [suffix, x, join] of [
    ["01", 80, "stairs"],
    ["04", 300, "hall"],
    ["06", 520, "lift"],
  ] as const) {
    const id = level + 1 + suffix;
    point(id, "Room " + id, x, 130, "room", "RM-" + id, level);
    link(join + level, id, "corridor");
    places.push({
      id,
      name: "Room " + id,
      detail:
        (suffix === "01"
          ? "Computer lab"
          : suffix === "04"
            ? "Faculty office"
            : "Classroom") + " · CS Building",
      target: id,
      category: "Rooms",
    });
  }
}
link("cs", "hall0", "corridor", 10);
link("stairs0", "stairs1", "stairs", 9);
link("lift0", "lift1", "lift", 12);
["Aarav Mehta", "Ananya Rao", "Kabir Shah", "Isha Sen"].forEach((name, i) => {
  const target = ["204", "104", "201", "206"][i];
  places.push({
    id: "p" + i,
    name: "Prof. " + name,
    detail: "Computer Science · Room " + target,
    target,
    category: "Faculty",
  });
});
export const demo = {
  nodes,
  edges,
  places,
  sites,
  entry: "cs",
  photo: "/corridor.jpg",
};
