import test from 'node:test';
import assert from 'node:assert/strict';
import {fragmentOffset,fragmentPoint,mediaOrigin,MEDIA_PARTS,MEDIA_PIECE} from '../src/domains/mediaFragments.ts';
import {assertNote,newNote} from '../src/domains/notes.ts';
test('nine fragments reconstruct the original grid without duplicate coordinates',()=>{
 const coords=Array.from({length:MEDIA_PARTS},(_,i)=>fragmentOffset(i));
 assert.equal(new Set(coords.map(p=>p.x+':'+p.y)).size,9);
 assert.deepEqual(coords.at(-1),{x:2*MEDIA_PIECE,y:2*MEDIA_PIECE});
 const o=mediaOrigin(20,300,200,400);
 assert.ok(o.x>=0&&o.y>=0&&o.x+3*MEDIA_PIECE<=300&&o.y+3*MEDIA_PIECE<=200);
});
test('legacy positions are supported, new layouts contain geometry only',()=>{
 const p={x:.4,y:.3,angle:10},layout=[Array.from({length:9},()=>p)];
 assert.deepEqual(fragmentPoint(layout,undefined,0,4),p);
 assert.ok(fragmentPoint(undefined,[p],0,0).x<p.x);
 assert.deepEqual(assertNote({...newNote('n'),sealed:'v2:placeholder',mediaFragments:layout}).mediaFragments,layout);
});
