// The road to the city hall crossed an 8 m mound at a tile boundary.
// At the library a level taken at the centre buried the approach steps.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { createWalking } from '../src/walking.js';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const read = file => JSON.parse(readFileSync('public/'+file+'.json'));
const { origin } = read('chunks/manifest');
const { cfg:{pads} } = read('data/korea-atlas');
const catalog = read('data/landmarks-meta');
const ids=['civic-daejeon-city-hall','lib-chuncheon-municipal'];
catalog.meta = catalog.meta.filter(m=>ids.includes(m.id));
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');

// Small sample windows from the game's 10 m terrain grid, before grading.
// The city hall tiles share two cells of padding on either side of z=135000.
const hall = [
  58,58,58,58,58,
  58,58,58,58,58,
  58,58,58,58,58,
  58,58,58,58,58,
  58,58,58,58,58,
  58.7,58,58,58,58,
  63.1,62.6,61.8,61.6,61.2,
  66.2,65.6,64.5,63.4,62.6,
  67.5,66.6,64.8,62.7,61.5,
  65.3,64.3,62.5,60.4,59.4,
  63,62,60.5,59.3,58.7,
  61,60.1,59.3,58.8,58.7,
  59.9,59.3,58.9,58.7,58.9,
  59.1,58.9,58.7,58.4,58.4,
  58.7,58.7,58.5,58.2,58,
  58.6,58.5,58.1,57.9,57.9
];
const library = [
  134.3,135.5,136.2,136.4,136.2,135.4,135,134.5,134.1,
  133.9,135.1,135.4,135.1,134.7,134,133.6,133.6,133.5,
  132.9,133.9,134.3,134,133.6,132.9,132.7,133,133.4,
  132.1,132.9,133.2,133,132.7,132.3,132.5,132.9,133.4,
  131.3,132.1,132.3,132.2,132,131.9,132.3,132.7,133.2,
  130.9,131.6,131.7,131.8,131.8,131.9,132.3,132.7,133.2,
  131.1,131.7,131.8,131.9,132.1,132.3,134.6,134.1,134.2,
  132.9,134.5,132.6,132.6,132.7,132.8,134.2,133.8,134.2,
  134.2,135.9,137,134.3,134.1,133.5,134.2,134.2,134.9,
  135.5,137.2,137.8,138.1,137.3,135.8,134.9,134.9,135.7,
  136.1,137.8,138,138,137.3,136.2,135.3,135.2,136
];
function ground(tx,tz,dem,x,z,width,heights,fallback=false) {
  const n=105, y=new Float32Array(n*n).fill(dem), cover=new Uint8Array(n*n);
  const x0=tx*1000-20, z0=tz*1000-20;
  if (!fallback) heights.forEach((h,i) => {
    const j=(z-z0)/10+Math.floor(i/width);
    if (j>=0 && j<n) y[j*n+(x-x0)/10+i%width]=h;
  });
  terracePads(tx,tz,y,cover,new Uint8Array(n*n).fill(+fallback),pads);
  return (x,z) => sampleTri(y,n,n,x0,z0,10,x,z,cover);
}
const north=ground(35,134,58,35880,134920,5,hall);
const south=ground(35,135,58,35880,134920,5,hall);
const city=(x,z) => z<135000 ? north(x,z) : south(x,z);
const books=ground(68,-33,133.5,68520,-32840,9,library);
for (let x=35890; x<=35910; x+=2) {
  for (let z=134980; z<135020; z+=.5)
    assert.ok(Math.abs(north(x,z)-south(x,z))<1e-8,'tile seam '+[x,z]);
  for (let z=134970; z<135040; z++) {
    assert.ok(Math.abs(city(x,z+1)-city(x,z))<.081,'mound at '+[x,z]);
    assert.ok(Math.abs(city(x+1,z)-city(x,z))<.081,'cross slope at '+[x,z]);
  }
}
assert.ok(Math.abs(city(35900,135070)-58.1)<.001,'street changed');
assert.equal(ground(35,135,61.5,0,0,1,[],true)(35900,135000),61.5,'no survey');
assert.equal(ground(68,-33,137,0,0,1,[],true)(68560,-32800),137,'relative landing');

