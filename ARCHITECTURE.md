# Architecture

## Data and rendering

The default entry loads Campus.tsx. Only an explicit demo=1 request loads Demo.tsx, data/index.ts and the synthetic graph. Separate query links and local storage keys prevent demo checkpoints from becoming campus checkpoints. Failed real imports stop at an error screen.

data/pack.ts reads the versioned metadata, independently sourced directory and candidate graph. data/campus.ts parses the raw GeoJSON through loadPack. The adapter checks IDs, bounds, centroid equality, nulls, flags, counts, direction of geometry and endpoint pairs. Match actual coordinates within each source way since way 122592659 starts its edge numbering at 1. GeoMap renders source WGS84 GeoJSON directly. Leaflet receives [latitude, longitude] for markers. No tiles, fallback geometry or map API keys are required.

The engine rejects productionEnabled=false edges. All 371 imported segments remain disabled. The survey preview builds a separate in-memory graph from positively reviewed public, open, pedestrian-permitted, unobstructed links. It preserves supplied distances and direction restrictions. Traced entrance approaches have a node at each surveyed bend and use spherical distances. Preview geometry follows the resulting node sequence. No point snapping, automatic entrance or centroid-to-road links are generated. A review is an operator assertion, not geometric proof of clearance. No public graph is built from local edits.

## Local review and eventual publication

The development-only desk uses a version-specific IndexedDB append log, keyed by generated revision number. Latest version per entity drives review. It stores provenance, verification status, explicit building-to-inventory references, manual and QR check-in IDs, optional local node references, access details and approved media. This is a local pilot without multi-user authorization. Do not expose it as an admin service. A future authenticated importer must check surveyed geometry, conflicts, provenance and media approvals before publishing. Retain stable IDs across pack updates and migrate survey references explicitly.

## Firestore design
Use /releases/{releaseId}/{collection}/{id} with immutable opaque document IDs, /config/current pointing to a published release, and /administrators/{uid} for private role metadata. Keep drafts private. Relationships below are IDs within one release.
- departments (name, buildingId), buildings (name, entranceNodeIds, description), floors (buildingId, level, planUrl, viewBox)
- rooms (name, number, floorId, nodeId, departmentId), professors (displayName, departmentId, roomId)
- nodes (kind, buildingId?, floorId?, x, y, latitude?, longitude?), edges (from, to, meters, seconds, kind, accessible, closed)
- checkpoints keyed by normalized unique code (nodeId, active). Print stable codes, reserve retired codes and never reassign them.
- instructions (from, to, text, approvedPhotoUrl, arrowAngle) keyed by directed edge
- administrators (displayName, role, enabled) mirrored by trusted custom claims for authorization.

Publish only validated snapshots. Check endpoint existence, positive weights, plan containment, surveyed walkability, floor alignment, code uniqueness and connectedness. Cache per release to limit reads. Keep closures fresh and invalidate active paths on release change. Use privileged backend for claims and publication. Client writes denied by default.

## Fictional demo positioning
GPS is transient. Match nearby accurate fixes to the outdoor graph only. Manual and QR codes resolve to the same node. Entrance and floor confirmations change the active map. Store only selected destination for links and local favorites. A refresh requires reconfirming position.
