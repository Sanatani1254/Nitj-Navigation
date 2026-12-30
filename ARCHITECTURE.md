# Architecture

React consumes a campus snapshot through a provider boundary. The pure router uses IDs and meters, independent of screen coordinates. Replace Dijkstra with A* behind the same function using an admissible heuristic or zero. Leaflet uses local campus units for the demo. A surveyed deployment will use WGS84 with a licensed tile provider and separate floor-local SVG coordinates. Never align synthetic geography to live tiles.

## Firestore design
Use /releases/{releaseId}/{collection}/{id} with immutable opaque document IDs, /config/current pointing to a published release, and /administrators/{uid} for private role metadata. Keep drafts private. Relationships below are IDs within one release.
- departments (name, buildingId), buildings (name, entranceNodeIds, description), floors (buildingId, level, planUrl, viewBox)
- rooms (name, number, floorId, nodeId, departmentId), professors (displayName, departmentId, roomId)
- nodes (kind, buildingId?, floorId?, x, y, latitude?, longitude?), edges (from, to, meters, seconds, kind, accessible, closed)
- checkpoints keyed by normalized unique code (nodeId, active). Print stable codes, reserve retired codes and never reassign them.
- instructions (from, to, text, approvedPhotoUrl, arrowAngle) keyed by directed edge
- administrators (displayName, role, enabled) mirrored by trusted custom claims for authorization.

Publish only validated snapshots. Check endpoint existence, positive weights, plan containment, surveyed walkability, floor alignment, code uniqueness and connectedness. Cache per release to limit reads. Keep closures fresh and invalidate active paths on release change. Use privileged backend for claims and publication. Client writes denied by default.

## Positioning
GPS is transient. Match nearby accurate fixes to the outdoor graph only. Manual and QR codes resolve to the same node. Entrance and floor confirmations change the active map. Store only selected destination for links and local favorites. A refresh requires reconfirming position.