// A surveyed ceiling may cut a radar bump, never build a copy of it on
// flatter terrain. Probe both tiles, including their overlap and dry park.
for (const tz of [134,135]) {
  const dry=ground(35,tz,50,0,0,1,[]);
  for(let x=35830;x<=35970;x+=10) for(let z=134980;z<=135020;z+=10)
    assert.equal(dry(x,z),50,'city hall raised the park '+[tz,x,z]);
}
// During a partial DEM retry the anchor can be available before another
// corner. The overview sample and water bed must survive until then.
{
  const n=105, h=new Float32Array(n*n).fill(68), cover=new Uint8Array(n*n), missing=new Uint8Array(n*n);
  const k=(x,z)=>(z-134980)/10*n+(x-34980)/10;
  missing[k(35900,135000)]=1;
  cover[k(35910,135000)]=3;
  terracePads(35,135,h,cover,missing,pads);
  assert.equal(h[k(35900,135000)],68,'overview on a partially loaded tile');
  assert.equal(h[k(35910,135000)],68,'river bed');
  assert.ok(Math.abs(h[k(35890,135000)]-59.6)<1e-4,'surveyed neighbour');
}
const noop=()=>{};
const actor=new Group();
for (const joint of ['la','ra','ll','rl']) actor.userData[joint]=new Group();
let trips=0, peak=0, maxError=0;
for (const isHall of [true,false]) {
  const id=ids[isHall?0:1];
  const heightAt=isHall?city:books;
  const coll=new ChunkCollider();
  const lm=createLandmarkManager({scene:new Scene(),origin,heightAt,coll,hasTerrainAt:()=>true});
  const e=lm.get(id);
  e.retryAt=Infinity;
  lm.update({x:e.x,z:e.z});
  assert.equal(e.y,isHall?58:133.5);
  const c=Math.cos(e.ry), s=Math.sin(e.ry);
  const point=(x,z)=>new Vector3(e.x+x*c+z*s,e.y,e.z-x*s+z*c);
  const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
  const ray=await readSurfaces(id);
  const samples=isHall?
    [[-17,9],[-17,13],[-17,21],[-23.9,20],[-11.6,24],[-26,20],[-7.5,25],[8,17],[29,19],[-45,15],[52,4.8],[62.7,4.9]]:
    [[-2,-23],[-2,-25],[-21,-26],[-25.45,-4],[-19,25],[-17.3,-20],[18,25]];
  for (const [x,z] of samples) {
    const p=point(x,z), surface=lm.platformAt(p.x,p.z)-e.y;
    for (const low of [true,false]) {
      const error=Math.abs(.55-ray(x,.55,z,0,-1,0,low)-surface);
      assert.ok(error<.039,'landing '+[id,x,z,error]);
      maxError=Math.max(maxError,error);
    }
  }
  // Check the actual posts at pedestrian height, including low detail.
  const posts=catalog.meta.find(m=>m.id===id).coll.slice(isHall?4:7);
  assert.equal(posts.length,isHall?2:17);
  for (const [l,r,a,b] of posts) {
    const x=(l+r)/2,z=(a+b)/2;
    assert.ok(coll.hits(point(x,z),.01),'missing post '+[x,z]);
    for (const sign of [-1,1]) {
      const edge=x+sign*(.49-ray(x+sign*.49,1.67,z,-sign,0,0,true));
      assert.ok(Math.abs(edge-(sign<0?l:r))<.087,'post and collider '+[x,z,edge]);
    }
  }
  const enter=isHall?-1:1;
  for (const u of (isHall?[-23,-17.75,-12.5]:[-6.1,-4.9,-2.5,-.1,1.1])) {
    const start=isHall?143:-47, end=isHall?9.3:-23.4;
    for (const mode of (isHall?['walk','run','bike']:['walk','run'])) {
      for (const fps of (mode==='bike'?[20,30,60]:[30])) {
        const pos=point(u,start), bike=mode==='bike';
        pos.y=heightAt(pos.x,pos.z);
        const yaw=e.ry+(enter<0?0:Math.PI);
        const st={pos,camYaw:yaw,yaw,walkPhase:0,onGround:true,vy:0,mode:'walk',bike};
        const keys=new Set(['KeyW']);
        if (mode!=='walk') keys.add('ShiftLeft');
        const { updateWalk }=createWalking([coll,st,{},{},keys,new Vector3()],
          [heightAt,floor,noop,()=>actor,noop,noop,noop],{t:[],lsK:[]});
        for (const back of [false,true]) {
          const target=back?start:end;
          st.camYaw=yaw+(back?Math.PI:0);
          let left=Infinity;
          for (let i=0; i<fps*Math.abs(end-start); i++) {
            const h=pos.y;
            updateWalk(1/fps);
            peak=Math.max(peak,Math.abs(pos.y-h));
            assert.ok(st.onGround && Math.abs(pos.y-h)<.201,'rough approach '+[id,mode,u,pos.y,h]);
            const z=(pos.x-e.x)*s+(pos.z-e.z)*c;
            left=(target-z)*(back?-enter:enter);
            if (left<=0) break;
          }
          assert.ok(left<=0,'blocked '+[id,mode,u,back,left]);
          assert.ok(Math.abs((pos.x-e.x)*c-(pos.z-e.z)*s-u)<.05,'pushed off path');
          trips++;
        }
      }
    }
  }
  lm.dispose();
}
console.log('Civic traversals',trips,'peak step',peak,'largest platform error',maxError);
