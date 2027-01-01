// Keep elevated guardrails and planting beds on the deck. This uses both
// landmark loading paths and the spatial index, without a renderer or network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { Scene } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { arrivalLevels, canLeave, settleArrival } from '../src/arrival.js';
import { roofStop } from '../public/interact/city-interact.js';
import { THINGS } from '../public/ui/things-to-do.js';
import { xz } from '../public/visit/places.js';

// Many pieces of one stepped landmark lie in the same 32 m cell.
// Do not project the point onto unrelated slopes. A Float32 corner can
// round outside the original double-precision box in the countryside.
{
  const roofs = new ChunkCollider(), x = 131072.005;
  let slopes = 0;
  const roof = (u,v) => ({
    pts:new Float32Array([u,v, u+2,v, u+2,v+2, u,v+2]),
    x0:u, x1:u+2, z0:v, z1:v+2, top:24, low:20, walkableRoof:true,
    get ridge() { slopes++; return [u,v,u+2,v,2,2]; }
  });
  const near = roof(x,5);
  roofs.addExtra([near, ...Array.from({length:55}, (_,i) => roof(x+4+i%8*3, 3+Math.floor(i/8)*3))]);
  assert.equal(roofs.roofAt(131072.001,6,Infinity),23);
  assert.equal(roofs.lastRoof,near);
  assert.equal(slopes,1,'only the slope at the landing point is needed');
  assert.equal(roofs.roofAt(x+1,6,Infinity,.6,19),-Infinity);
  assert.equal(roofs.lastRoof,null);
  assert.equal(roofs.roofAt(x+1,6,22),-Infinity);
  assert.equal(roofs.roofAt(x+4.5,4,Infinity),23);
}

const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const base = { inline:1, glb:1, r:120, h:18, near:100, pre:0, ry:Math.PI/2, lat:0, lon:0,
  plat:[{pts:[[-2,-10],[7,-10],[7,0],[-2,0]], h:8}] };
const boxes = [
  [1,9,-.1,.1,9.1,null,8], // local +X travels toward world -Z
  { pts:[[4,4],[6,4],[6,6],[4,6]], h:8.8, low:8 },
  [-2,2,10,11,8.6,0,7.9], // explicit zero yaw overrides landmark yaw
  [-6,-4,9,11,7,0], // pier
  { pts:[[-10,-1],[-9,-1],[-9,1],[-10,1]], h:2, low:0, ry:0 },
];
const cave = pack.meta.find(e => e.id === 'cave-samcheok-hwanseongul');
const {hero, meta, demY} = JSON.parse(readFileSync('scripts/regional-landmarks/gangwon/r3-caves.json'))
  .landmarks.find(e => e.hero.id === 'cave-jeongseon-hwaam');
