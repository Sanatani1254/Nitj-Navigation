# CampusNav NITJ implementation plan

## Pilot milestone
1. Define a typed campus snapshot and seed fictional directory, local map coordinates, QR aliases and explicit walking links. Keep one building open for two-floor testing. Other buildings terminate at the entrance.
2. Prove distance-based routing, both directions, with closed paths, disconnected nodes, stairs and lift alternatives. Verify every mapped destination can be reached.
3. Build a responsive Leaflet explorer, directory and destination details. Use a bundled schematic overlay and separate SVG floor drawings. Keep controls operable without GPS or camera.
4. Connect manual origins, bounded GPS matching and checkpoint scans to one route state. Require confirmation at the entrance, vertical links and destination. Test QR deep links in a new tab.
5. Exercise mobile and desktop in Chrome, test the hosted build locally, document data provenance and outstanding field checks.

## After pilot
- Secure campus approval. Survey path centerlines, entrances, coordinate control points and floor connectors. Trace authorized plans and photograph each decision point in both directions. Obtain departmental sign-off on public allocations. Walk all routes before publishing.
- Add a Firestore adapter and Auth dashboard, validate referential integrity, preview changes and publish immutable releases. Test rules in the emulator with anonymous, student and admin identities. Measure read quotas before rollout.
- Test accessibility with wheelchair users, add localized voice prompts and scoped offline caching. Test install and updates on Android and iOS. Collect opt-in issue reports without location histories.
- Evaluate beacons, AR and other campuses only after measuring pilot completion and wrong-turn rates.

## 2026-12-30 · NITJ import and survey pilot
1. Preserve the source pack unchanged, including attribution and independent inventory. Validate IDs, coordinates, null fields, counts and every consecutive edge against geometry.
2. Load the real directory and Leaflet layers by default. Isolate all synthetic data and navigation behind an explicit demo link.
3. Adapt the candidate graph to Dijkstra with a hard production gate. Keep display pins distinct from checkpoints. Support local review of edge eligibility and traced entrance connections without publishing routes.
4. Provide a local development survey desk with versioned, exportable device storage for footprint identity, approved media, entrance codes and path reviews. Keep shared writes disabled.
5. Verify source fidelity, routing denial, search, mobile layouts, QR and GPS behavior, and retain the two-floor demo regression suite. Document field work and release requirements.
