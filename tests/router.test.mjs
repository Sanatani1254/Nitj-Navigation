import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/data/demo.ts";
import { shortest, checkpoint } from "../src/engine/router.ts";
import { match, project } from "../src/engine/position.ts";
test("weighted shortest path and reverse", () => {
  const graph = {
    nodes: { a: {}, b: {}, c: {} },
    edges: [
      ["a", "c", 25],
      ["a", "b", 4],
      ["c", "b", 5],
    ].map(([from, to, meters]) => ({ from, to, meters, seconds: meters * 2 })),
  };
  assert.deepEqual(shortest(graph, "a", "c").path, ["a", "b", "c"]);
  assert.equal(shortest(graph, "c", "a").seconds, 18);
  assert.equal(shortest(graph, "a", "a").meters, 0);
  assert.equal(shortest(graph, "missing", "a"), null);
});
test("floor transitions and step-free alternative", () => {
  const path = shortest(demo, "h1", "204").path;
  assert.deepEqual(path.slice(-6), [
    "cs",
    "hall0",
    "stairs0",
    "stairs1",
    "hall1",
    "204",
  ]);
  assert.deepEqual(shortest(demo, "204", "h1").path, path.reverse());
  assert.ok(shortest(demo, "h1", "204", true).path.includes("lift1"));
});
test("closed lift blocks step-free routes", () => {
  const graph = {
    ...demo,
    edges: demo.edges.map((e) => ({ ...e, closed: e.kind === "lift" })),
  };
  assert.equal(shortest(graph, "cs", "204", true), null);
  assert.ok(shortest(graph, "cs", "204"));
});
test("codes are unique, case insensitive and reject unknown values", () => {
  for (const n of Object.values(demo.nodes))
    if (n.code) assert.equal(checkpoint(demo, n.code), n);
  assert.equal(checkpoint(demo, " cs-101 ").id, "stairs1");
  for (const value of ["", "CS-201", "invalid"])
    assert.equal(checkpoint(demo, value), undefined);
});
test("every place is reachable", () => {
  for (const place of demo.places)
    assert.ok(shortest(demo, "h1", place.target, true));
});
test("location bounds and accuracy", () => {
  assert.equal(
    match(demo, project({ latitude: 0, longitude: 0, accuracy: 5 })),
    "610-395",
  );
  assert.equal(match(demo, [610, 395, 100]), undefined);
  assert.equal(match(demo, [4000, 2000, 4]), undefined);
});
