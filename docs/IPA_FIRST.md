# IPA-first CI policy

Measured from GitHub Actions job timestamps (seconds rounded, 2026-12-09 audit).
| Repository / run | Push-to-iOS-job start | Xcode | Push-to-iOS-release |
|---|---:|---:|---:|
| Gym 39990049355 | 126s | 977s | 1238s |
| Gym 39983609715 | 39s | 969s | 1140s |
| Openfy 48182355899 | 51s | 1025s | 1237s |
| Openfy 48118875184 | 348s | 908s | 1408s |
| TNDev 48370838830 | 398s | 758s | 1285s |

The TNDev 0.2 IPA was successfully released, despite the Android job failure. The 0.3 job was queued when audited. macOS allocation delay includes both dependency gates and GitHub runner scheduling; not all of it is controllable.

GymNotes/Openfy already use direct unsigned Release xcodebuild, CocoaPods download cache, parallel targets, all available CPU jobs, no index store or debug symbols, and ditto Payload packaging. TNDev retains these inherited steps. IPA job now has no Linux job dependency: its own typecheck, domain and OTA tests gate compilation on the macOS runner after a single npm install. Linux tests run independently. OTA preparation is skipped if publication is disabled. No global cancellation: the IPA job concurrency group protects an active IPA build; GitHub may replace older pending jobs. Android and OTA have independent cancellation groups. An existing run created with the old workflow is not deliberately cancelled.

Stable TNDev-unsigned.ipa is integrity checked, uploaded uncompressed (IPA is already ZIP), then released with app icon. Private GitHub releases require authorized access; unsigned IPA requires signing before device installation. No unsafe cross-commit DerivedData cache added; cold native compile still takes time. Actual new runtime timings must be measured from a completed run.

## Runner allocation recovery

The default remains macos-26, the same label used by GymNotes and Openfy. If GitHub repeatedly assigns a machine that never comes online, manually dispatch an iOS-only build on the standard macos-26-intel image. Both images provide Xcode 26.6; explicitly compile for arm64 iPhone devices regardless of host architecture. Concurrency is isolated by runner label so a stuck ARM allocation cannot block the Intel recovery job. Do not repeatedly launch duplicate recovery jobs. If both pools fail before checkout, this is a hosted-runner availability problem; changing application code cannot repair the host. This alternative has not yet been validated by a completed build.

    gh workflow run tndev-ci-cd.yml --ref main -f ios_runner=macos-26-intel

Superseding policy: all six jobs are mandatory on every triggered push and manual dispatch, including runner recovery. No single-platform or OTA-only dispatch inputs remain. OTA and APK are not optional.

## Compiler-cache optimization (2026-12-09)

Baseline ARM run 48370838830: npm 26s, prebuild 1s, CocoaPods 67s, Xcode 758s, package 2s, publication 7s. Runner allocation/dependency delay was 398s. Intel recovery 48386430237: npm 71s, prebuild 5s, CocoaPods 164s; the job reached native compilation but was cancelled, so it cannot establish a completed IPA duration.

The earlier build logs confirmed React Native Core, ReactNativeDependencies and Hermes were already prebuilt. Expo SDK 57 also enabled bundled precompiled modules; Reanimated, Worklets, Screens, SVG and other third-party pods without available local XCFrameworks still built from source. Do not force unsupported third-party prebuilt downloads into this local workflow.

The new IPA job explicitly preserves supported Expo/RN prebuilt integration and enables Xcode 26 compilation caching (CAS) for all targets. Cache scope includes host architecture, actual Xcode and iPhone SDK identity, package lock hash, run ID and attempt. Restore compatible earlier snapshots, save after IPA publication. No cached app bundle, final IPA, native build database or arbitrary DerivedData reuse. Xcode validates compiler inputs before replay. CocoaPods and Hermes/RN artifact downloads are cached; Metro transform cache restores with dependency/config keys. npm uses offline preference and avoids an inline registry audit (this is not a substitute for a dedicated dependency security check).

Every build still runs typecheck, domain tests, OTA tests, clean native prebuild, pod install, Xcode build and the normal embedded JS bundling phase. The IPA remains unsigned and fresh for the checked-out commit. Cache uploads cannot delay availability of the already-published IPA. Cache transfer, native link, assets, JS bundling and GitHub runner allocation can still dominate. Caches can be evicted by GitHub.

For comparison, use the same runner label, source and toolchain. Build once with caching enabled to populate the cache, then dispatch another normal run after the first completes and its cache is saved. Compare Xcode timing summary, replay remarks, cache restore duration and wall-clock time to release. Set ios_cold_build=true to disable compilation/Metro cache for a control run; npm and CocoaPods download caches remain active. Do not claim a measured speedup until both runs complete.

References: https://developer.apple.com/documentation/xcode-release-notes/xcode-26-release-notes ; https://docs.expo.dev/guides/prebuilt-expo-modules/

## Follow-up audit

Run 48391532049 succeeded: Xcode 1099s (18m19s), CocoaPods 94s, npm 36s, release published at 20:16:25 UTC. Cold compiler cache creation is not a speedup versus the earlier 758s Xcode baseline. Saved CAS 256.15 MiB, Metro 11.87 MiB. New restore fallback stays within the same host architecture and toolchain even if the package lock changes; compiler and Metro validate content keys. No complete warm-cache benchmark yet. Documentation-only pushes are ignored. Release retries verify the existing tag's commit before replacing assets, and compare release build numbers before promoting latest. Android removes redundant Gradle help invocation and enables build cache. Inline npm audits removed from CI install steps; dependency audits should run separately. IPA and OTA remain independent; signing is not provisioned.

Run 48406100446: Linux tests and validation passed; OTA bundle export finished in 130s from job start while IPA had not acquired a runner. Previous IPA runs were cancelled; available job metadata does not establish the cancellation actor. Hosted macOS allocation is outside YAML control. The fallback runner remains a manual recovery option; it is not a guaranteed faster compiler.
