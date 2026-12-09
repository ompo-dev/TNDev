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

## v0.4.0 — Device feedback

Fixed the asynchronous AES-GCM serialization regression; new encrypted notes are round-trip verified before persistence. Existing invalid ciphertext is preserved rather than silently overwritten. Interactive locking now requires a real swipe over the letters and preserves the resulting geometry. iOS menus use the shared GymNotes SwiftUI component, and settings reuse its grouped rows and page-sheet primitives. Copy/share, keyboard completion, folder search/selection/move and persisted appearance are included.

[Release engineering and recovery notes](docs/V0.4.md). Upgrade the existing installation with the same signing identity; do not uninstall or reset the database to recover an invalid note. Native device verification is still required.

## Screenshots — Web smoke test

Real TNDev v0.4.1 web captures from Edge at 430 × 932, using synthetic notes, folders and media. Feed uses GymNotes DayScrollFrame and keyboard-driven footer. Settings is accessed from the Feed header after the filter, not a tab; editor and settings reuse SheetFrame inside the tab scene. Native iOS/Android visual parity remains to be validated. See [reuse provenance](docs/REUSE.md).

| Feed | Saved item | Folders |
| --- | --- | --- |
| ![Feed](docs/screenshots/feed-dark.png) | ![Editor](docs/screenshots/editor-dark.png) | ![Folders](docs/screenshots/folders-dark.png) |

Feed layout regression: the composer stays above the tabs at both 430 × 932 and a reduced 430 × 580 web viewport with the input focused. The reduced viewport is a keyboard-space approximation, not a native keyboard capture.

<img src="docs/screenshots/feed-compact-dark.png" width="220" alt="Compact feed with composer above tabs"/>

| Multimedia editor | Search | Settings |
| --- | --- | --- |
| ![Multimedia editor](docs/screenshots/media-editor-dark.png) | ![Search](docs/screenshots/search-dark.png) | ![Settings](docs/screenshots/settings-dark.png) |

| Note menu | Folder menu | Appearance menu |
| --- | --- | --- |
| ![Note menu](docs/screenshots/note-menu-dark.png) | ![Folder menu](docs/screenshots/folder-menu-dark.png) | ![Appearance](docs/screenshots/settings-appearance-dark.png) |

| Privacy and security | Inline software updates |
| --- | --- |
| <img src="docs/screenshots/settings-privacy-dark.png" width="220" alt="Privacy and security"/> | <img src="docs/screenshots/settings-updates-dark.png" width="220" alt="Software updates"/> |

The multimedia smoke test imports an image, audio and video through the file picker, saves the note and verifies that all three attachments survive a page reload.

Face ID/device-passcode unlock, vault authentication, native camera and recording, protected-note gesture and encrypted media restore require native device validation. Multimedia protection uses authenticated chunk encryption and transient playback files, with explicit size limits and cleanup documented in [architecture](docs/ARCHITECTURE.md). No native screenshots are represented by the web gallery.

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
