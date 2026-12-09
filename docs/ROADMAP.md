# Delivery stages
## P0 — foundational vertical slice
- Local repository, platform adapters, domain schema and serialized store.
- Feed, quick composer, folders, search, saved-item editor, pin/bookmark, basic Markdown, local media and reminders; text-only protected vaults.
- Verify TypeScript, pure invariants and real synthetic browser interaction; native bundle exports do not prove native runtime behavior.
## P1 — native UX and data correctness
- iPhone native screenshot pass against all eight reference states, precise toolbar/layout calibration, native overflow menus and gesture interactions.
- Full Markdown semantics and native rich-text editor; undo/redo; selection; persisted autosave, recovery and note conflict policy.
- Folder selection, rename/move/delete, full breadcrumbs, nested previews, pinned strip and sorting, persistent theme/settings, accessibility and localization.
- Actual audio metering/waveform, seek/recording state machine, one playback session coordinator, interruptions/background, side rail, media grid and video controls.
- Persist reminder outbox and reconcile OS schedules. Implement robust attachment reference counting/GC, quotas and missing file recovery.
- Secure text and media vault lifecycle, encrypted-at-rest design for protected data, key recovery threat model, authenticated preview/app-switcher protection and adversarial tests.
## P2 — product extensions
- Import/export Markdown and attachments; share extension; widgets; offline search/index for ordinary notes; optional sync with explicit threat model, no account required for local use.
- Performance: first meaningful render, scroll frame cadence, UI-thread and JS work, memory, battery and media size. Benchmark synthetic notes at 1k/10k/100k after query-window refactor. Test native devices and OS variants.
- Build/release: signed development builds first, EAS and OTA only after distinct app identity, runtime compatibility and release signature/trust decisions. Avoid importing Gym/Openfy OTA identifiers or credentials.
