// Ray tests against the shipped, watermarked GS Tower frame and glass.
// Keep structural work on the standard mesh, including the sign strokes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { heightAt } from '../scripts/bake-props.mjs';

const id='gs-tower';
const {meta}=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const {glb,ry,h,roofLift}=meta.find(e=>e.id===id);
const meshes=await landmarkMeshes({id,glb});
assert.equal(meshes.length,2);
assert.equal(h,177.1);
assert.equal(roofLift.floors,38);
const c=Math.cos(ry),s=Math.sin(ry);
const grade=(u,v)=>heightAt(5260.9+c*u+s*v,7140.6-s*u+c*v)-heightAt(5260.9,7140.6);
const count=()=>meshes.reduce((n,m)=>n+Math.min(m.geometry.index.count,m.geometry.drawRange.count)/3,0);
const full=count();
let rays=0;
function hit(pos,dir) {
  const [at]=new Raycaster(new Vector3(...pos),new Vector3(...dir)).intersectObjects(meshes);
  assert.ok(at,'open surface at '+pos);
  rays++;
  return at.point;
}
function close(actual,want,error=.009) {
  assert.ok(Math.abs(actual-want)<error,actual+' vs '+want);
}
for(const fine of [true,false]){
  for(const m of meshes)m.geometry.setDrawRange(0,fine?Infinity:m.userData.standardCount??Infinity);
  const west=(z,y)=>hit([-92,y,z],[1,0,0]).x;
  // Each junction of the illuminated strokes must have just one face.
  // Stop before the solid backing of the canopy nameplate.
  for(const [i,u,v] of [[2,1.17,4.86],[2,7.13,5.18],[3,3.08,6.12],[3,7.08,8.11]]){
    const z=13.075+(11*i-21.5+u)*.91/11,y=2.48+.91-v*.91/11;
    const ray=new Raycaster(new Vector3(-92,y,z),new Vector3(1,0,0),0,3.065);
    assert.equal(ray.intersectObjects(meshes).length,1,'overlapping light strips');
    rays++;
  }
  for(const i of [2,3,4])close(west(13.075+(i+.5)*.91/11,2.48+.91*10/11),-88.956);
  for(const i of [-1,0,1])for(const j of [-1,1])
    close(west(13.075+i*31.45/6+j*.53,.43),-85.462);
  for(const z of [-4.3,30.3])close(west(z,2.4),-85.126);
  for(const z of [-2.41,28.55])
    close(west(z,grade(-85.335,z)+.008),-85.335);
  for(let i=2;i<22;i++)close(west(12.65,8.8+i*4+.52),-78.222);

  // At the bottom margin the four backboards must hug the curved drum,
  // including both outer characters. There is no lettering at this level.
  for(const side of [-1,1])for(const arc of [-.46,-.15,.15,.46]){
    const nx=side*Math.sin(arc),nz=-side*Math.cos(arc);
    const p=hit([-24.7+15*nx,164.02,10.35+15*nz],[-nx,0,-nz]);
    close(Math.hypot(p.x+24.7,p.z-10.35),9.92,.035);
  }
  for(let i=1;i<13;i++)for(const z of [-1,10.3,27.5]){
    const x=-78.2+i*34.2/13,y=96.8+60*i/13;
    close(hit([x,180,z],[0,-1,0]).y,y+.078,.022);
    close(hit([x-.3,180,z],[0,-1,0]).y,y-.3*60/34.2,.022);
  }
}
assert.ok(count()<full && full<=8854+2000);
console.log('GS Tower',rays,'surface checks, triangles',count(),full);
