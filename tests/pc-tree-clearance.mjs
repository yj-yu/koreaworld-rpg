// PC placement only. --country runs all inspection centres against the
// original near colliders. --visit checks a full three-kilometre panorama.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ChunkCollider} from '../src/streamer.js';
import {fitTreesToWalls} from '../src/tree-walls.js';
import {treeClearance,fitStreetTrees} from '../tools/pc/world/tree-clearance.mjs';
import {openMap,manifest} from '../tools/pc/world/terrain.mjs';
import {localWorker} from '../tools/pc/world/local-worker.mjs';
import {places} from '../tools/pc/world/visits.mjs';
import {buildRegion} from '../tools/pc/world/region.mjs';

const tree=(x,z,y=10)=>[9,0,0,0,0,9,0,0,0,0,9,0,x,y,z,1];
const roots=new Float32Array([tree(1,1),tree(3,1),tree(5,1),tree(7,1),tree(9,1),tree(11,1),tree(13,1)].flat());
const wall={x0:10,x1:12,z0:0,z1:2,pts:[10,0,12,0,12,2,10,2]};
const deck=(x,y,tag)=>({road:{
  pos:[x-1,y,0,x+1,y,0,x,y,2],idx:[0,1,2],detail:[tag,tag,tag],
}});
// Crossing, walk over asphalt, elevated road, footpath, tunnel, building
// interior, overhanging crown with a clear trunk. Owner order is irrelevant.
for (const reverse of [false,true]) {
  const before=roots.slice(),screen=treeClearance();
  const jobs=[deck(1,10.15,240),deck(3,10,240),deck(3,10.13,1),deck(5,15,240),
    deck(7,10,1),deck(9,5,240),{coll:[wall]}];
  if (!reverse) screen.stand(roots);
  for (const data of reverse?jobs.reverse():jobs) screen.chunk(data);
  if (reverse) screen.stand(roots);
  await screen.finish();
  assert.deepEqual(Array.from({length:7},(_,i)=>screen.hidden(roots,16*i)),[true,false,false,false,false,true,false]);
  assert.deepEqual(roots,before);
}
const sample={coll:[wall],trees1Mats:new Float32Array([tree(11,1),tree(13,1)].flat())};
fitStreetTrees(sample);
assert.equal(sample.trees1Mats.length,16);
assert.ok(sample.trees1Mats[12]>13 && sample.trees1Mats[0]<9);
assert.equal(sample.trees1Mats[5],9);
console.log('[PASS] Original root fit, pavement, grade separation, independent owner order');

if (process.argv.includes('--country')) {
  const map=await openMap(),send=await localWorker(manifest);
  const total={roots:0,roads:0,pavement:0,interiors:0};
  try {
    for (const {key,site:{tile:[tx,tz]}} of places) {
      const collider=new ChunkCollider(),screen=treeClearance(),stands=[];
      await map.prepare(tx,tz);
      await map.dress(await map.mesh(tx,tz));
      let ms=0;
      for (let x=2*tx-1;x<=2*tx+2;x++) for (let z=2*tz-1;z<=2*tz+2;z++) {
        const job={id:1,...await map.cell(x,z,'near')};
        const chunk=await send(job,'built');
        collider.setChunk(chunk.key,chunk.coll,chunk.bounds);
        collider.setRoad(chunk.key,chunk.road,chunk.roadSegs);
        if (Math.floor(x/2)!==tx || Math.floor(z/2)!==tz) continue;
        map.clearTrees(chunk);
        const expected=[chunk.trees0Mats,chunk.trees1Mats].map(m=>{
          const fit=fitTreesToWalls(m?m.slice():m,chunk.coll);
          let step;
          do {step=fit.next();} while (!step.done);
          return step.value;
        });
        const start=performance.now();
        fitStreetTrees(chunk);
        screen.chunk(chunk,job.ch);
        for (const m of [chunk.trees0Mats,chunk.trees1Mats]) if (m?.length) {
          screen.stand(m);stands.push(m);
        }
        ms+=performance.now()-start;
        assert.deepEqual([chunk.trees0Mats,chunk.trees1Mats],expected);
      }
      const start=performance.now();
      await screen.finish({tx,tz,map,send,lod:'near'});
      ms+=performance.now()-start;
      let count=0,roads=0;
      for (const m of stands) for (let i=0;i<m.length;i+=16) {
        const x=m[i+12],y=m[i+13],z=m[i+14];
        const lane=collider.inTrafficLane(x,z,y),inside=collider.hits({x,y,z},0);
        const hidden=screen.hidden(m,i);
        if (hidden!==!!(lane||inside)) assert.fail(JSON.stringify({key,x,y,z,lane,inside,hidden}));
        count++;
        if (lane) roads++;
        else if (inside) total.interiors++;
        else if (collider.kindAt(x,z,false,y)===2) total.pavement++;
      }
      total.roots+=count;total.roads+=roads;
      console.log(key,{count,roads,ms:Math.round(ms*10)/10});
    }
    assert.ok(total.roads && total.pavement && total.interiors);
    console.log('[PASS] Original near collision agreement',total);
  } finally {map.restore();}
}
if (process.argv.includes('--visit')) {
  const folder=mkdtempSync(join(tmpdir(),'KOOP tree clearance '));
  try {
    const {inputs}=await buildRegion(21,86,folder,true,null);
    if (inputs) for (const name of ['src/tree-walls.js','tools/pc/world/tree-clearance.mjs'])
      assert.ok(inputs.includes(name),'Missing placement input '+name);
    const {layout}=JSON.parse(readFileSync(join(folder,'21_86.json')));
    const trees=layout.instances.filter(p=>p.asset.startsWith('models/tree-'));
    const at=(x,z)=>trees.some(({location:[n,e]})=>Math.hypot(21000+e/100-x,86000-n/100-z)<.01);
    assert.ok(at(21703.5293,86944.0391),'Keep the adjacent pavement tree');
    assert.ok(!at(21713.3594,86943.4141),'Clear the neighbouring lane');
    assert.ok(trees.some(t=>t.scale[0]<t.scale[2] && t.scale[1]===t.scale[0]));
    console.log('[PASS] Cheonan panorama',trees.length);
  } finally {rmSync(folder,{recursive:true,force:true});}
}
