import {parallel} from './helpers/road-path.mjs';
import assert from 'node:assert/strict';
import {ChunkCollider} from '../src/streamer.js';
import {roadWorker,terrainY,manifest} from '../scripts/lib/seoul-road-worker.mjs';
import {displayedGround,waterSampler} from '../scripts/lib/displayed-ground.mjs';

const {min,max,hypot,abs,ceil}=Math;
// A split stream cell has a fifth vertex. Its coordinates must never be
// mistaken for a height, even when the tile is far from the origin.
const sample=waterSampler({
  pos:[8000,5,7000, 8010,5,7000, 8000,5,7010, 8010,5,7010, 8005,7,7005],
  idx:[0,2,4, 0,4,1, 1,4,3, 4,2,3]
},8,7);
assert.equal(sample(0,0,8005,7005),7);
assert.equal(sample(0,0,8002.5,7005),6);
assert.equal(sample(1,0,8015,7005),-Infinity);

const sites=[
  [18,14,45,9179,7104,55], [17,13,82,8621,6984,28],
  [22,-11,9,11336,-5394,30], [9,-2,152,4961,-940,33],
  [9,5,1,4799,2520,39],[-23,-1,39,-11091,-131,16],
  [17,5,55,8762,2809,20],[24,10,34,12269,5209,25],
  [-17,5,30,-8000,2968,22],[-7,-4,57,-3369,-1703,15],
  [-29,-5,21,-14122,-2232,17],[-11,5,1,-5025,2585,22],
  [-6,-7,150,-2796,-3359,15],[-3,-8,27,-1355,-3794,16],[0,20,56,412,10008,22]
];
const cuts=[
  [-18,3,-8939.6,1539.6],[-18,3,-8935.5,1546.8],[-16,0,-7543.92,356.08],
  [-21,0,-10270.05,234.2],[11,-13,5676,-6155.4],[-16,3,-7939.98,1997.33],
  [-17,3,-7997.05,1950],[-16,4,-7930,2005.1]
];
const keys=manifest.terrain.tiles.filter(key=>{
  const [a,b]=key.split(',').map(Number);
  return sites.some(([,,,x,z,r])=>abs(a*1000+500-x)<r+510 && abs(b*1000+500-z)<r+510) ||
    cuts.some(([,,x,z])=>abs(a*1000+500-x)<502 && abs(b*1000+500-z)<502);
});
const floorAt=await displayedGround(keys);
const build=await roadWorker({observePavement(){}});
let total=0;
for(const [tx,tz,id,X,Z,radius] of sites){
  const {roads,road}=await build(tx,tz,true),{pts:p,w,c}=roads[id];
  const world=new ChunkCollider();
  world.setRoad(tx+','+tz,road);
  let low=Infinity,high=-Infinity,peak=0,where,count=0;
  for(const off of c<5 ? [-w*.34,0,w*.34] : [0]) {
    let old;
    const line=parallel(Array.from({length:p.length/2},(_,j)=>({pt:[p[2*j],p[2*j+1]]})),off);
    for(let i=1;i<line.length;i++) {
      const {x:a,z:b}=line[i-1],dx=line[i].x-a,dz=line[i].z-b,N=ceil(hypot(dx,dz)*4);
      for(let j=0;j<N;j++) {
        const x=a+dx*j/N,z=b+dz*j/N;
        if(hypot(x-X,z-Z)>radius) {old=undefined;continue;}
        const ground=max(floorAt(x,z),terrainY(x,z));
        const y=world.roadAt(x,z,ground+1,ground);
        if(old!==undefined && abs(y-old)>peak){peak=abs(y-old);where=[x,z].map(Math.round);}
        old=y;
        low=min(low,y-ground);high=max(high,y-ground);
        count++;
      }
    }
  }
  const info=[tx,tz,id,count,low,high,peak,where].join(' ');
  assert.ok(count>=25,info);
  assert.ok(low>.015 && high<.4,'Bank or water level '+info);
  assert.ok(peak<.08,'Step on the bank '+info);
  total+=count;
}
console.log('Bank approaches',sites.length,'sites,',total,'surface samples');

// At a cut bank the rendered surface can fall below the simulation
// terrain, then cross it inside one triangle. Sample both sides of
// those cuts, including the two shared tile edges in the west.
let checked=0;
for(const [tx,tz,X,Z] of cuts) {
  const {road}=await build(tx,tz,true);
  const coll=new ChunkCollider();
  coll.setRoad(tx+','+tz,road);
  let count=0,low=Infinity,high=-Infinity;
  for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++) {
    const x=X+.1*i,z=Z+.1*j;
    const floor=max(terrainY(x,z),floorAt(x,z));
    const y=coll.roadAt(x,z,floor+5,floor);
    if(!Number.isFinite(y))continue;
    count++;
    low=min(low,y-floor);
    high=max(high,y-floor);
  }
  const info=[tx,tz,X,Z,count,low,high].join(' ');
  assert.ok(count>=180,'Missing bank path '+info);
  assert.ok(low>.015 && high<.25,'Bank path clearance '+info);
  checked+=count;
}
console.log('Bank cuts',cuts.length,'sites,',checked,'collision samples');
