// A direct PC visit, no renderer or optional close-up required. The station
// straddles a terrain boundary. Check both sides before leaving the area.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createFlightStep} from '../src/autofly.js';
import {openGround} from '../tools/pc/world/ground.mjs';
import {locate} from '../tools/pc/world/terrain.mjs';

const start=locate(41.39728346,128.16911996);
const ground=await openGround();
try {
  await ground.load(start.x,start.z);
  const north=ground.streamer.korea.north;
  const p=north.sites.find(v=>v.key==='hyesanStation');
  assert.ok(p,'Hyesan station missing');
  const r=p.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const world=(x,z)=>[p.x+c*x-s*z,p.z+s*x+c*z];
  const coll=ground.collider;
  const attached=()=>coll.extra.filter(b=>b.name===p.name);
  const first=attached();
  assert.ok(first.length>0,'No station colliders in direct mode');
  const [x,z]=world(7.32,-.65);
  // Check all three staircases from the ground up to the wall, including
  // each landing. A single probe at a level entrance can miss low steps.
  const stairs=[
    [7.32, .164,[11.86,11.45,11.04, 9.98]],
    [7.32, .164,[-13.59,-13.18,-12.76,-12.35,-11.28]],
    [63.18,.151,[7.16,6.8,6.276]]
  ];
  function inspect() {
    assert.equal(attached().length,first.length);
    assert.equal(coll.push({x,z},.35,p.y+.5)?.b.name,p.name);
    for (const [u,h,treads] of stairs) {
      for (const [i,v] of treads.entries()) {
        const [x,z]=world(u,v),y=p.y+h*Math.min(i+1,treads.length-1);
        assert.ok(Math.abs(ground.heightAt(x,z)-y)<.001,'Missing tread '+u+','+v);
        assert.equal(coll.push({x,z},.35,y+.5),null,'Blocked tread '+u+','+v);
      }
    }
    // Exercise the suit's actual descent across the 700 m altitude mark.
    for (const [u,v,h] of [[7.32,-.65,13.54],[63.175,.647,18.48]]) {
      const [x,z]=world(u,v),roof=p.y+h;
      assert.ok(Math.abs(coll.roofAt(x,z,Infinity)-roof)<.01);
      const pos=new Vector3(x,roof+.25,z);
      const state={pos,flyVel:new Vector3(),camPitch:0,camYaw:0};
      const step=createFlightStep(state,new Vector3(),coll,ground.heightAt,ground.coverAt,ground.surfaceAt,()=>{});
      let land=null;
      for (let n=0;n<30 && land===null;n++) ({land}=step(1/60,[0,0,false,-1],pos.y-ground.heightAt(x,z)));
      assert.notEqual(land,null,'Failed to land on station');
      assert.ok(Math.abs(pos.y-roof)<.01);
    }
  }
  function detached() {
    assert.equal(attached().length,0);
    for (const [u,,treads] of stairs)
      for (const v of treads) assert.equal(north.deck(...world(u,v)),undefined);
  }
  inspect();
  await ground.load(p.x,p.z+100);
  inspect();
  assert.equal(attached()[0],first[0]);
  await ground.load(p.x,p.z+1600);
  detached();
  await ground.load(p.x,p.z);
  inspect();
  const moving=ground.load(p.x,p.z+100);
  ground.close();
  await assert.rejects(moving,/Ground closed/);
  detached();
  console.log('[PASS] Hyesan station walls, 12 treads and two roof landings across a seam, return and close');
} finally { ground.close(); }
