// Jamsil Sigma Tower: a slab under a pointed roof, pink bays behind it, a lower house with a bowed front. Fine near by, light from 170 m on.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p)), id='jamsil-sigma-tower';
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const m=json('data/landmarks-meta.json').meta.find(m=>m.id===id), O=json('chunks/manifest.json').origin;
assert.ok(m?.approxDims&&m.approxFacade&&m.far&&!m.yOff); assert.equal(m.name,'잠실시그마타워'); assert.equal(json('i18n/en.json')[m.name],'Jamsil Sigma Tower');
// Metres along the street front from its right end, and back from it: the same turn as in gen-office-towers.mjs.
const top=(a,d)=>{const x=29.9-.922*a-.389*d,z=8.1+.389*a-.922*d;return Math.max(0,...m.coll.filter(c=>inside(c.pts,x,z)).map(c=>c.h));};
assert.ok(top(26,8)>115&&top(26,8)<118,'the slab carries the roof');
assert.ok(top(48,25)>100&&top(48,25)<108&&top(5,20)>100&&top(5,20)<108,'bays behind both ends stop below it');
assert.ok(top(26,-1)>34&&top(26,-1)<41,'the lower house bows out to the street');
assert.equal(top(22,24),0,'the yard between the rear bays is open'); assert.equal(top(26,-6),0,'the pavement is free');

const x=(m.lon-O.lon)*O.kx,z=(O.lat-m.lat)*O.kz, b=decodeChunk(read('chunks/c_21_11.bin')).buildings[19];
assert.ok(b.h<=10,'the old block is gone');
for(let i=0;i<b.pts.length;i+=2)assert.ok(m.coll.some(c=>c.h>b.h&&inside(c.pts,b.pts[i]-x,b.pts[i+1]-z)),'old wall outside the model');

const manifest=JSON.parse(readFileSync(`contributions/assets/${id}.json`,'utf8')); assert.equal(manifest.license,'CC-BY-SA-4.0'); assert.deepEqual(manifest.files,[m.glb]); assert.ok(existsSync('public/'+m.glb));
const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(m.glb))).getRoot().listNodes().filter(n=>n.getMesh());
const total=nodes.map(n=>n.getMesh().listPrimitives()[0].getIndices().getCount()), kept=nodes.map((n,i)=>n.getExtras().standardCount??total[i]), sum=a=>a.reduce((x,y)=>x+y,0)/3;
assert.equal(nodes.length,2); assert.ok(sum(total)>5000&&sum(total)<7200&&sum(kept)<3700,`${sum(total)} near, ${sum(kept)} far`);
console.log('jamsil sigma tower ok');