const hwaam = pack.meta.find(e => e.id === hero.id);
assert.deepEqual(hwaam.plat, meta.plat);
const [hx,hz] = xz(hero.lat,hero.lon);
pack.meta = [
  {...base, id:'rail-inline', coll:boxes, kr:1},
  {...base, id:'rail-lazy', lon:180, collF:1, walkableRoof:1},
  {...base, ...cave, inline:1, kr:1, lon:179496, lat:-27072},
  {...hero, ...hwaam, inline:1, lon:hx, lat:-hz},
];
const {document,fetch} = globalThis;
let release, lm;
const pending = new Promise(resolve => {release=resolve;});
const coll = new ChunkCollider();
let terrain;
try {
  globalThis.fetch = async url => {
    if (url==='data/landmarks-meta.json') return Response.json(pack);
    assert.equal(url,'data/lm-coll/rail-lazy.json');
    await pending;
    return Response.json(boxes);
  };
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement:()=>({getContext:()=>({
    fillRect(){},createLinearGradient:()=>({addColorStop(){}}),
  })}) };
  const {createLandmarkManager} = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({scene:new Scene(), coll, origin:{lat:0,lon:0,kx:1,kz:1},
    hasTerrainAt:()=>terrain!=null, heightAt:()=>terrain, nearScale:()=>.6});
  const [direct,lazy,hwanseon,yard] = lm.entries;
  for (const e of lm.entries) e.retryAt=Infinity; // independent of GLB download
  const far = Array.from({length:48},(_,i)=>({x0:600+i,x1:601+i,z0:10,z1:11,top:20}));
  coll.addExtra(far);
  const hit = (x,z,y,r=.35) => coll.push({x,z},r,y)?.b;
  const check = ({x,y,footprints:[rail,bed,side,pier,zero]}) => {
    const deck = lm.platformAt(x,-3,y+8,1.2);
    assert.equal(deck,y+8);
    assert.equal(lm.platformAt(x,-3,y,3.2),-Infinity,'vehicle stays on lower road');
    for (const sign of [-1,1]) {
      const p = {x:x+sign*.2,z:-3};
      assert.equal(coll.push(p,.35,deck+.5)?.b,rail);
      assert.ok(Math.abs(p.x-x-sign*.46)<.001 && p.z===-3,'pushed along the correct normal');
    }
    for (const [dx,z,b] of [[0,-3,rail],[5,-5,bed],[0,10.5,side]]) {
      assert.equal(hit(x+dx,z,y+.6,2.6),undefined,'bus below deck');
      assert.equal(hit(x+dx,z),undefined,'ground-only push');
      assert.ok(!coll.hits({x:x+dx,z},.35),'ground prop placement');
      assert.equal(hit(x+dx,z,y+8.5),b,'walker on deck');
      assert.equal(hit(x+dx,z,b.low-.01),undefined);
      assert.equal(hit(x+dx,z,b.low),b);
      assert.equal(hit(x+dx,z,b.top),b);
      assert.equal(hit(x+dx,z,b.top+.01),undefined);
    }
    assert.equal(hit(x-5,10,y+.5),pier);
    assert.ok(coll.hits({x:x-5,z:10},.35),'ordinary pier');
    assert.equal(hit(x-9.5,0,y-.01),undefined);
    assert.equal(hit(x-9.5,0,y),zero);
    assert.equal(hit(x+3,0,y+8.5),undefined,'rotation');
    assert.equal(coll.roofAt(x,-3,rail.top),rail.top,'a visitor can stand on the narrow rail');
    assert.equal(coll.roofAt(x,-3,deck),-Infinity,'the deck does not lift walkers onto the rail');
    assert.equal(rail.low,y+8);
    assert.equal(bed.top,y+8.8);
    assert.equal(zero.low,y);
  };
  check(direct);
  // The deck crosses the X cell boundary and ends exactly at the Z boundary.
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    assert.equal(lm.platformAt(x, z), z < 0 ? direct.y + 8 : -Infinity);
    assert.equal(lm.platformAt(x, z, Infinity, 2.8, true), -Infinity, 'a deck is not paving');
  }
  assert.equal(lm.platformAt(-9999, 9999), -Infinity);
  // The activity app arrives on the paved terrace at the cave entrance.
  // Resolving the sides against the raw terrain would eject the visitor.
  const [,lat,lon] = THINGS.flatMap(([, rows]) => rows).find(([label]) => label === '동굴 탐험')[2]
    .find(([name]) => name === '화암동굴');
  const [px,pz] = xz(lat,lon);
  const floor = (x,z,y) => Math.max(terrain,lm.platformAt(x,z,y));
  for (const height of [demY,demY+3]) {
    terrain=height;
    for(let i=0;i<30;i++) lm.update({x:px,z:pz});
    assert.equal(yard.y,height);
    const p={x:px,z:pz};
    settleArrival(coll,p,floor);
    assert.ok(Math.hypot(p.x-px,p.z-pz)<.01,'keep the Hwaam ticket booth in reach');
    assert.equal(p.y,height+2.71);
    const [foot,top] = arrivalLevels(coll,p,floor);
    assert.ok(top<=foot+.5 && canLeave(coll,p,floor),'no detour to the road');
    assert.equal(floor(hx-12,hz+32),p.y,'adjoining paved yard');
    assert.equal(floor(hx+12,hz+32),height,'outside the yard');
  }
  terrain=undefined;
  lm.update({x:180,z:0});
  assert.equal(lazy.collF,2);
  assert.equal(hit(180,-3,lazy.y+8.5),undefined,'no placeholder while pending');
  terrain=33;
  lm.update({x:180,z:0});
  release();
  await setImmediate();
  assert.equal(lazy.collF,3);
  assert.equal(lazy.y,terrain);
  check(lazy);
  lm.update({x:0,z:0});
  assert.equal(direct.y,terrain);
  check(direct);
  terrain=29;
  for(let i=0;i<30;i++) lm.update({x:0,z:0});
  assert.equal(direct.y,terrain);
  check(direct);
  // The actual gate sits on boards above the DEM. A top-down arrival
  // must stay between the handrails, with a clear path to the stair.
  const {x, z, y} = hwanseon, deck = y + 142.6, gate = {x:x-327.5,z:z-116};
  assert.equal(lm.platformAt(gate.x,gate.z),deck);
  assert.equal(coll.roofAt(gate.x,gate.z,Infinity),deck);
  assert.equal(roofStop(coll,gate.x,gate.z,y+16),undefined,'a cave deck has no 42-storey lift');
  assert.equal(hit(gate.x,gate.z,deck+.5),undefined);
  assert.equal(hit(x-330,z-110.5,deck+.5),undefined,'stair opening');
  const rail = hit(x-325,z-110.5,deck+.5);
  assert(rail && rail.top > deck+1);
  assert.equal(coll.roofAt(x-325,z-110.5,Infinity),rail.top);
  assert.equal(hit(x-325,z-110.5,rail.top+.5),undefined);
  assert.equal(hit(x-325,z-110.5,rail.top-.05),rail);
  assert.equal(coll.push({x:x-325,z:z-110.5},.35,rail.top-.05,rail.top+.1),null,'land from above');
  assert.equal(coll.roofAt(x-327.5,z-105,Infinity),y+141);
  const prop = {x0:13,x1:15,z0:8,z1:10,pts:[13,8,15,8,15,10,13,10],bx:13,rt:45,top:50};
  coll.propObstacles=[prop];
  assert.equal(hit(14,9,44),undefined);
  assert.equal(hit(14,9,45),prop);
  assert.ok(!coll.hits({x:14,z:9},.35));
  // The latest roof may belong to a landmark whose collision arrived later.
  const roof = lazy.footprints[3];
  assert.equal(coll.roofAt(lazy.x-5,10,Infinity),roof.top);
  assert.equal(coll.lastRoof,roof);
  const before = coll.extra, expected = before.slice();
  lm.dispose();
  assert.equal(coll.lastRoof,null,'retired landmark is still the last roof');
  assert.deepEqual(coll.extra,far);
  assert.deepEqual(before,expected,'a reader can still hold the pre-disposal snapshot');
  assert.equal(coll.roofAt(lazy.x-5,10,Infinity),-Infinity);
  assert.equal(hit(0,-3,direct.y+8.5),undefined);
  assert.equal(hit(180,-3,lazy.y+8.5),undefined);
  lm.dispose();
  assert.deepEqual(coll.extra,far);
  console.log('[PASS] Elevated landmark collision: deck, ground, lazy loading, two terrain changes and roof props');
} finally {
  release();
  globalThis.fetch=fetch;
  globalThis.document=document;
}
