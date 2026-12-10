import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBlocks,editBlockDisplay,splitEditorBlock,mergeEditorBlock,formatEditorSelection} from '../src/domains/editorBlocks.ts';
test('complete block commands hide their markup immediately without changing Markdown storage',()=>{
 let result=editBlockDisplay('',0,'# ');
 assert.equal(result.source,'# ');assert.equal(projectBlocks(result.source)[0].kind,'heading');assert.equal(result.caret,0);
 result=editBlockDisplay(result.source,0,'Heading');
 assert.equal(result.source,'# Heading');assert.equal(projectBlocks(result.source)[0].display,'Heading');
 result=editBlockDisplay('',0,'- ');
 assert.equal(projectBlocks(result.source)[0].kind,'bullet');
 result=editBlockDisplay(result.source,0,'[ ]');
 assert.equal(result.source,'- [ ] ');assert.equal(projectBlocks(result.source)[0].kind,'task');
 result=editBlockDisplay(result.source,0,'Task');
 assert.equal(result.source,'- [ ] Task');assert.equal(projectBlocks(result.source)[0].display,'Task');
});
test('inline command completion hides delimiters and preserves styled runs',()=>{
 const r=editBlockDisplay('Hello **world*',0,'Hello **world**');
 assert.equal(r.source,'Hello **world**');assert.equal(r.caret,11);
 const block=projectBlocks(r.source)[0];assert.equal(block.display,'Hello world');assert.equal(block.runs.at(-1).kind,'bold');
 assert.equal(editBlockDisplay(r.source,0,'Hello World').source,'Hello **World**');
 assert.equal(editBlockDisplay(r.source,0,'Hello ').source,'Hello ');
 assert.equal(editBlockDisplay(r.source,0,'Hello world!').source,'Hello **world**!');
});
test('Enter continues lists, splits selected content, ends empty lists and starts normal paragraph after heading',()=>{
 assert.deepEqual(splitEditorBlock('- [x] one two',0,4),{source:'- [x] one \n- [ ] two',index:1,caret:0});
 assert.equal(splitEditorBlock('- [ ] ',0,0).source,'');
 assert.equal(splitEditorBlock('1. One',0,3).source,'1. One\n2. ');
 assert.equal(splitEditorBlock('# Title',0,5).source,'# Title\n');
 assert.equal(splitEditorBlock('**hello**',0,2).source,'**he**\n**llo**');
 assert.equal(splitEditorBlock('abcdef',0,2,4).source,'ab\nef');
});
test('toolbar formatting and multiline paste preserve underlying text',()=>{
 assert.equal(formatEditorSelection('one two',0,0,3,'bold').source,'**one** two');
 assert.equal(formatEditorSelection('one',0,0,3,'heading').source,'# one');
 assert.equal(editBlockDisplay('',0,'# Title\n- [ ] Task').source,'# Title\n- [ ] Task');
 assert.equal(editBlockDisplay('',0,'# Title\n- [ ] Task').index,1);
 assert.equal(mergeEditorBlock('a\nb',1).source,'ab');
 assert.equal(mergeEditorBlock('- [ ] ',0).source,'');
});
