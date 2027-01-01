// A small 10 m window of the processed game terrain, in decimetres. Use the
// actual mesh triangle, collision and step logic, including late tile swaps.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3 } from 'three';
import '../../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../../src/streamer.js';
import { createWalking } from '../../src/walking.js';
import { readSurfaces } from './packed-surfaces.mjs';

export async function approach(id, x0, z0, nx, nz) {
  const pack=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
  pack.meta=pack.meta.filter(e=>e.id===id);
  assert.equal(pack.meta.length,1,id);
  const [site]=pack.meta, cover=new Uint8Array(nx*nz);
  let grid;
  const heightAt=(x,z)=>sampleTri(grid,nx,nz,x0,z0,10,x,z,cover);
  globalThis.fetch=async url=>{
    assert.equal(url,'data/landmarks-meta.json');
    return Response.json(pack);
  };
  globalThis.document={createElement:()=>({getContext:()=>({
    fillRect(){},createLinearGradient:()=>({addColorStop(){}})
  })})};
  // Each approach serves one metadata record. A later venue in the same
  // process must initialise its own record instead of reusing the first.
  const {createLandmarkManager}=await import('../../src/landmarks/index.js?site='+id);
  const coll=new ChunkCollider();
  const lm=createLandmarkManager({scene:new Scene(),coll,hasTerrainAt:()=>true,heightAt,nearScale:()=>.6});
  const e=lm.get(id), c=Math.cos(e.ry), s=Math.sin(e.ry);
  e.retryAt=Infinity;
  const world=(u,v)=>[e.x+c*u+s*v,e.z+c*v-s*u];
  const floor=(x,z,y=Infinity,step=1.2)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
  const ray=await readSurfaces(id);
  const person=new Group(), pos=new Vector3(), keys=new Set(['KeyW']), noop=()=>{};
  const st={pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData=Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new Group()]));
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  let stats;
  function load(values,y) {
    grid=Float32Array.from(values,h=>h/10);
    assert.equal(grid.length,nx*nz);
    for(let f=0;f<30;f++)lm.update({x:e.x,z:e.z});
    assert.ok(Math.abs(e.y-y)<.001,'terrain refresh '+[e.y,y]);
    stats={legs:0,peak:0,probes:0,clear:Infinity,gap:0};
    return stats;
  }
  // Use the real keyboard driver. Only shorten the final frame so that the
  // same sweep checks the requested threshold at either walking speed.
  function walk([x,z],[u,v,h],run=false,fps=20) {
    const p=world(x,z), [tx,tz]=world(u,v);
    pos.set(p[0],floor(...p),p[1]);
    st.vy=0; st.onGround=true; st.camYaw=Math.atan2(tx-pos.x,tz-pos.z)-Math.PI;
    if(run)keys.add('ShiftLeft');else keys.delete('ShiftLeft');
    const length=Math.hypot(x-u,z-v), speed=run?5:1.4, n=Math.ceil(length*fps/speed);
    for (let i=0;i<n;i++) {
      const y=pos.y;
      updateWalk(i+1===n?length/speed-i/fps:1/fps);
      stats.peak=Math.max(stats.peak,Math.abs(pos.y-y));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.201,'step '+[x,z,u,v,i,y,pos.y]);
    }
    assert.ok(Math.hypot(tx-pos.x,tz-pos.z)<.02,'blocked '+[x,z,u,v,tx-pos.x,tz-pos.z]);
    if(h!==undefined) {
      const target=h===null?heightAt(tx,tz):e.y+h;
      assert.ok(Math.abs(pos.y-target)<.025,'landing '+[u,v,target,pos.y]);
    }
    stats.legs++;
  }
  function probe(u,v,low) {
    const p=world(u,v), h=floor(...p)-e.y-site.yOff, ground=heightAt(...p)-e.y-site.yOff;
    const top=h+.212-ray(u,h+.212,v,0,-1,0,low);
    stats.gap=Math.max(stats.gap,Math.abs(h-Math.max(top,ground)));
    stats.clear=Math.min(stats.clear,.21+ray(u,h+.21,v,0,1,0,low));
    stats.probes++;
  }
  // A pedestrian on the bare approach can only use ground-level steps.
  // Check the same height limit and radius as a nearby citizen.
  function citizen(u,v) {
    const [x,z]=world(u,v), terrain=heightAt(x,z);
    const y=Math.max(terrain,lm.platformAt(x,z,terrain,2.55,true));
    assert.ok(Math.abs(floor(x,z,terrain,2.55)-y)<.002,'Missing tread '+[id,u,v]);
    assert.ok(!coll.push({x,z},.3,y+.5),'Blocked tread '+[id,u,v]);
  }
  return {site,e,coll,lm,world,ray,heightAt,floor,load,walk,probe,citizen};
}
