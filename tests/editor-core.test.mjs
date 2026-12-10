import test from 'node:test';
import assert from 'node:assert/strict';
import {createEditorCore,tools} from '../src/lib/editor/core.ts';
test('native Blocks API inserts, moves, converts and removes without replacing Markdown storage',()=>{
 let api=createEditorCore('Hello\nWorld',{index:0,start:0,end:0});
 assert.equal(api.blocks.getBlocksCount(),2);
 assert.equal(api.save(),'Hello\nWorld');
 let change=api.blocks.insert('task',{text:'Buy milk'});
 assert.equal(change.source,'Hello\n- [ ] Buy milk\nWorld');
 api=createEditorCore(change.source,{index:1,start:0,end:0});
 assert.equal(api.blocks.toggleTask().source,'Hello\n- [x] Buy milk\nWorld');
 change=api.blocks.move(2);
 assert.equal(change.source,'Hello\nWorld\n- [ ] Buy milk');
 api=createEditorCore(change.source,{index:2,start:0,end:0});
 assert.equal(api.blocks.convert('heading').source,'Hello\nWorld\n# Buy milk');
 assert.equal(api.blocks.delete().source,'Hello\nWorld');
 assert.equal(api.blocks.clear().source,'');
});
test('tool registry and caret navigation work independently of the UI',()=>{
 assert.deepEqual(Object.keys(tools).sort(),['attachment','bullet','code','heading','link','ordered','quote','rule','task','text']);
 const api=createEditorCore('# Title\n- [ ] Task',{index:0,start:0,end:5});
 assert.equal(api.caret.next().index,1);
 assert.equal(api.caret.setToBlock(1,'end').caret,4);
 assert.equal(api.inline.format('bold').source,'# **Title**\n- [ ] Task');
 assert.equal(api.blocks.split().source,'# \n\n- [ ] Task');
});
