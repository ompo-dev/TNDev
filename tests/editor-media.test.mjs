import test from 'node:test';
import assert from 'node:assert/strict';
import {newNote,assertNote} from '../src/domains/notes.ts';
import {attachmentMarkdown,attachmentIds,ensureAttachmentBlocks,insertAttachmentBlocks,reconcileAttachmentBlocks,withoutAttachmentBlocks,linkMarkdown,safeWebUrl} from '../src/domains/editorMedia.ts';
import {createEditorCore} from '../src/lib/editor/core.ts';
import {projectBlocks,mergeEditorBlock} from '../src/domains/editorBlocks.ts';
import {encodeVaultContent,decodeVaultContent} from '../src/domains/vaultMedia.ts';
const items=['image','video','audio','document'].map((kind,i)=>({id:'item-'+i,kind,uri:'attachments/item-'+i+'.bin',name:'File '+i,size:42,mimeType:'application/octet-stream'}));
test('legacy files become real blocks, with no duplicate references',()=>{
 const text=ensureAttachmentBlocks('First\nLast',items);
 assert.deepEqual(attachmentIds(text),items.map(a=>a.id));
 assert.equal(ensureAttachmentBlocks(text,items),text);
 assert.equal(withoutAttachmentBlocks(text),'First\nLast');
 assert.equal(projectBlocks(text).filter(b=>b.kind==='attachment').length,4);
});
test('insert and move media within text; remove only the corresponding file and particle geometry',()=>{
 const note={...newNote('n'),attachments:items,text:insertAttachmentBlocks('First\nLast',items,0),mediaDust:items.map(()=>[{x:.2,y:.3,angle:0}])};
 assert.equal(projectBlocks(note.text)[1].attachmentId,'item-0');
 let api=createEditorCore(note.text,{index:1,start:0,end:0});
 const moved=api.blocks.move(3);assert.deepEqual(attachmentIds(moved.source),['item-1','item-2','item-0','item-3']);
 const next=reconcileAttachmentBlocks(note,moved.source);
 assert.equal(next.attachments.length,4);
 api=createEditorCore(next.text,{index:3,start:0,end:0});
 const removed=reconcileAttachmentBlocks(next,api.blocks.delete().source);
 assert.deepEqual(removed.attachments.map(a=>a.id),['item-1','item-2','item-3']);
 assert.equal(removed.mediaDust.length,3);
 assert.equal(assertNote(removed).attachments[2].name,'File 3');
});
test('attachment refs inside code are not live; legacy migration and insertion avoid unfinished code',()=>{
 const ref=attachmentMarkdown(items[0]),source='~~~\n'+ref;
 assert.deepEqual(attachmentIds(source),[]);
 assert.deepEqual(attachmentIds(ensureAttachmentBlocks(source,items)),items.map(a=>a.id));
 assert.deepEqual(attachmentIds(insertAttachmentBlocks(source,items,1)),items.map(a=>a.id));
 const text=ref+'\n';assert.equal(mergeEditorBlock(text,1).source,text);
});
test('safe links are real blocks and reject executable/file/custom schemes',()=>{
 const url='https://example.org/path';
 const link=linkMarkdown('Example',url);
 assert.equal(projectBlocks(link)[0].url,url);
 assert.equal(projectBlocks(link)[0].kind,'link');
 assert.equal(createEditorCore('a').blocks.insert('link',{text:'Example',url}).source,'a\n'+link);
 for(const bad of ['javascript:alert(1)','file:///secret','data:text/html,foo','https://user:pass@example.org'])assert.equal(safeWebUrl(bad),null);
 assert.throws(()=>linkMarkdown('Bad','javascript:alert(1)'));
});
test('document metadata is retained within authenticated media manifest; sealed note cannot expose file metadata',()=>{
 const ref={id:'doc',kind:'document',fileId:'file',extension:'.pdf',size:42,name:'Private.pdf',mimeType:'application/pdf'};
 assert.deepEqual(decodeVaultContent(encodeVaultContent('Document',[ref])).media[0],ref);
 assert.throws(()=>assertNote({...newNote('n'),sealed:'v3:fake',attachments:[items[3]]}));
});
