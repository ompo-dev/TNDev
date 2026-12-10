# TNDev native block editor

Reference: https://github.com/codex-team/editor.js/tree/d45c1b1ffd2dcf277fb1199949aad2673433dc39 (Apache-2.0). Inspected types/api/blocks.d.ts, types/api/caret.d.ts, types/tools/block-tool.d.ts, src/components/modules/api/blocks.ts and blockEvents.ts. The TNDev implementation is a new TypeScript adaptation of the public API and event model, not a byte-for-byte port or a bundled copy of Editor.js.

## Mapping
- Blocks API / BlockManager -> src/lib/editor/core.ts: insert, convert, delete, move, update, split, merge, get by index, clear, save. Markdown is authoritative; block positions are derived, not persisted IDs.
- Tool registry -> ten built-in Markdown tool types, including local attachment blocks and external links.
- BlockEvents / Caret -> native input events and selection offsets, no HTML or DOM.
- Saver -> existing NoteEditor persistence and protected-note lifecycle. No second database or plaintext cache.
- Toolbar / Toolbox / Tunes -> existing ActionMenu, GlassGroup, IconAction and SF Symbols.
- Markdown projection -> src/domains/editorBlocks.ts: structural prefixes, inline delimiter mapping, split/merge, formatting and paste.

## Multimedia blocks

Images, videos, audio and documents are stored in the existing attachment repository and referenced in Markdown with stable local attachment IDs. Legacy notes acquire missing references on opening without duplicating files. Moving blocks changes their Markdown position, not file identity; removing the last reference removes the corresponding attachment association. Document names and MIME types belong to the authenticated vault manifest when protected. Only HTTP/HTTPS external link blocks are accepted; no remote content is automatically fetched. The document action exports through the iOS share sheet, Android directory picker or browser download; protected documents cannot be exported from the editor. Embedded PDF/Office rendering is not implemented.

Verified in the browser with actual PNG, WAV, WebM and TXT fixtures, link insertion, persistence and reopening. iOS-specific playback, document sharing, vault and keyboard behavior still require device testing.

Native adapter uses attributed Text children in Fabric TextInput. Web uses a focused projected plain-text field and rendered inline preview on blur, rather than pretending to have native attributed editing. The editor no longer has a document-wide source mode. Full Editor.js plugin ABI, arbitrary nested block trees, HTML paste, persistent block IDs, undo history, and native IME/selection parity are not yet implemented. Fenced code remains line-oriented. Native device verification is required.
