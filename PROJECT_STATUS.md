# CampusNav NITJ status

## Real outdoor map · 2026-12-30

- [x] Preserve all 12 supplied files and separate sources. Render 1 boundary, 113 footprints, 57 candidate ways and 11 named centroids.
- [x] Search 66 inventory and 9 published office records alongside mapped pins. Keep unknown floors and coordinates null.
- [x] Validate and import 339 nodes and 371 edges. All public routes disabled.
- [x] Local survey review, traced entrance connections, path previews, QR and manual codes, approved media collection and JSON export.
- [x] Automated desktop and mobile checks for layer counts, visibility, denied GPS, search, local edits and checkpoint restoration.
- [ ] Field verification, calibrated indoor graphs, trusted shared administrator service, approval and supervised pilot.

## Phase 1 · demo complete
- [x] Plan, architecture, Firestore schema, Hosting configuration and starter rules
- [x] React, TypeScript, Tailwind, Vite production build with PWA manifest and service worker
- [x] Fictional dataset with 10 outdoor sites, 6 rooms and 4 faculty profiles
- [x] Search, directory, favorites and share links
- [x] Leaflet schematic, two SVG floor maps, walking graph and distance/time estimates
- [x] Manual starts, GPS test projection, checkpoint entry, QR generation and scanning
- [x] Entrance, floor and arrival confirmation with sample photo guidance
- [x] Unit tests and desktop/mobile Chrome regression checks

## Verification

Six Node tests passed. Production build passed. Chrome at 1440×900 completed Hostel 1 to Room 204 via stairs. Chrome at 390×844 completed the same journey via lift. Both verified destination restoration, invalid code handling, camera decoding from a synthetic video stream and a simulated GPS fix. Tests use browser viewport sizes, not physical devices.

## Before real use
- [ ] Survey paths, collect approved plans, images and public allocations, field-test every route
- [ ] Replace synthetic projection and nearest-node matching with calibrated pedestrian path matching and deviation thresholds
- [ ] Verify device camera permissions, GPS, printed signs, accessibility and offline installation on real phones
- [ ] Connect Firebase, implement Auth dashboard and trusted publication, test rules and quotas in staging
- [ ] Pilot feedback, localization and voice guidance

No Firebase project or campus deployment has been modified.
