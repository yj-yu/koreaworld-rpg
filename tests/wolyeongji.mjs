// The Wolyeongji loop, pavilion and east path in Dream Forest.
// Walk the actual collision surface at quarter metre intervals.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ChunkCollider} from '../src/streamer.js';
import {decodeChunk,decodeTerrainOverview} from '../src/chunk-format.js';
import {manifest,roadWorker,terrainY,water} from '../scripts/lib/seoul-road-worker.mjs';
import {displayedGround} from '../scripts/lib/displayed-ground.mjs';

const read=file=>readFileSync(new URL('../public/chunks/'+file,import.meta.url));
const {abs,hypot,max,min,ceil}=Math;
const key='11,-13',raw=decodeChunk(read(manifest.chunks[key].file));
const pavilion=raw.buildings.find(b=>abs(b.pts[0]-5679.7)<.1 && abs(b.pts[1]+6146.5)<.1);
assert.ok(pavilion,'Check the pavilion footprint');
const corners=[];
for(let i=0;i<pavilion.pts.length;i+=2)corners.push(terrainY(pavilion.pts[i],pavilion.pts[i+1]));
assert.ok(max(...corners)-min(...corners)<1,'Pavilion corner range '+corners.join(' '));

const lake=terrainY(5670,-6140);
assert.ok(water(5670,-6140) && abs(lake-37.6)<.01);
for(const [x,z] of [[5680,-6140],[5690,-6110],[5700,-6090]]) {
  assert.ok(water(x,z) && abs(terrainY(x,z)-lake)<.01,'Lake mask '+x+','+z);
}
for(const [x,z,h] of [[5670,-6160,38.9],[5710,-6090,38],[5720,-6140,48.2]]) {
  assert.ok(!water(x,z) && abs(terrainY(x,z)-h)<.01,'Preserve bank '+x+','+z);
}
const o=decodeTerrainOverview(read('terrain_overview.bin'));
const q=(5700-o.x0)/o.cell+(-6100-o.z0)/o.cell*o.nx;
assert.ok(abs(o.heights[q]-terrainY(5700,-6100))<.01,'Distant view and shoreline agree');

const floorAt=await displayedGround(['5,-7']);
const build=await roadWorker({observePavement(){}});
const {roads,road}=await build(11,-13,true);
const coll=new ChunkCollider();
coll.setRoad(key,road);
let count=0;
for(const [X,Z,bridge] of [
  [5684.3,-6138.8,true],[5679.5,-6141.9,true],[5696.7,-6109.8,false],
  [5677.7,-6143.2,false],[5681.1,-6146.7,false],[5684.9,-6149.2,false],[5680.8,-6152.5,false]
]){
  const path=roads.find(r=>r.c===7 && !!(r.flags&1)===bridge &&
    abs(r.pts[0]-X)<.1 && abs(r.pts[1]-Z)<.1 && r.pts.at(-1)<-6120);
  assert.ok(path,'Missing footpath '+X+','+Z);
  const p=path.pts;
  let length=0,prev;
  for(let i=2;i<p.length;i+=2) {
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],d=hypot(dx,dz),n=ceil(d*4);
    length+=d;
    for(let j=prev==null?0:1;j<=n;j++) {
      const x=p[i-2]+dx*j/n,z=p[i-1]+dz*j/n;
      const ground=max(terrainY(x,z),floorAt(x,z));
      const y=coll.roadAt(x,z,ground+1,ground);
      const info=[x,z,y,ground].join(' ');
      assert.ok(Number.isFinite(y) && y>ground && y<ground+.35,'Walking surface '+info);
      if(prev!=null)assert.ok(abs(y-prev)<.34*d/n,'Steep section '+info);
      prev=y;
      count++;
    }
  }
  assert.ok(length>4,'Short path');
}
assert.ok(count>480,'Route coverage '+count);
console.log('Dream Forest lakeside',count,'collision samples,',corners.length,'building corners');
