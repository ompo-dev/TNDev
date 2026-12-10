import test from 'node:test';import assert from 'node:assert/strict';import {parseMarkdownLines,toggleMarkdownTask,editMarkdownTask,insertMarkdownLine} from '../src/domains/markdown.ts';
test('empty and completed tasks render with real checkbox state without changing the source',()=>{const source='# Title\n- [ ]\n- [x] Done\n+ [ ] Another';const lines=parseMarkdownLines(source);assert.equal(lines[1].kind,'task');assert.equal(lines[1].text,'');assert.equal(lines[2].checked,true);assert.equal(toggleMarkdownTask(source,1),'# Title\n- [x]\n- [x] Done\n+ [ ] Another');assert.equal(toggleMarkdownTask(source,2),'# Title\n- [ ]\n- [ ] Done\n+ [ ] Another');});
test('fenced code stays literal, source line offsets survive and formatting renders',()=>{const s='\x60\x60\x60\n- [ ] not a task\n\x60\x60\x60\n> **Quote**\n1. item\n- [ ] actual';const l=parseMarkdownLines(s);assert.equal(l[0].kind,'code');assert.equal(toggleMarkdownTask(s,1),s);assert.equal(l[1].parts[0].kind,'bold');assert.equal(l[2].kind,'ordered');assert.equal(l[3].index,5);assert.ok(toggleMarkdownTask(s,5).endsWith('- [x] actual'));});
test('inline task editing preserves the underlying Markdown marker and checked state',()=>{const src='- [x] old\n- [ ]';assert.equal(editMarkdownTask(src,0,'new'),'- [x] new\n- [ ]');assert.equal(editMarkdownTask(src,1,'second'),'- [x] old\n- [ ] second');});
test('Enter splits a task, continues unchecked, and exits an empty list',()=>{
 assert.deepEqual(insertMarkdownLine('- [x] one two',0,4),{source:'- [x] one \n- [ ] two',index:1,caret:0});
 assert.deepEqual(insertMarkdownLine('- [ ] ',0,0),{source:'',index:0,caret:0});
 assert.equal(insertMarkdownLine('1. a',0,1).source,'1. a\n2. ');
 assert.equal(insertMarkdownLine('abc',0,1).source,'a\nbc');
});
