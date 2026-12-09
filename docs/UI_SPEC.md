# UI/UX/CX reference contract
The eight supplied iPhone screenshots are the visual reference, not measurements from a running TNDev. Match layout and behavior rather than reproducing arbitrary sample text or status bar content.
## Feed
- Full-bleed background, central Feed header. Left notification control; grouped pinned/ordering controls at right.
- Overdue reminder glass capsule above chronological note cards. Date label centered and visually secondary. Note cards may contain Markdown excerpt, audio player, media preview, timestamps and folder label. Pinned items need a separate compact header/banner without corrupting chronological grouping.
- Quick composer floats above tab bar: expandable text, checklist, protected-note capture, trailing blue microphone when empty and commit action when nonempty. A permission denial must not discard text. The composer should keep draft across navigation and recover after process death in a future autosave pass.
- iOS system tab bar with Feed/Folders/Settings and search-role trigger; Android/web glass fallback with separated search. Do not fake the iOS status bar.
## Folders
- Root: compact folder collection cards, name/icon/count and up to three preview tiles. List/grid toggle, selection and search. Empty folders still show title and zero count.
- Detail: leading back and folder capsule, trailing bookmark and menu, breadcrumb with ancestors, media-first cards and compact text rows. Bottom controls: home/bookmarks, new folder/photo/camera, separate new-note button. Exact one-bar presentation is a later layout refinement.
- Vault: visible folder metadata, lock icon, no plaintext card preview. All contained notes are encrypted and descendants must be vault folders. Media import disabled until encrypted file support.
## Saved item
- Native iOS page sheet, centered title, Close at left, pin + overflow at right. Sheet content fills viewport; vertical scroll handles long notes, keyboard-aware editing; bottom dock floats above safe area.
- Body is dominant. Metadata (created, edited, protection, scheduled date) is secondary and never changes position unexpectedly during keyboard movement.
- Six actions in order: image/video, checklist, voice, audio import, reminder, typography. Capture state replaces/updates toolbar visibly; prohibit closing while recording is active. Respect OS permissions; clear failure message and retry.
- Markdown V0 source editor + safe preview: headings, emphasis, inline code, bullet lists and interactive task checkboxes. Future native inline rich editing, selection menu, tables, code blocks, links and undo/redo. Typography panel V0 step controls; target vertical swipe/ruler as in screenshots.
- Protected note reveal: scatter decorative glyphs independently of note content; a successful native authentication and AES-GCM decryption gate reveal. Never display actual scrambled secret characters before auth. Re-lock on background, including encrypted in-memory draft for existing protected notes. Animation to the real note and app-switcher protection require device tests.
- Audio V0 native recording/import/playback and segmented progress. True waveform from sampled audio/metering, transcription and side control rail are later refinements; do not present decorative bars as a waveform.
## Visual tokens
iOS use system typography/SF Symbols/SwiftUI controls where available. Design palette adapted from original Gym tokens: background dark #191714, card dark #1D1D1F, light #EFEFF4, card light #FFFFFF, primary blue #0098F7, pin warm amber, overdue rose. Rounded cards 22–29 pt, capsule radius 999, action targets 44–48 pt. Platform color scheme changes must preserve readable contrast. Actual iOS Liquid Glass is selected via .ios.tsx; fallback uses tinted blur/border. Exact corner radii, opacity, keyboard behavior, native animation and spacing require screenshot calibration at matching viewport/OS.
## Visual acceptance
Compare iOS device screenshots for light/dark Feed, Folders root/detail, note with text/attachments, locked preview/reveal, reminder, recording, typography, keyboard, menu, and empty/error states. Android and web screenshots verify platform adaptations, not pixel equivalence with iOS. Use synthetic data only. Record OS, viewport, font scale, theme, app revision and screenshot path. Do not assert 1:1 until comparison is completed.
