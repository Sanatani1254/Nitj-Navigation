# CampusNav NITJ

The default view uses the supplied 2026-12-30 OpenStreetMap geometry for NIT Jalandhar. **Public navigation is unavailable.** No campus entrance, walkable edge, floor plan or office route has been field-verified in this release. The fictional prototype remains separate at [the demo URL](http://localhost:5173/?demo=1).

## Data and licensing

The unchanged [source package](mapping/2026-12-30/README.md) includes provenance, limitations and the [survey sheet](mapping/2026-12-30/survey_template.csv). Boundary, footprints, centroid labels and road graph © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep this credit and the corresponding OSM source database with distributions. Independently sourced institutional inventory, screenshot reference names, faculty profile facts and local surveys are separate. Do not upload them to OSM without permission.

## Run

Use Node 24 LTS and npm. No account, API key or Firebase project is needed.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for unit tests. With Vite running on port 5173 and Google Chrome installed, run `npm run test:browser`. Override BASE_URL with a trailing slash for another server. The test uses a mock camera stream and simulated geolocation. Run `npm run build` and `npm run preview` to check the production bundle and service worker. Use HTTPS or localhost for camera, GPS and service worker support.

## Explore NITJ

Search for Science Block, CS-206, Sangal or a department alias. Use the map layer control to hide buildings, candidate paths, names or checkpoints. Tap an outline for its OSM ID. The 11 pins show centroids. Inventory and published offices retain their source and unknown coordinates. Similar names remain separate. GPS is a single transient outdoor fix, limited to the source bounding box and 30 m reported accuracy. Manual codes require a locally activated entry. No real codes ship with the pack.

## Local survey desk

Use npm run dev on localhost, open Survey desk, and click a footprint. This tool is for a trusted operator on their own development machine. Anyone using that browser profile can edit its local data. There is no shared admin account, shared write endpoint or public activation. The production build omits access to the desk. Use the same browser, port and profile for QR trials. Export before clearing site data. Export includes embedded files and verifier details, so keep it private. There is no automatic backup or restore.

1. Check the building sign and identity with the Estate Office. Link the inventory entry only after confirmation. Record source, verifier, survey date, notes and review status. Private residences are excluded.
2. At each public door record WGS84 coordinates, GPS accuracy and approach restrictions. Mark the measured point on the zoomed map and check its displayed coordinates. Trace the walked approach through every bend, then select the correct blue OSM node. If there is no matching node, leave it unconnected. Never assume the nearest road is reachable. Save a unique code and activate only after local verification. Reopen a saved code to update it.
3. Under Paths, walk each segment in both directions. Record surface, slope, steps, gates, barriers, crossings, closures, access and step-free suitability. Preview uses reviewed connections only. Orange segments await review. Purple means a review exists, including failed or pending reviews. A preview cannot publish directions.
4. Attach approved plans labelled by floor and metres per plan unit. Upload directional photos with actual from/to node IDs. Media stays in IndexedDB. The desk collects plans and references, it does not derive indoor paths. Survey local XY coordinates, doorways, corridors, staircase landings and lifts before building a calibrated indoor graph.
5. Verify each office with the department. Resolve IT Building, IT Park and IT Park Building independently. Confirm both published Sangal records. Obtain approvals, validate all drafted paths, then run a supervised walking and wheelchair trial before any release.

## Try the fictional journey at /?demo=1

1. Search for Mehta or Room 204. Choose Hostel 1 and start navigation. Choose Avoid stairs before starting to use the lift.
2. Confirm the CS entrance, corridor, staircase or lift, floor, corridor and arrival. Pan and zoom on either floor. Selecting another floor is for preview only.
3. Scan QR → Show demo QR codes lets you generate a checkpoint link. Use CS-001 for the entrance, CS-101 for upstairs stairs and CS-102 for the upper corridor. Opening /?demo=1&code=CS-101 in the same browser profile and origin restores the selected destination. A QR pointing at localhost works only on that device. For two devices use the same HTTPS host. Share copies a destination URL, for example /?demo=1&to=p0.
4. GPS simulation uses latitude 0, longitude 0 at the central junction. Use Chrome Sensors with accuracy under 30 m. A fix within 35 m of an outdoor node updates the nearest origin and remaining route. Real campus coordinates fall outside this synthetic area. Use manual selection. No GPS history is persisted. Saved IDs and the pending destination ID use local storage.

## Future Firebase setup

Firebase is not connected. No SDK or credentials are needed in demo mode.

- Create a dedicated Firebase project, enable Firestore and Auth for administrators, register a web app and configure Hosting. Use separate staging and production projects.
- Install firebase, put public web configuration in untracked .env.local using VITE_FIREBASE_* variables and initialize only in a separate provider. Never put service keys in the client. Load config/current, validate and normalize the published release before rendering. Do not silently substitute demo data.
- Use a trusted server to provision admin claims and enabled administrator documents. Only authorized admins may edit drafts. Publish validated releases through trusted server code. Test firestore.rules against the emulator including denied writes, disabled admins and unpublished reads before deploying rules.
- Install firebase-tools, sign in with firebase login and use firebase use --add to select the intended project. After review, build and run firebase deploy --only hosting,firestore:rules on the staging project. The supplied firebase.json serves dist. Hosting alone displays read-only NITJ geography with directions disabled.
