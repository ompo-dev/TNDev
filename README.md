<p align="center"><img src="assets/images/tndev/splash-icon.png" width="130" alt="TNDev logo"/></p>

# TNDev — Take Notes Dev
Local-first multimedia Markdown notes. Native iOS first, Android and web adapters. See docs/ARCHITECTURE.md for design, security limits and implementation phases.

npm install --legacy-peer-deps
npm run typecheck
npm test
npm run web

Native: npm run ios (macOS/Xcode), npm run android (Android SDK). Custom development build required to verify secure-store/Face ID and actual Liquid Glass.

## iPhone — IPA first

[Download latest unsigned IPA](https://github.com/ompo-dev/TNDev/releases/latest/download/TNDev-unsigned.ipa) · [CI runs](https://github.com/ompo-dev/TNDev/actions)

Every push prioritizes the independent macOS IPA job. Tests are required on its own runner; Android and OTA do not block the IPA. The private release requires GitHub access, and the IPA requires signing for installation. See [measured build timings and CI policy](docs/IPA_FIRST.md).

## Screenshots — Web smoke test

Real TNDev web captures from Edge at 430 × 932, using synthetic notes, folders and media. Native iOS/Android visual parity remains to be validated.

| Feed | Saved item | Folders |
| --- | --- | --- |
| ![Feed](docs/screenshots/feed-dark.png) | ![Editor](docs/screenshots/editor-dark.png) | ![Folders](docs/screenshots/folders-dark.png) |

| Multimedia editor | Search | Settings and OTA |
| --- | --- | --- |
| ![Multimedia editor](docs/screenshots/media-editor-dark.png) | ![Search](docs/screenshots/search-dark.png) | ![Settings and OTA](docs/screenshots/settings-dark.png) |

The multimedia smoke test imports an image, audio and video through the file picker, saves the note and verifies that all three attachments survive a page reload.

Face ID/device-passcode unlock, vault authentication, native camera and recording, and the protected-note gesture animation require native device validation. No native screenshots are represented by the web gallery.

## Branding — TNDev v0.3.0

| Light app icon | Dark app icon | Adaptive icon foreground |
| --- | --- | --- |
| <img src="assets/images/tndev/light-icon.png" width="160" alt="Light icon"/> | <img src="assets/images/tndev/dark-icon.png" width="160" alt="Dark icon"/> | <img src="assets/images/tndev/foreground.png" width="160" alt="Foreground"/> |

- [Editable vector logo](assets/images/tndev/logo.svg) and [Apple Icon Composer source](assets/tndev.icon/icon.json), using the GymNotes layer/shadow/translucency structure.
- Android adaptive and monochrome launcher icons, web favicon and light/dark native splash.
- Rebuild the PNG assets with `node scripts/generate-brand.mjs` (Edge or TNDEV_BROWSER).

## Startup and OTA screens

Actual screenshots of the reused Openfy-derived React Native component in an isolated web fixture, 430 × 932. OTA states are supplied by test fixtures; 42% is an illustrative test value, not a live OTA transfer. The fixture route is excluded from production builds.

| State | Light | Dark |
| --- | --- | --- |
| Loading | <img src="docs/screenshots/startup-loading-light.png" width="220" alt="Loading light"/> | <img src="docs/screenshots/startup-loading-dark.png" width="220" alt="Loading dark"/> |
| Checking update | <img src="docs/screenshots/startup-checking-light.png" width="220" alt="Checking update light"/> | <img src="docs/screenshots/startup-checking-dark.png" width="220" alt="Checking update dark"/> |
| Downloading | <img src="docs/screenshots/startup-downloading-light.png" width="220" alt="Downloading light"/> | <img src="docs/screenshots/startup-downloading-dark.png" width="220" alt="Downloading dark"/> |
| Update ready | <img src="docs/screenshots/startup-ready-light.png" width="220" alt="Update ready light"/> | <img src="docs/screenshots/startup-ready-dark.png" width="220" alt="Update ready dark"/> |
| Applying | <img src="docs/screenshots/startup-applying-light.png" width="220" alt="Applying light"/> | <img src="docs/screenshots/startup-applying-dark.png" width="220" alt="Applying dark"/> |
| OTA error | <img src="docs/screenshots/startup-error-light.png" width="220" alt="OTA error light"/> | <img src="docs/screenshots/startup-error-dark.png" width="220" alt="OTA error dark"/> |
| Storage error | <img src="docs/screenshots/startup-storage-error-light.png" width="220" alt="Storage error light"/> | <img src="docs/screenshots/startup-storage-error-dark.png" width="220" alt="Storage error dark"/> |

Production progress comes from Expo Updates; when unavailable, an indeterminate spinner is used. The installed app can continue after startup OTA errors; manual update errors allow retry or return. Native splash and Apple icon rendering require a new binary (runtime 0.3.0). Signed OTA provisioning remains documented in [docs/OTA.md](docs/OTA.md).
