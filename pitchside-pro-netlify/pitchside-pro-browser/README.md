# PITCHSIDE PRO — GitHub Pages & Mobile Edition

This is the React/Vite build of your game with a responsive layout, installable web-app manifest, service-worker app-shell caching, and optional Firebase real-time multiplayer.

## Deploy to GitHub Pages

1. Keep this project in `pitchside-pro-netlify/pitchside-pro-browser` in the `superdudep060/pitchside-pro` repository.
2. In that repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. Add the Firebase values listed below under **Settings → Secrets and variables → Actions → New repository secret** if you want multiplayer across devices.
4. Push a commit or use **Actions → Deploy to GitHub Pages → Run workflow**. The included workflow builds and publishes the site.

### Firebase setup for cross-device multiplayer

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its config values.
3. In **Authentication → Sign-in method**, enable **Anonymous** sign-in.
4. In **Firestore Database**, create a database.
5. Publish the contents of `firestore.rules` in Firestore Rules.
6. Add these GitHub Actions repository secrets (use the matching values from your Firebase web-app config):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
7. Push a new commit or manually rerun the deployment workflow after adding the secrets. The game app ID defaults to `pitchside-fc27-dynasty`.

**Security note:** the supplied Firestore rules allow any signed-in anonymous player to read and write game room documents. This is suitable for a casual private friend league, not a competitive public service. Do not store sensitive information in rooms. A production-grade version should add room membership checks and server-side validation for auction/game actions.

## Local development

```bash
pnpm install
pnpm dev
```

For a production build:

```bash
pnpm build
pnpm preview
```

Without Firebase environment variables, the app falls back to local browser storage. Local rooms are not shared between devices or browsers. With Firebase configured, rooms sync in real time across devices.

## Install on a phone

Open the deployed HTTPS site in Chrome (Android) or Safari (iPhone), then use **Add to Home Screen** / **Install app** from the browser menu. No custom app icon is included, as requested; the browser may use a generic icon.

The service worker caches the app shell for quicker repeat loading. Live multiplayer and first-time loading still need an internet connection. Firestore-backed room data is not available offline.
