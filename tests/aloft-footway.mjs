// Check the C7 surface and collisions in the real worker. This connector
// ends at a road graph node, so only test pavement away from the C2 curb.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { decodeChunk, decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const read=p=>readFileSync(new URL('../public/chunks/'+p,import.meta.url));
const bin=n=>Uint8Array.from(read(n+'.bin')).buffer;
const worker=new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self={postMessage:m=>{result=m;},location:{href:worker.href}};
await import(worker.href);
function send(data){
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
}
send({type:'init',tables:WORKER_TABLES,overview:decodeTerrainOverview(bin('terrain_overview')),
  grid:JSON.parse(read('manifest.json')).grid});
const {roads}=decodeChunk(bin('c_0_0'));
const tile=send({type:'build',lod:'near',buffer:bin('c_0_0'),demBuf:bin('height_0_0'),
  extraDemBufs:['height_-1_0','height_0_-1','height_-1_-1'].map(bin)});
delete globalThis.self;
const coll=new ChunkCollider();
coll.setChunk('0,0',tile.coll);
coll.setRoad('0,0',tile.road,tile.roadSegs);
const candidates=tile.roadSegs.filter(r=>r.c===7 && Math.hypot(r.pts[0][0]-352,r.pts[0][1]-458.7)<.01);
assert.equal(candidates.length,1);
const [{w,pts}]=candidates;
assert.ok(w===2.6 && pts.length>=7);
const [xEnd,zEnd]=pts.at(-1);
assert.ok(Math.hypot(xEnd-318.9,zEnd-455.3)<.01);
assert.ok(roads.some(r=>r.c===2 && r.pts.some((v,j)=>j%2===0 && v===xEnd && r.pts[j+1]===zEnd)));

let min=Infinity,max=-Infinity;
let length=0, samples=0, supported=0, blocked=0,covered=0, sweep=0;
for(let k=1;k<pts.length;k++){
  const [x0,z0]=pts[k-1],dx=pts[k][0]-x0,dz=pts[k][1]-z0;
  const len=Math.hypot(dx,dz),steps=Math.ceil(len/.08);
  length+=len;
  for(let i=0;i<steps;i++){
    const t=(i+.5)/steps,px=x0+dx*t,pz=z0+dz*t;
    if(coll.hits({x:px,z:pz},w/2)) covered+=len/steps;
    if(coll.hits({x:px,z:pz},.34)) blocked+=len/steps;
    for(const offset of [-.85,0,.85]){
      const x=px+dz*offset/len,z=pz-dx*offset/len;
      if(coll.push({x,z},.34)) sweep++;
      if(Math.hypot(x-xEnd,z-zEnd)>9 && Math.hypot(x-352,z-458.7)>1){
        samples++;
        // Narrow paths use det < 1, unlike sidewalkAt's raised curbs.
        const y=coll.roadAt(x,z);
        if(Number.isFinite(y)){
          const rise=y-heightAt(x,z);
          min=Math.min(min,rise); max=Math.max(max,rise); supported++;
        }
      }
    }
  }
}
console.log('Namdaemun-ro hotel path', {length,blocked,covered,sweep,samples,supported,min,max});
assert.equal(blocked,0);
assert.equal(covered,0);
assert.equal(sweep,0);
assert.ok(samples>850 && supported===samples);
assert.ok(min>0 && max<.145,'path below ground or floating');
