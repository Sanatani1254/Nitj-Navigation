import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  loadPack,
  network,
  meta,
  directory,
  matches,
  labels,
  latLng,
  inBounds,
} from "../src/data/pack.ts";
import { previewGraph } from "../src/data/survey.ts";
import { shortest } from "../src/engine/router.ts";
const raw = readFileSync("mapping/2026-12-30/campus_osm.geojson", "utf8");
const { features, candidate, boundary } = loadPack(raw);
test("GeoJSON retains original coordinates and all shapes", () => {
  assert.deepEqual(features, JSON.parse(raw).features);
  assert.equal(boundary.id, "way/122592617");
  assert.deepEqual(latLng(meta.mapCenter), [31.39578, 75.53529]);
  assert.ok(
    labels.every((l) => inBounds(latLng(l)) && !inBounds(latLng(l).reverse())),
  );
  assert.equal(
    features
      .filter((f) => f.geometry.type === "LineString")
      .reduce((total, f) => total + f.geometry.coordinates.length - 1, 0),
    371,
  );
});
test("missing and duplicate records, broken endpoints and enabled edges fail import", () => {
  const source = JSON.parse(raw);
  source.features.pop();
  assert.throws(() => loadPack(JSON.stringify(source)));
  for (const change of [
    (g) => g.nodes.pop(),
    (g) => (g.edges[0].to = "missing"),
    (g) => (g.edges[0].productionEnabled = true),
    (g) => (g.nodes[0].id = g.nodes[1].id),
  ]) {
    const graph = structuredClone(network);
    change(graph);
    assert.throws(() => loadPack(raw, graph));
  }
});
test("separate provenance and fuzzy labels", () => {
  assert.equal(directory.length, 86);
  assert.equal(new Set(directory.map((d) => d.id)).size, 86);
  assert.equal(directory.filter((d) => d.coord).length, 11);
  assert.equal(directory.filter((d) => matches(d, "Sangla")).length, 2);
  assert.equal(directory.filter((d) => matches(d, "CS206")).length, 1);
  assert.equal(
    directory.filter((d) => d.name === "Central Seminar Hall").length,
    2,
  );
});
test("every candidate edge is disabled and preserves the source weight", () => {
  assert.equal(Object.keys(candidate.nodes).length, 339);
  assert.equal(candidate.edges.length, 371);
  for (const [i, e] of candidate.edges.entries()) {
    assert.equal(e.meters, network.edges[i].distanceMeters);
    assert.equal(e.productionEnabled, false);
    assert.equal(shortest(candidate, e.from, e.to), null);
  }
});
test("preview uses reviewed consecutive geometry and respects closures and direction", () => {
  const [a, b] = network.edges;
  const review = {
    kind: "segment",
    status: "verified",
    walkable: true,
    barriers: "clear",
    access: "public",
    direction: "forward",
  };
  const log = [
    { ...review, id: a.id },
    { ...review, id: b.id },
  ];
  const graph = previewGraph(candidate, log);
  assert.deepEqual(shortest(graph, a.from, b.to).path, [a.from, a.to, b.to]);
  assert.equal(shortest(graph, b.to, a.from), null);
  assert.equal(shortest(graph, a.from, b.to, true), null);
  for (const change of [
    { closed: true },
    { access: "restricted" },
    { walkable: false },
    { status: "pending" },
    { barriers: "blocked" },
  ]) {
    assert.equal(
      shortest(
        previewGraph(candidate, [log[0], { ...log[1], ...change }]),
        a.from,
        b.to,
      ),
      null,
    );
  }
  assert.equal(shortest(candidate, a.from, b.to), null);
});
