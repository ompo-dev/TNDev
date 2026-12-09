# TNDev — Take Notes Dev
Local-first multimedia Markdown notes. Native iOS first, Android and web adapters. See docs/ARCHITECTURE.md for design, security limits and implementation phases.

npm install --legacy-peer-deps
npm run typecheck
npm test
npm run web

Native: npm run ios (macOS/Xcode), npm run android (Android SDK). Custom development build required to verify secure-store/Face ID and actual Liquid Glass.

## Screenshots — Web smoke test

Real captures from Edge at 430 × 932, using synthetic notes and folders. Native iOS/Android visual parity remains to be validated.

| Feed | Saved item | Folders |
| --- | --- | --- |
| ![Feed](docs/screenshots/feed-dark.png) | ![Editor](docs/screenshots/editor-dark.png) | ![Folders](docs/screenshots/folders-dark.png) |

| Search | Settings |
| --- | --- |
| ![Search](docs/screenshots/search-dark.png) | ![Settings](docs/screenshots/settings-dark.png) |
