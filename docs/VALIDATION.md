# Validation — 09 Dec 2026
Local Windows PC, Node 24.19.0, npm 11.17.0. Synthetic data only.
- npm install initially failed ETARGET @babel/traverse; offline retry failed ENOTCACHED expo-video. Resolved lockfile from Gym dependency tree, then npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000 installed 934 packages, exit 0. No fresh security audit was performed; npm reported legacy dependency deprecation warnings.
- npm run typecheck: exit 0 after adapting Gym LoggedPressable to installed Pressable state type.
- npm test: 7/7 pass, 0 fail.
- npx expo export --platform all --output-dir dist/export: exit 0. iOS Hermes 4.7 MB, Android Hermes 6.7 MB, web main JS 4.7 MB plus 2.1 KB secondary JS.
- node scripts/smoke-web.mjs dist/export: exit 0. Real Edge isolated profile, 430x932 dark viewport, loopback static server, external requests blocked. Verified startup, quick create, persisted note after reload, editor open/close and search, no uncaught JS exceptions.
- Local screenshots: .expo/smoke/feed-dark.png and .expo/smoke/editor-dark.png. The web fallback remains visually darker/more transparent than the reference glass; native iPhone screenshots, exact alignment, and richer interaction parity are not yet verified.
- Native bundle export does not constitute an IPA/APK build, simulator execution, device test, audio/video/biometric/notification verification, performance benchmark or penetration test.
- Follow-up browser smoke run: created a folder, verified persisted folder data, opened Settings, and captured five screens (Feed, Saved item, Folders, Search, Settings). Screenshots under docs/screenshots use synthetic data only.
- No original Gym/Openfy project edits or deployment.
