// node tests/pc-street-reach.mjs --atlas out/pc-ue/Unreal
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHUNK_SIZE as c,TERRAIN_TILE_SIZE as size } from '../src/chunk-format.js';
import { inspectionStreets,streetSearch } from '../tools/pc/world/street-reach.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { origin } from '../tools/pc/world/player.mjs';
import { openPhysics } from '../tools/pc/world/physics.mjs';
import { selectedMap } from '../tools/pc/world/map-tiles.mjs';

assert.throws(()=>inspectionStreets(0,0,{x:NaN,z:2}),/focus/);
assert.throws(()=>inspectionStreets(-1,-1,{x:0,z:-2}),/focus/);
assert.ok(c>=streetSearch+200);
let promoted=0;
for (const {site} of places) {
  const [tx,tz]=site.tile,near=inspectionStreets(tx,tz,site),single=inspectionStreets(tx,tz);
  for (let i=tx*2-2;i<tx*2+4;i++) for (let j=tz*2-2;j<tz*2+4;j++) {
    const core=Math.floor(i/2)===tx && Math.floor(j/2)===tz;
    assert.equal(single(i,j),core);
    if (core) assert.ok(near(i,j));
    if (near(i,j) && !core) promoted++;
  }
  // Sample every approach at the maximum search distance, on both
  // sides of each meridian and each horizontal tile boundary.
  for(let i=0;i<360;i++) {
    const a=i*Math.PI/180,d=streetSearch+200-.001;
    assert.ok(near(Math.floor((site.x+d*Math.cos(a))/c),Math.floor((site.z+d*Math.sin(a))/c)));
  }
}
assert.ok(promoted>1 && promoted<places.length*12);
const arg=process.argv.indexOf('--atlas');
if (arg>=0) {
  const source=selectedMap();
  const registry=JSON.parse(readFileSync(join(process.argv[arg+1],'Visits','Index.json')));
  assert.equal(registry.mapSource,source,'Select the same KOOP_MAP_PACK used to generate the inspection atlas');
  for (const key of ['sejong','daegu']) {
    const {site}=places.find(p=>p.key===key);
    const [tx,tz]=site.tile;
    const game=await openPhysics({...origin({place:key}),utcMs:Date.UTC(2026,8,12,5)});
    try {
      const {pos}=game.st;
      const x=pos.x-size*tx,z=pos.z-size*tz;
      // The bundled offline roads intentionally exercise two cross-border
      // approaches. A local map can supply a closer road in the same tile.
      const crossed=x<0 || x>=size || z<0 || z>=size;
      if (!source) assert.ok(crossed,'expected offline cross-border street');
      assert.ok(inspectionStreets(tx,tz,site)(Math.floor(pos.x/c),Math.floor(pos.z/c)));
      const raw=readFileSync(join(process.argv[arg+1],'Visits','Regions',tx+'_'+tz+'.kwr'));
      assert.equal(raw.toString('ascii',0,4),'KWR1');
      const onTerrain=Math.abs(game.ground.heightAt(pos.x,pos.z)-pos.y)<.001;
      let walk=0,points=0,ground=Infinity;
      for(let p=16;p<raw.length;) {
        const kind=raw.readUInt32LE(p),n=raw.readUInt32LE(p+4),at=p+8;
        p=at+n;
        if(kind!==2 && !(onTerrain && kind===0))continue;
        const v=raw.readUInt32LE(at+4),i=raw.readUInt32LE(at+8),first=at+16,index=first+56*v;
        const info=j=>{
          const a=first+56*j;
          return [raw.readFloatLE(a+4)/100-x,-raw.readFloatLE(a)/100-z,raw.readFloatLE(a+8)/100,raw.readFloatLE(a+32)];
        };
        if(kind===2)for(let j=0;j<v;j++) {
          const [u,w,,tag]=info(j);
          if(Math.hypot(u,w)>120)continue;
          points++;
          if(tag>=1 && tag<1.5)walk++;
        }
        if(kind!==(onTerrain?0:2))continue;
        const vertex=j=>info(raw.readUInt32LE(index+4*j));
        for(let j=0;j<i;j+=3) {
          const [a,b,d]=[vertex(j),vertex(j+1),vertex(j+2)];
          // Bundled Sejong starts on a pavement, Daegu on the carriageway.
          // The cached map can move either to a shoulder on the terrain.
          if (!source && key==='sejong' && (a[3]<1 || a[3]>=1.5))continue;
          const X=b[0]-a[0],Z=b[1]-a[1],U=d[0]-a[0],V=d[1]-a[1],det=X*V-U*Z;
          if (Math.abs(det)<1e-8)continue;
          const u=(U*a[1]-a[0]*V)/det,w=(a[0]*Z-X*a[1])/det;
          if(u>=-.0001 && w>=-.0001 && u+w<=1.0001)
            ground=Math.min(ground,Math.abs((1-u-w)*a[2]+u*b[2]+w*d[2]-pos.y));
        }
      }
      assert.ok(walk>30 && points>100,key+' missing near street');
      if (!source) assert.equal(onTerrain,false,'expected offline road surface');
      assert.ok(ground<.04,key+' standing height '+ground);
      console.log(key,{walk,points,crossed,onTerrain,shoeGap:ground});
    } finally { game.close(); }
  }
}
console.log('[PASS] Inspection streets, negative tiles and original street approaches',{promoted});
