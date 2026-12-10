import test from 'node:test';import assert from 'node:assert/strict';import {pushLetters,stepLetters,captureScramble} from '../src/domains/letterPhysics.ts';
test('swipe applies local force and spin, not global randomization',()=>{const a={x:20,y:20,vx:0,vy:0,angle:0,spin:0},b={...a,x:200};const p=pushLetters([a,b],15,20,30,3);assert.ok(p[0].vx>0);assert.notEqual(p[0].spin,0);assert.equal(p[1],b);assert.equal(a.vx,0);});
test('movement decays and bounces at bounds',()=>{const p=stepLetters([{x:95,y:20,vx:20,vy:0,angle:0,spin:5}],100,100)[0];assert.equal(p.x,100);assert.ok(p.vx<0);assert.ok(Math.abs(p.vx)<20);assert.equal(p.angle,5);});
test('saved gesture layout preserves only actual normalized positions and contains no glyphs',()=>{const p=captureScramble([{x:30,y:60,vx:0,vy:0,angle:725,spin:0}],100,100);assert.equal(p.length,1);assert.deepEqual(p[0],{x:.3,y:.6,angle:5});assert.deepEqual(Object.keys(p[0]),['x','y','angle']);});
test('wide swipes affect nearby letters and sweep between distant touch samples',()=>{const p={x:150,y:100,vx:0,vy:0,angle:0,spin:0,size:20};assert.ok(pushLetters([p],300,20,300,0)[0].vx>0);const far={...p,y:400};assert.equal(pushLetters([far],300,20,300,0)[0],far);});
test('larger media tiles collide and remain inside the canvas',()=>{const p={x:80,y:80,vx:40,vy:40,angle:0,spin:0,size:56};const next=stepLetters([p],120,120)[0];assert.equal(next.x,64);assert.equal(next.y,64);assert.equal(next.size,56);});
test('letters and media particles separate instead of sticking at identical positions',()=>{
 const p={x:100,y:100,vx:0,vy:0,angle:0,spin:0,width:12,height:16};
 const q={...p,width:8,height:8};const [a,b]=stepLetters([p,q],300,400);
 assert.ok(Math.abs(a.x+a.width/2-b.x-b.width/2)>=(a.width+b.width)/2||Math.abs(a.y+a.height/2-b.y-b.height/2)>=(a.height+b.height)/2);
});
test('colliding particles exchange momentum and retain boundaries',()=>{
 const p={x:40,y:40,vx:8,vy:0,angle:0,spin:0,size:12};
 const q={...p,x:56,vx:-8};const [a,b]=stepLetters([p,q],200,200);
 assert.ok(a.vx<b.vx);assert.ok(a.x>=0&&b.x<=188);
});
