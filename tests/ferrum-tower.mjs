// An open crown should preserve a view of the sky above the stepped
// roofs. Check the actual GLB, independent of the generation script.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const id='ferrum-tower', json=p=>JSON.parse(readFileSync(p+'.json'));
const {meta,farShapes}=json('public/data/landmarks-meta');
const matches=meta.filter(m=>m.id===id);
assert.equal(matches.length,1);
const [tower]=matches, source=json('contributions/assets/'+id);
assert.equal(source.name,json('public/i18n/en')[tower.name]+' ('+tower.name+')');
assert.deepEqual(source.files,[tower.glb]);
assert.ok(tower.approxFacade && tower.approxDims && tower.inline && tower.walkableRoof && tower.far);
const {origin}=json('public/chunks/manifest');
const cx=(tower.lon-origin.lon)*origin.kx, cz=(origin.lat-tower.lat)*origin.kz;
assert.ok(Math.hypot(cx-525,cz+72)<.001);

const low=decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[329];
assert.equal(low.h,19);
assert.equal(low.pts.length,36);
const outline=Array.from({length:18},(_,i)=>[low.pts[2*i],low.pts[2*i+1]]);
const mean=fn=>outline.reduce((s,p)=>s+fn(...p),0)/outline.length;
const ground=Math.min(heightAt(mean(x=>x),mean((x,z)=>z)),mean(heightAt));
const dem=json('public/data/world-static').landmarkDemY[id];
assert.ok(Math.abs(dem-heightAt(cx,cz))<.01 && Math.abs(ground-dem-tower.yOff)<.015);

const glb=readFileSync('public/'+tower.glb);
const {issues}=await validateBytes(glb);
assert.equal(issues.numErrors+issues.numWarnings,0);
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
const root=(await io.readBinary(glb)).getRoot();
assert.equal(root.listTextures().length,0);
let tris=0, draws=0, warm=0;
const decks=[119,115,121], area=new Map(decks.map(h=>[h,0])), vertices=[];
for(const node of root.listNodes()) for(const p of node.getMesh().listPrimitives()) {
  const pos=p.getAttribute('POSITION'), matrix=node.getWorldMatrix(), idx=p.getIndices().getArray();
  draws++;
  tris+=idx.length/3;
  const [r,g,b]=p.getMaterial().getEmissiveFactor();
  if (r>g && g>b && b>0) warm+=idx.length/3;
  const start=vertices.length;
  for(let i=0;i<pos.getCount();i++) {
    const v=pos.getElement(i,[]);
    const [x,h,z]=[0,1,2].map(j=>Math.round(1000*(matrix[j]*v[0]+matrix[j+4]*v[1]+matrix[j+8]*v[2]+matrix[j+12]))/1000);
    assert.ok(h>=4.8 && h<=tower.h && Math.hypot(x,z)<tower.r);
    vertices.push([x,h,z]);
  }
  for(let i=0;i<idx.length;i+=3) {
    const [x,h,z]=vertices[start+idx[i]], [a,t,b]=vertices[start+idx[i+1]], [c,u,d]=vertices[start+idx[i+2]];
    if (h!==t || h!==u || !area.has(h)) continue;
    // The steel fins also close at deck height. Their tiny shelves
    // extend outboard of the load-bearing perimeter.
    const rim=tower.coll[decks.indexOf(h)].pts;
    if(![[x,z],[a,b],[c,d]].every(([s,t])=>rim.some(([r,v])=>Math.hypot(s-r,t-v)<.006))) continue;
    const surface=((b-z)*(c-x)-(a-x)*(d-z))/2;
    assert.ok(surface>0,'landing deck faces down');
    area.set(h,area.get(h)+surface);
  }
}
assert.equal(tower.coll.length,decks.length);
for (const [i,h] of decks.entries()) {
  const {pts,h:top}=tower.coll[i];
  assert.ok(Math.abs(top-h-tower.yOff)<.001);
  assert.ok(farShapes[id].some(([type,,y,,,dy,,yaw])=>type==='b' && yaw===0 && y+dy===h));
  for(const [a,b] of pts)
    assert.ok(vertices.some(([x,y,z])=>h===y && Math.hypot(a-x,b-z)<.006));
  const poly=pts.reduce((sum,[a,b],j)=>{
    const [c,d]=pts[(j+1)%pts.length];
    return sum+(a*d-b*c)/2;
  },0);
  assert.ok(Math.abs(poly-area.get(h))<.1,'roof collision and mesh differ at '+h+' m, '+poly+' vs '+area.get(h));
}
assert.equal(tower.h,128);
assert.ok(vertices.some(([x,h,z])=>x<-19 && h===128 && z>27),'missing southwest peak');
assert.ok(vertices.every(([x,h,z])=>h<=121.2 || z>3 && h<=128.15-.15*(x+19.8)),'lost east slope');
assert.ok(vertices.every(([x,h,z])=>h<=121.2 || !(x>1 && x<23 && z>6 && z<24)),'covered the landing deck');
const packed=gzipSync(glb).length;
assert.ok(warm>100 && draws<=3 && tris<10000 && glb.length<400000 && packed<130000);
console.log('[PASS] Ferrum Tower', {tris,draws,bytes:glb.length,packed});
