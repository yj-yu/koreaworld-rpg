// The frontage faces uphill. The same model extends over the lower harbour.
// Exercise the marked mesh, the real collision boxes and the game controller.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3, Group } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { readSurfaces } from './lib/packed-surfaces.mjs';
import { createKoreaTiles } from '../scripts/lib/korea-tiles.mjs';

const read = p => JSON.parse(readFileSync(p));
const id = 'ferry-yeosu-coastal';
const { origin } = read('public/chunks/manifest.json');
const pack = read('public/data/landmarks-meta.json');
pack.meta = pack.meta.filter(m => m.id === id);
assert.equal(pack.meta.length,1);
const [site] = pack.meta, source = read('scripts/patches/honam-overrides.json')[id];
for (const k of ['coll','plat','ry','yOff','groundOffset'])
  assert.deepEqual(site[k],source.meta[k],'Rebuild '+k+' from the Honam patch');
globalThis.fetch = async () => Response.json(pack);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');

// Small window of the game's 10 m terrain in decimetres. No wet triangles here.
const detailed = Float32Array.from([
  80,68,57,48,44,40,33,27,26,26,
  80,71,64,57,51,45,38,32,28,28,
  79,72,65,59,52,46,40,33,29,29,
  77,70,63,57,51,46,39,33,29,29,
  71,64,57,51,49,45,39,33,29,29,
  65,58,51,46,44,42,38,33,29,28,
  59,52,46,40,38,38,36,32,29,28,
  53,46,39,34,32,32,32,30,29,29,
  47,42,37,31,30,30,30,30,29,29
],n=>n/10);
// Run the same approach on the game's no-elevation coastal fallback, then
// reload the detailed terrain without recreating the building or its walls.
const offline = Float32Array.from([
  32,30,29,27,26,26,26,26,26,26,
  31,30,28,27,26,26,26,26,26,26,
  30,29,27,26,26,26,26,26,26,26,
  29,28,27,26,26,26,26,26,26,26,
  28,27,26,26,26,26,26,26,26,26,
  28,26,26,26,26,26,26,26,26,26,
  27,26,26,26,26,26,26,26,26,26,
  26,26,26,26,26,26,26,26,26,26,
  26,26,26,26,26,26,26,26,26,26
],n=>n/10);
let grid = detailed;
const cover = new Uint8Array(grid.length);
const heightAt = (x,z) => sampleTri(grid,10,9,66540,313730,10,x,z,cover);
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),coll,origin,hasTerrainAt:()=>true,heightAt,nearScale:()=>.6});
const e = lm.get(id);
e.retryAt = Infinity;
lm.update({x:e.x,z:e.z});
assert.ok(Math.abs(e.y-5.611892)<.001,'local terrain anchor '+e.y);
const {xz,roadsAround,segsNear,inRoad} = createKoreaTiles(process.cwd());
const [X,Z] = xz(source.hero.lon,source.hero.lat);
roadsAround(X,Z);
assert.ok(Math.hypot(e.x-X,e.z-Z)<.01 && segsNear(X,Z,95).length,'site and street sample');
const outline=source.hero.exclusionOutline;
for (const [i,[x,z]] of outline.entries()) {
  const [a,b]=outline[(i+1)%outline.length], steps=Math.ceil(Math.hypot(a-x,b-z)*4);
  for (let j=0;j<steps;j++)
    assert.ok(!inRoad(X+x+(a-x)*j/steps,Z+z+(b-z)*j/steps),'quay meets street '+[i,j]);
}
const c=Math.cos(site.ry),s=Math.sin(site.ry);
const world=(u,v)=>[e.x+c*u+s*v,e.z+c*v-s*u];
const floor=(x,z,y=Infinity,step=1.2)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos = new Vector3(), person = new Group();
person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new Group()]));
const st={pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
const keys = new Set(['KeyW']), noop=()=>{};
const { updateWalk } = createWalking([coll,st,{},{},keys,new Vector3()],
  [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
let peak=0,legs=0;
function route(stops,running,bike=false) {
  st.bike=bike;
  const [x,z]=world(...stops[0]);
  pos.set(x,floor(x,z),z);
  st.onGround=true;
  st.vy=0;
  if(running) keys.add('ShiftLeft');
  else keys.delete('ShiftLeft');
  for (const [u,v,h] of stops.slice(1)) {
    const [tx,tz]=world(u,v), dx=tx-pos.x,dz=tz-pos.z;
    st.camYaw=Math.atan2(dx,dz)-Math.PI;
    for (let i=0;i<1100 && (tx-pos.x)*dx+(tz-pos.z)*dz>0;i++) {
      const y=pos.y;
      updateWalk(bike ? Math.min(.05,Math.hypot(tx-pos.x,tz-pos.z)/10.5) : 1/30);
      peak=Math.max(peak,Math.abs(pos.y-y));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.21,'step '+[u,v,y,pos.y]);
    }
    assert.ok(Math.hypot(tx-pos.x,tz-pos.z)<.21,'blocked '+[u,v,tx-pos.x,tz-pos.z]);
    const target = h==null ? heightAt(pos.x,pos.z) : e.y+h;
    assert.ok(Math.abs(pos.y-target)<.025,'landing '+[u,v,target,pos.y]);
    legs++;
  }
}
const lanes=[3.7,7.433333,14.9,18.633333].flatMap(x=>[x-.77,x,x+.77]);
const ray = await readSurfaces(id);
for (grid of [detailed,offline,detailed]) {
  for (let frame=0;frame<30;frame++) lm.update({x:e.x,z:e.z});
  const datum = grid===offline ? 2.558099 : 5.611892;
  assert.ok(Math.abs(e.y-datum)<.001,'terrain refresh '+[e.y,datum]);
  legs=peak=0;
  for (const run of [false,true]) {
    for (const x of lanes) route([[x,24.7],[x,13.876,.14],[x,23.9]],run);
    route([[-32,23.9],[-32,-16.45],[-24.6,-16.45,.06],[-10.6,-16.45,.06],
      [-10.6,-13.876,.06],[-10.6,-30.7,.06],[14.06,-30.7,.06],[14.06,-16.45,.06],
      [15,-13.876,.06],[15,-16.45,.06],[-24.6,-16.45,.06],[-32,-16.45]],run);
  }
  // A bicycle sprint can cover more than the spacing between two treads.
  for (const x of [3.7,7.433333,14.9,18.633333])
    route([[x,24.7],[x,13.876,.14],[x,23.9]],true,true);
  route([[-32,-16.45],[-24.6,-16.45,.06],[-32,-16.45]],true,true);
  let probes=0,gap=0,clear=Infinity;
  for (const low of [false,true]) {
    function probe(u,v) {
      const p=world(u,v), y=floor(...p)-e.y-site.yOff;
      const ground=heightAt(...p)-e.y-site.yOff;
      const top=y+.212-ray(u,y+.212,v,0,-1,0,low);
      gap=Math.max(gap,Math.abs(y-Math.max(top,ground)));
      clear=Math.min(clear,.21+ray(u,y+.21,v,0,1,0,low));
      probes++;
    }
    for (const x of lanes) {
      for(let i=0;i<53;i++) probe(x,13.871+i*.17287);
      for(const h of [.54,1.12,1.7,2.1]) {
        const z=23.03-ray(x,3.14+h,23.03,0,0,-1,low);
        assert.ok(z>=13.509 && z<13.742,'front obstacle '+[x,h,z]);
      }
    }
    for(let i=0;i<31;i++) probe(-31.21+i*.216,-16.45);
    for(let i=0;i<98;i++) probe(-10.6+i*.256,-30.7);
    for(const x of [-10.6,14.06]) for(let i=0;i<83;i++) probe(x,-13.869-i*.205);
  }
  console.log(id,{datum:e.y,legs,peak,probes,gap,clear});
  assert.ok(clear>2.6 && gap<.06);
}
lm.dispose();
