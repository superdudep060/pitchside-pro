# PITCHSIDE PRO — Netlify & Mobile Edition

This is the React/Vite build of your game with a responsive layout, installable web-app manifest, service-worker app-shell caching, and optional Firebase real-time multiplayer.

## Deploy to Netlify

1. Unzip this project.
2. In Netlify choose **Add new site → Deploy manually** only after building, OR import this folder from a Git repository (recommended).
3. For Git deployment, push the extracted folder to a new GitHub repository and import it in Netlify. Netlify reads `netlify.toml` automatically (`npm run build`, publish `dist`).
4. Add the Firebase environment variables listed below in **Site configuration → Environment variables** if you want multiplayer across phones/computers.
5. Trigger a new deploy.

### Firebase setup for cross-device multiplayer

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its config values.
3. In **Authentication → Sign-in method**, enable **Anonymous** sign-in.
4. In **Firestore Database**, create a database.
5. Publish the contents of `firestore.rules` in Firestore Rules.
6. Add these Netlify environment variables (use the matching values from your Firebase web-app config):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_GAME_APP_ID` (leave as `pitchside-fc27-dynasty` unless you want a separate game database)
7. Redeploy after adding variables.

**Security note:** the supplied Firestore rules allow any signed-in anonymous player to read and write game room documents. This is suitable for a casual private friend league, not a competitive public service. Do not store sensitive information in rooms. A production-grade version should add room membership checks and server-side validation for auction/game actions.

## Local development

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

Without Firebase environment variables, the app falls back to local browser storage. Local rooms are not shared between devices or browsers. With Firebase configured, rooms sync in real time across devices.

## Install on a phone

Open the deployed HTTPS site in Chrome (Android) or Safari (iPhone), then use **Add to Home Screen** / **Install app** from the browser menu. No custom app icon is included, as requested; the browser may use a generic icon.

The service worker caches the app shell for quicker repeat loading. Live multiplayer and first-time loading still need an internet connection. Firestore-backed room data is not available offline.
