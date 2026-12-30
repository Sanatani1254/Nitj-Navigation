# CampusNav NITJ: outdoor mapping and survey starter pack

Prepared 30 December 2026 for the CampusNav NITJ mobile-first website.

## What has actually been collected

- OpenStreetMap campus boundary: way 122592617. Campus view center: latitude 31.39578, longitude 75.53529. Bounding box (west, south, east, north): 75.529643, 31.3907141, 75.540929, 31.4008421.
- 113 building footprints (including multi-polygons), 57 mapped local road/path features, and 11 named map-feature centroids.
- Candidate graph: 339 nodes, 371 consecutive-node edges, 8.8 km cumulative edge length, 1 connected component. Topology is extracted from OSM, not hand-drawn.
- 66 inventory entries (official infrastructure plus screenshot reference labels; some may be alternative names for the same place).
- Nine published CSE office records representing eight people, from individual NITJ faculty profiles. Some profiles name IT Building or IT Park Building; confirm whether these aliases refer to the same building on site.

## Files
- campus_osm.geojson: feature collection, WGS84 [longitude, latitude]. Render this directly in Leaflet.
- candidate_routing_graph.json: original OSM topology, distances in metres. Coordinates named latitude/longitude. All edges are unverified and disabled for production; no entrance connections are invented.
- osm_named_locations.csv / .json: label pins computed from footprint centroids. A centroid is NOT a surveyed entrance or routing destination and can fall inside a courtyard.
- campus_location_inventory.csv / .json: inventory from the official Estate Office list and public screenshot labels. Null coordinates mean unknown. Do not attach these records to arbitrary nearby buildings.
- cse_faculty_offices.csv / .json: sample published PROFESSIONAL office records only; no personal contact details. Confirm current allocation, floor and route. Do not infer floor from the room number.
- survey_template.csv: collect location coordinates, accuracy, floor, local XY, checkpoint codes, photo reference and access status.
- metadata.json: provenance, map bounds, counts, graph validation summary.
- CODEX_INSTRUCTIONS.md: implementation and verification instructions.

## Important limitations
This is not a complete or field-verified campus map. OSM naming coverage is sparse. Only 11 named building centroids were retrieved, not professor office GPS points. Local OSM road ways are mostly service/residential roads, not independently confirmed pedestrian paths. The graph is connected but physical access, pedestrian suitability, crossing constraints and barriers are unknown. Not all possible routes are present. No room, floor, staircase, lift, gate or entrance coordinates were verified. A physical survey and approval are needed before enabling student navigation.

The boundary comes from an existing OSM feature and has not been confirmed against the current official property boundary. The simple extraction uses centroid-based building inclusion and conservative sampled segment inclusion for roads. Recheck any boundary-adjacent features. Existing internal building geometry may be incomplete or outdated.

The three supplied Google Maps screenshots were used as a reference for public location labels, not as georeferenced data. No Google map tiles, road geometry, traced building shapes or coordinates were copied. Nearby St. Soldier institutions and other off-campus landmarks were excluded from the NITJ directory; private residences are not navigation destinations. Treat hostels as named public-facing entrance checkpoints only, never collect resident-level room information.

## Sources
1. OpenStreetMap data extract: https://api.openstreetmap.org/api/0.6/way/122592617/full.json and https://api.openstreetmap.org/api/0.6/map.json?bbox=75.529243,31.3903141,75.541329,31.4012421 ; data derived from the retrieved OSM campus boundary and surrounding bounding box.
2. Campus overview and center: https://mapcarta.com/W122592617
3. Official Estate Office infrastructure inventory: https://www.nitj.ac.in/lifeAtNitj/StateOffice.html
4. Official guest house: https://www.nitj.ac.in/lifeAtNitj/Guest%20house.html
5. Official CSE faculty directory: https://departments.nitj.ac.in/dept/cse/faculty ; record-specific profile URLs are in the office data.
6. User-provided Google Maps screenshots dated 2026-12-30 (labels only, not coordinate/geometry source).
7. Existing campus-related student service: https://xceed.nitj.ac.in/faq and https://xceed.nitj.ac.in/classrooms . Consider requesting permission to collaborate or obtain verified data; no XCEED source code, geometry or proprietary assets were copied.

## License and provenance
The OSM-derived geometry, named centroids and graph are © OpenStreetMap contributors, available under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/ . Show visible OpenStreetMap attribution linking to https://www.openstreetmap.org/copyright . Comply with ODbL requirements when distributing modified OSM databases, and obey tile-provider usage policies. Keep independently surveyed location/faculty records separate from the OSM data model and maintain source and verification history. The campus inventory and office facts have separate provenance and should not be uploaded to OSM without appropriate permission and verification.
