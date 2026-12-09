# Reuse manifest
v0.4: copied GymNotes SettingsRow.tsx, settings/primitives.tsx and settings/styles.ts via Zero-Write; source hashes verified, generatedChars=0. Native overflow uses the previously copied NativeMenuButton and SwiftUI bridge. SDK-compatible Expo Clipboard follows both source apps. TNDev-specific menus and settings content are adapters.
v0.3: GymNotes Icon Composer icon.json copied verbatim and Openfy AppUpdateScreen copied through Zero-Write. New TNDev vector symbol and raster generator; theme and platform adapters preserve original projects.
v0.2: Openfy CI/CD, temporary OTA server, health checker, pointer writer, public verification, Tunnelmole adapter, three test files and OTA client/startup hooks copied via Zero-Write with source SHA-256. Adapted app IDs, private pointer import, signing, and removed music-specific steps. No credentials copied.
Original projects remain unchanged. Copy whole files or exact code ranges with local Zero-Write Engineering, record source commit/hash, inspect imports and add the minimum necessary platform/domain adapters. Never copy unrelated business logic or environment credentials.
## GymNotes — dc0191f
Initial 19 files copied using Zero-Write create operations (source SHA-256 scanned before each write; generatedChars=0):
- src/components/atoms/{AppText,AppIcon,AppIcon.ios,GlassSurface,GlassSurface.ios,GlassSurfaceFallback,Logged}.tsx
- src/components/molecules/NativeMenuButton.tsx
- src/components/organisms/SheetFrame.tsx
- src/components/onboarding/{onboardingNative,onboardingNative.ios}.ts
- src/constants/theme.ts, src/hooks/use-colors.ts, src/core/log.ts, src/global.css
- tsconfig.json, metro.config.js, LICENSE, .gitignore
TNDev adapters/changes: note-specific SF/Lucide symbols, neutral/blue palette, native page-sheet header widths, web glass backing, diagnostic label redaction, TypeScript callback compatibility. Shared component bodies otherwise retained.
## Openfy — 3b23f61
Exact CDP helper (profile-web.mjs lines 16–37) copied into scripts/cdp.mjs using Zero-Write, then exported for TNDev synthetic web smoke tests. Architectural lessons adopted: bounded/logged commands, deduplication, request generation, persistent media path resolution, local-first and cancellation. Do not import Openfy's audio catalog or streaming identity rules into a note recorder. Continue inspecting both repos before any new implementation.
## New code
TNDev note and folder schemas, SQLite and browser repositories, Zustand note store, media/auth/reminder services, feed/folder/search/settings screens, editor and basic Markdown renderer represent a new domain and are not copied workout or music business logic.
