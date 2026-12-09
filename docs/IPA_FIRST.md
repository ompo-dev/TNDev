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
