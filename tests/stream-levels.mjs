// Both the decoded terrain and the actual render mesh used to contain
// isolated hills of water. Check every wet point in these six reaches.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setHanRiverData} from '../src/hanriver.js';
import {buildTerrainTileMesh} from '../src/streamer.js';
import {terrainY,water} from '../scripts/lib/seoul-road-worker.mjs';
import {waterSampler} from '../scripts/lib/displayed-ground.mjs';

const read=file=>readFileSync(new URL('../public/'+file,import.meta.url));
setHanRiverData(JSON.parse(read('data/han-river.json')));
const {abs,min,max,floor}=Math;
const reaches=[
  // x and z limits, water samples, heights at the two ends in metres
  [-7570,320,-7550,340,6,11.1,12.1],
  [460,4970,480,4980,5,17.5,17.7],
  [1110,7450,1110,7460,2,15.5,15.6],
  [5740,9750,5750,9750,2,17.4,17.8],
  [5620,9920,5630,9920,2,17.4,18.1],
  [5760,9710,5780,9720,4,17.8,18.0]
];
const samplers=new Map();
let total=0;
for(const [x0,z0,x1,z1,n,lo,hi] of reaches) {
  const tx=floor(x0/1000),tz=floor(z0/1000),file='chunks/height_'+tx+'_'+tz+'.bin';
  if(!samplers.has(file)) {
    const {lake}=await buildTerrainTileMesh(read(file),true,true);
    assert.ok(lake,file);
    samplers.set(file,waterSampler(lake,tx,tz));
  }
  const sample=samplers.get(file);
  let count=0;
  for(let x=x0;x<=x1;x+=10)for(let z=z0;z<=z1;z+=10) {
    if(!water(x,z))continue;
    const y=terrainY(x,z),i=x/10-tx*100,j=z/10-tz*100;
    let level=-Infinity,bank=Infinity;
    // A corner can belong to a triangle on any of the four sides.
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++) {
      if(a<=0 && b<=0)level=max(level,sample(i+a,j+b,x,z));
      const u=x+10*a,v=z+10*b;
      if(!water(u,v))bank=min(bank,terrainY(u,v));
    }
    const info=[x,z,y,level,bank].join(' ');
    assert.ok(y>=lo-.01 && y<=hi+.01,'Channel grade '+info);
    assert.ok(Number.isFinite(level) && abs(level-y)<.4,'Rendered water '+info);
    assert.ok(Number.isFinite(bank) && level<bank-.1,'Water above bank '+info);
    count++;
  }
  assert.equal(count,n,'Channel mask '+x0+','+z0);
  total+=count;
}
console.log('Stream levels',reaches.length,'reaches,',total,'water samples');
