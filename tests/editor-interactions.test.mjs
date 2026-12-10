import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scrambleGlyphs,scrambleDisplay} from '../src/domains/editorBlocks.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('lock projects visible glyphs and formatting rather than Markdown markers or file IDs',()=>{
 const source='# Title\n- [x] **Done**\n*Italic* 👩‍💻\n![Photo](tndev-attachment:item-0)\n[Link](https://example.org)';
 const glyphs=scrambleGlyphs(source,18);
 assert.equal(glyphs.map(g=>g.letter).join(''),scrambleDisplay(source));
 assert.equal(scrambleDisplay(source),'Title\n✓ Done\nItalic 👩‍💻\nLink');
 assert.ok(glyphs.some(g=>g.letter==='👩‍💻'));
 assert.ok(glyphs.some(g=>g.weight==='700'&&g.size>18));
 assert.ok(glyphs.some(g=>g.italic));
 assert.ok(glyphs.some(g=>g.strike));
});
test('dock and OK share a centered row; attachment actions are gesture-gated',()=>{
 const editor=read('src/components/organisms/NoteEditor.tsx');
 assert.match(editor,/dockRow:\{height:Metrics.dock,flexDirection:'row',alignItems:'center'/);
 assert.match(editor,/done:\{position:'absolute',right:0,top:0,bottom:0/);
 assert.match(editor,/measure\(bodyRef\)/);
 assert.doesNotMatch(editor,/disabled=\{busy\|\|Boolean\(base.sealed\)/);
 const blocks=read('src/components/organisms/MarkdownEditor.tsx');
 assert.match(blocks,/activateAfterLongPress\(320\)/);
 assert.match(blocks,/menu&&!dragging/);
 assert.doesNotMatch(blocks,/label="Move attachment up"/);
 const lock=read('src/components/organisms/ScrambleGesture.tsx');
 assert.match(lock,/scrambleGlyphs\(text,fontSize\)/);
 assert.match(lock,/<SvgImage/);
 assert.doesNotMatch(lock,/<MediaDust/);
});
test('tab presses are forwarded by fallback navigator and handled by the embedded editor',()=>{
 assert.match(read('src/app/(tabs)/_layout.tsx'),/navigation.emit\(\{type:'tabPress'/);
 assert.match(read('src/components/organisms/NoteEditor.tsx'),/addListener\('tabPress'/);
});
