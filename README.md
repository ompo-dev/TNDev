# TNDev — Take Notes Dev
Local-first multimedia Markdown notes. Native iOS first, Android and web adapters. See docs/ARCHITECTURE.md for design, security limits and implementation phases.

npm install --legacy-peer-deps
npm run typecheck
npm test
npm run web

Native: npm run ios (macOS/Xcode), npm run android (Android SDK). Custom development build required to verify secure-store/Face ID and actual Liquid Glass.

## Screenshots — Web smoke test

Real TNDev v0.2.0 captures from Edge at 430 × 932, using synthetic notes, folders and media. Native iOS/Android visual parity remains to be validated.

| Feed | Saved item | Folders |
| --- | --- | --- |
| ![Feed](docs/screenshots/feed-dark.png) | ![Editor](docs/screenshots/editor-dark.png) | ![Folders](docs/screenshots/folders-dark.png) |

| Multimedia editor | Search | Settings and OTA |
| --- | --- | --- |
| ![Multimedia editor](docs/screenshots/media-editor-dark.png) | ![Search](docs/screenshots/search-dark.png) | ![Settings and OTA](docs/screenshots/settings-dark.png) |

The multimedia smoke test imports an image, audio and video through the file picker, saves the note and verifies that all three attachments survive a page reload.

Face ID/device-passcode unlock, vault authentication, native camera and recording, and the protected-note gesture animation require native device validation. No native screenshots are represented by the web gallery.
