# Codex implementation task — replace synthetic CampusNav geography with real outdoor map data

You are working on the existing CampusNav NITJ React/Vite/TypeScript website. Read the attached mapping pack and inspect the current repository before changing it. Preserve working search, map, navigation and indoor-checkpoint functionality. Do not create a native mobile app, paid maps dependency or duplicate project.

## 1. Map data import
- Copy these data files into an appropriate data assets folder. Add schema validation, typed data access, version tracking and a clear distinction between actual OSM-derived map geometry, independently sourced survey inventory, and demo records.
- Center the map at [31.39578, 75.53529] using Leaflet's [latitude, longitude] arrays. Use bounds from metadata.json, converting GeoJSON [longitude, latitude] correctly. Fit the viewport to the actual campus polygon (way/122592617).
- Render campus_osm.geojson as distinct layers for campus boundary, building footprints and candidate walkable roads. Use visible OpenStreetMap attribution. Do not redraw Google Maps geometry or make up missing coordinates.
- Display all identified named OSM buildings with exact dataset coordinates, but distinguish display centroids from entrance pins. Allow an authorized surveyor to inspect unlabeled OSM building footprints and link inventory entries after verification. Never automatically assign unknown labels to the nearest building.
- Keep unnamed buildings generic and private residences non-routable. Do not import surrounding institutions as NITJ destinations.

## 2. Location directory
- Import the official/screenshot location inventory as survey-pending records. Preserve the source, aliases and null coordinates.
- Link duplicate/alias names only when evidence or an authorized survey confirms identity. The official inventory can lag current construction.
- Import the published CSE professional-office records as search-only until room, floor and building have been verified. A search result can show its published room label but must not fabricate directions.
- Support fuzzy search for names and room labels; no inferred floor from CS-204 or other numbering.

## 3. Routing
- Import candidate_routing_graph.json and preserve consecutive OSM node edges. Use edge distances; use Dijkstra or A* only on connected topology. Do not route in straight lines through buildings.
- All imported edges are initially marked unverified and productionEnabled=false. The initial UI MAY display them as dashed candidate paths in a clearly labeled survey/demo layer, but may not present unverified routes as safe or confirmed real directions. For real student routing, enable only validated accessible pedestrian edges and field-verified building entrance nodes.
- Add survey tooling to record access, walking eligibility, pedestrian direction, barriers, slope, surface, temporary closure and verified connections; no routing onto arterial highways or restricted areas.
- Outdoor positioning uses browser GPS (HTTPS, permission), with accuracy checks and manual checkpoint alternatives. Never persist users' position histories by default.
- A destination with no verified entrance or disconnected walking graph must show a meaningful 'route not verified / unavailable' message instead of an invented route.

## 4. Outdoor-to-indoor transition
- Add a verified entrance checkpoint per supported building. Store latitude, longitude, building ID, connected outdoor graph node/edge and indoor level node. Survey the location before using it.
- Add a floor plan and walkable graph in local XY units for each approved floor. Calibrate the local coordinate scale to metres. Connect verified staircases and lifts between levels. Do not derive floor geometry from outdoor building outlines.
- Both QR codes and manual location codes resolve to the same checkpoint ID. Preserve selected destination if the QR URL is opened. Validate unknown or malformed codes. Add an accessible manual check-in option.
- Use a checkpoint confirmation to update indoor location, not GPS-based claims of tracking a room or floor. Add approved corridor photographs only after a field survey and attach them to specific oriented navigation edges.

## 5. Admin and field survey
- Use survey_template.csv as a starter. Implement admin review for linking official location labels to footprints, storing entrance coordinates, marking graph connections as walkable, uploading approved plans/photos and activating QR codes.
- Store source, lastVerifiedDate, verifier and status for each surveyed record. Use secure admin-only writes when connecting Firebase.
- Keep demo data separate; never switch production data to a fake or sample fallback silently.

## 6. Tests and acceptance criteria
- Check coordinate ordering, campus boundary render, named markers, duplicate or missing location records, graph edge endpoints, disconnected paths, unknown checkpoints, denied GPS, floor transitions and inaccessible staircase routes.
- Compare rendered OSM footprint/road geometry to the source GeoJSON. Verify route lines follow actual surveyed graph edges. Check narrow mobile screen layouts.
- Report exactly what was implemented, what remains unverified, how to collect missing GPS/indoor data, and what files changed.
- Do not claim full real-world navigation until a supervised end-to-end campus survey confirms the pilot route.

Begin by producing an import/implementation plan, then implement the map-data integration and validation against the actual attached files. Run tests and build the website.
