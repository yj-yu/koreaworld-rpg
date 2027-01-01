// Close-up tunnel mesh (public/structs/tunnel-detail.js): one bounded mesh, valid geometry, and a clear lane envelope.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createTunnels} from '../public/structs/tunnels.js';
import {heightAt} from '../scripts/bake-props.mjs';
globalThis.fetch=async p=>new Response(fs.readFileSync('public/'+p));
const st={mode:'walk',car:{pos:new THREE.Vector3()}},scene=new THREE.Scene();
let ready;const loaded=new Promise(ok=>{ready=ok;});
const api=createTunnels({assetUrl:p=>p,st,THREE,scene,streamer:{holes:new Float32Array(128),setHeightHook:()=>ready(),terrainHeightAt:heightAt}});
await loaded;
const none=()=>0,step=(P,I)=>{for(let i=0;i<3000;i++){api.detail.update(.3,P,I,api.portals,api.tunnels,none);if(i>2&&!api.detail.busy)return;}assert.fail('build never ends');};
const P=new THREE.Vector3();
step(P.set(1e6,0,0),null);
assert.ok(api.detail.ready);
// Namsan 3, Namsan 2 (one tube, two mapped bores), Hongjimun, Dongmangbong (paired), Sindap underpass
let most=0;
for(const [x,z] of [[446.1,1242.6],[1052.9,2445.9],[-1892.2,-3261.8],[3290.4,-1552.6],[6282.6,-330.9]]) {
  const a=api.portals.find(p=>Math.hypot(p.x-x,p.z-z)<1);
  assert.ok(a,'missing portal '+x);
  for(const [d,I] of [[-25,null],[60,a.tu]]) {
    step(P.set(1e6,0,0),null);
    step(P.set(a.x+a.ux*d,a.y,a.z+a.uz*d),I);
    const m=api.detail.mesh,g=m.geometry,n=g.drawRange.count,p=g.attributes.position,N=g.attributes.normal,ix=g.index.array;
    assert.ok(m.visible && n>3000,'no detail at '+x);
    assert.ok(n<=45000,'too many triangles at '+x);
    most=Math.max(most,n/3);
    const tu=a.tu;
    for(let i=0;i<n;i++) {
      const k=ix[i],X=p.getX(k)+m.position.x,Y=p.getY(k)+m.position.y,Z=p.getZ(k)+m.position.z;
      assert.ok(Number.isFinite(X+Y+Z),'bad vertex');
      assert.ok(Math.abs(N.getX(k))+Math.abs(N.getY(k))+Math.abs(N.getZ(k))>.1,'no normal');
      // nothing between .6 m and 2.6 m over a car width on the axis at the mouth
      const s=(X-a.x)*a.ux+(Z-a.z)*a.uz,o=(X-a.x)*-a.uz+(Z-a.z)*a.ux;
      if(!tu.pair && s>-1.6 && s<12 && Math.abs(o)<1.5) assert.ok(Y<a.y+.6 || Y>a.y+2.6,`lane blocked at ${x}: ${s.toFixed(1)}, ${o.toFixed(1)}, ${(Y-a.y).toFixed(1)}`);
    }
  }
}
assert.equal(scene.children.filter(o=>o.name==='tunnel-detail').length,1);
console.log('tunnel-detail',{most:Math.round(most)});
