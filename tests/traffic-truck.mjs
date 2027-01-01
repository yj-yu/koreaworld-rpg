// The traffic truck is an open flatbed, distinct from the player box van. Since 2026-12-19 it has no near GLB:
// the traffic-pack geometry (same design as the fleet truck) is drawn at every distance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
const read = url => fs.readFileSync(new URL('../public/' + url, import.meta.url));
const original = globalThis.fetch;
globalThis.fetch = async url => {
  try { return new Response(read(url)); } catch { return new Response('', { status: 404 }); }
};
setTrafficMeta(JSON.parse(read('data/traffic-meta.json')));
await loadTrafficPack('models/traffic-pack.fmb');
const scene = new THREE.Scene(), st = {pos:new THREE.Vector3(), mode:'walk', yaw:0, vy:0, onGround:true};
const traffic = createTrafficManager({scene, st, heightAt:()=>0, busLines:JSON.parse(read('data/world-static.json')).busLines,
  manifest:{mapRoads:[[1,18,-120,0,0,0,120,0],[2,12,0,-120,0,0,0,120]], places:[], zones:[]}});
try {
  await new Promise(setImmediate);
  for (let i=0;i<45;i++) traffic.update(.016, st.pos, null);
  const im = traffic.agents.find(a=>a.kind==='truck').im;
  assert.ok(!im.hiIM, 'no near GLB');
  const h = im.rIM, g = h.geometry, m = h.material;
  assert.ok(g.index.count/3 <= 24000 && !g.groups.length);
  assert.ok(Math.abs(m.wR-.325)<.001);
  const {position:p,color:c} = g.attributes;
  const wheels = new Set();
  for(let i=0;i<p.count;i++){
    const x=Math.sign(p.getX(i)), z=p.getZ(i);
    if (z<-.3) assert.ok(p.getY(i)<1.31, 'open bed');
    if (c.getZ(i)<0) wheels.add(x+':'+Math.sign(z));
  }
  assert.equal(wheels.size,4);
  im.instanceMatrix.array.fill(0);
  im.count=1; im.sigA[0]=5;
  const camera=new THREE.PerspectiveCamera(60,1,.1,500);
  // 디테일(25 m 안), 일반(60 m 안), 멀리 버전 가운데 하나로만 그린다
  for (const [d,shown] of [[20,h],[40,h.std],[160,h.far]]){
    im.setMatrixAt(0,new THREE.Matrix4().makeTranslation(0,0,-d));
    scene.onBeforeRender(null,scene,camera);
    assert.deepEqual([h,h.std,h.far].map(q=>q.count),[h,h.std,h.far].map(q=>q===shown?1:0));
    assert.equal(shown.sigA[0],5);
  }
  console.log('[PASS] truck pack at every distance, open bed, 4 wheels, signals',g.index.count/3,'triangles');
} finally {
  traffic.dispose();
  globalThis.fetch=original;
}
