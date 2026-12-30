# CampusNav NITJ

Phase 1 is a local simulation. Every person, room allocation, building position and checkpoint is fictional. The corridor image is AI-generated and reused to demonstrate overlays. Do not use this prototype for wayfinding on campus.

## Run

Use Node 24 LTS and npm. No account, API key or Firebase project is needed.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for unit tests. With Vite running on port 5173 and Google Chrome installed, run `npm run test:browser`. Override BASE_URL with a trailing slash for another server. The test uses a mock camera stream and simulated geolocation. Run `npm run build` and `npm run preview` to check the production bundle and service worker. Use HTTPS or localhost for camera, GPS and service worker support.

## Try the journey

1. Search for Mehta or Room 204. Choose Hostel 1 and start navigation. Choose Avoid stairs before starting to use the lift.
2. Confirm the CS entrance, corridor, staircase or lift, floor, corridor and arrival. Pan and zoom on either floor. Selecting another floor is for preview only.
3. Scan QR → Show demo QR codes lets you generate a checkpoint link. Use CS-001 for the entrance, CS-101 for upstairs stairs and CS-102 for the upper corridor. Opening /?code=CS-101 in the same browser profile and origin restores the selected destination. A QR pointing at localhost works only on that device. For two devices use the same HTTPS host. Share copies a destination URL, for example /?to=p0.
4. GPS simulation uses latitude 0, longitude 0 at the central junction. Use Chrome Sensors with accuracy under 30 m. A fix within 35 m of an outdoor node updates the nearest origin and remaining route. Real campus coordinates fall outside this synthetic area. Use manual selection. No GPS history is persisted. Saved IDs and the pending destination ID use local storage.

## Replace demo data

See ARCHITECTURE.md. src/data/index.ts exports the snapshot boundary. Replace demo.ts through a validated provider, adapt Map.tsx and art.ts to approved maps and replace position.ts with a surveyed projection and path matching. The pilot assumes one indoor building, two floors and bidirectional links. The Leaflet schematic makes no tile requests. Confirm the location of every door, path, lift and staircase before field trials. Recheck closures and access times. Replace the sample corridor with approved per-direction media.

## Future Firebase setup

Firebase is not connected. No SDK or credentials are needed in demo mode.

- Create a dedicated Firebase project, enable Firestore and Auth for administrators, register a web app and configure Hosting. Use separate staging and production projects.
- Install firebase, put public web configuration in untracked .env.local using VITE_FIREBASE_* variables and initialize only in a separate provider. Never put service keys in the client. Load config/current, validate and normalize the published release before rendering. Do not silently substitute demo data.
- Use a trusted server to provision admin claims and enabled administrator documents. Only authorized admins may edit drafts. Publish validated releases through trusted server code. Test firestore.rules against the emulator including denied writes, disabled admins and unpublished reads before deploying rules.
- Install firebase-tools, sign in with firebase login and use firebase use --add to select the intended project. After review, build and run firebase deploy --only hosting,firestore:rules on the staging project. The supplied firebase.json serves dist. Hosting alone still displays the simulation.
