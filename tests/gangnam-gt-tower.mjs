// The GT Tower upper floors share one original block. Exercise both visibility
// ranges with the game loader, including the moment before the GLB resolves.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const id = 'gangnam-gt-tower';
const read = f => readFileSync('public/'+f);
const json = f => JSON.parse(read(f+'.json'));
const buffer = f => Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const doc = json('data/landmarks-meta');
const matches = doc.meta.filter(m => m.id === id || m.name === 'GT타워' || m.glb === 'models/heroes/'+id+'.glb');
assert.equal(matches.length, 1);
const [site] = matches;
assert.ok(site.inline && site.far && site.approxDims && site.approxFacade && site.h === 130);
assert.equal(json('i18n/en')[site.name], 'GT Tower');
assert.ok(!WORLD_STATIC.heroLandmarks.some(m => m.id === id), 'no ground exclusion');
const { buildings } = decodeChunk(buffer('c_8_15'));
assert.deepEqual([21,22,23].map(i => [buildings[i].pts.length/2,buildings[i].h]), [[7,67],[4,7],[13,12]]);
const names = new Set(json('chunks/s_8_15').map(s => s[4]));
for (const text of ['GT타워','지티타워약국','GT 타워 코오롱','써브웨이']) assert.ok(names.has(text));
const restore = localLandmarkFiles();
let lm;
try {
  const files = globalThis.fetch;
  globalThis.fetch = async f => f === 'data/landmarks-meta.json'
    ? Response.json({ ...doc, meta:matches }) : files(f);
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene:new Scene(), heightAt, nearScale:()=>.6 });
  const e = lm.get(id), { x,z,farMesh,nearGroup } = e;
  assert.ok(Math.hypot(x-4236.94,z-7597.18)<.02);
  assert.ok(Math.abs(e.demY-heightAt(x,z))<.01);
  assert.ok(!decodeHLOD(buffer('hlod')).some(b => Math.hypot(b.cx-x,b.cz-z)<24), 'no second skyline tower');
  assert.equal(e.footprints.length,1);
  const [fp] = e.footprints;
  for (let i=0; i<fp.pts.length; i+=2) {
    assert.ok(pointInPoly(fp.pts[i],fp.pts[i+1],buildings[23].pts), 'keep the walking area open');
  }
  // Test the whole perimeter, including the short shared stair corner.
  // A car may start a radius inside a shop wall. Two radii keep the
  // collision response with the old wall even in that case.
  const core = new ChunkCollider();
  core.extra.push(fp);
  for (const { pts } of [buildings[22], buildings[23]]) {
    for (let i=0,j=pts.length-2; i<pts.length; j=i,i+=2) {
      const dx=pts[i]-pts[j], dz=pts[i+1]-pts[j+1];
      const n=Math.ceil(Math.hypot(dx,dz)/.25);
      for (let k=0; k<n; k++) {
        assert.ok(!core.hits({ x:pts[j]+dx*k/n, z:pts[j+1]+dz*k/n }, 2*1.7), 'keep the original contact');
      }
    }
  }
  const pos = d => ({ x:x+d,z });
  function visibility(d,near) {
    lm.update(pos(d));
    assert.deepEqual([nearGroup.visible,farMesh.visible],[near,!near]);
  }
  const edge = .6*site.near;
  visibility(edge+site.pre+20,false);
  visibility(0,false);
  await lm.ensureNear(pos(0));
  visibility(0,true);
  visibility(edge+1,false);
  visibility(edge-1,true);
  const meshes = nearGroup.children.filter(o => o.isMesh);
  const tri = meshes.reduce((n,m) => n + m.geometry.index.count/3,0);
  assert.ok(meshes.length<=3 && tri<32000 && read(site.glb).length<550000);
  const lamps = meshes.filter(o=>o.material.emissiveMap);
  assert.equal(lamps.length,1);
  for (const [id,k] of [['noon',0],['sunset',.55],['night',1]]) {
    lm.setTod({id});
    assert.ok(Math.abs(lamps[0].material.emissiveIntensity-site.emissiveNight*k)<1e-5);
  }
  const bounds = new Box3().setFromObject(nearGroup,true);
  const distant = new Box3().setFromObject(farMesh,true);
  assert.ok(Math.abs(bounds.max.y-e.y-130)<.025 && Math.abs(bounds.max.y-distant.max.y)<.025);
  assert.ok(bounds.min.y>e.y+3.32,'retain the street shops');
  // Short outside facets, including the 94 cm turn toward Seocho-daero,
  // carry the same glazing and continuous top rail as their neighbours.
  const edgePoint = (i,along,h,depth) => {
    const p = buildings[23].pts, j = 2*i, k = (j+2)%p.length;
    const dir = new Vector3(p[k]-p[j],0,p[k+1]-p[j+1]);
    const len = dir.length();
    dir.normalize();
    const out = new Vector3(dir.z,0,-dir.x);
    const a = new Vector3(p[j],e.y+h,p[j+1]).addScaledVector(out,depth);
    return [a.addScaledVector(dir,along ?? len/2),out.negate()];
  };
  function face(i,at,h,list=meshes) {
    const [origin,dir] = edgePoint(i,at,h,3);
    return 3 - new Raycaster(origin,dir,0,3).intersectObjects(list,false)[0]?.distance;
  }
  for (const i of [7,10]) {
    assert.ok(Math.abs(face(i,null,9,lamps)-.118)<.004,'missing corner pane '+i);
    assert.ok(Math.abs(face(i,null,12.57)-.292)<.004,'missing corner cap '+i);
  }
  // The projecting restaurant board on edge 8 starts at 12 cm, just
  // below the sill. Leave its full 17 cm thickness clear of the trim.
  for (const at of [12.041,12.126,12.211]) for (const y of [3.42,4.4,5.65,6.29]) {
    const d = face(8,at,y);
    assert.ok(d>.08 && d<.11,'blade must clear sill, canopy and glazing');
  }
  for (const at of [4,24]) {
    const [a] = edgePoint(8,at,5,2.24);
    const down = new Raycaster(a,new Vector3(0,-1,0),0,.6);
    assert.equal(down.intersectObjects(meshes,false).length,1,'no overlapping canopy trim');
  }

  const C = Math.cos(.35227542131), S = Math.sin(.35227542131);
  const tower = (u,h,v) => new Vector3(x+C*u+S*v,e.y+h,z-S*u+C*v);
  for (const [a,b,n,L,r] of [[1,0,24,33.8,20.4],[0,-1,28,40.8,16.9],
                             [-1,0,24,33.8,20.4],[0,1,28,40.8,16.9]]) {
    const pos = (s,h,d) => tower(-1+a*s-b*d,h,1.95+b*s+a*d);
    for (let j=0; j<=n; j++) {
      const at = pos(L*(j/n-.5),131,r+.22);
      const top = new Raycaster(at,new Vector3(0,-1,0),0,1.01);
      assert.equal(top.intersectObjects(meshes,false).length,1,'single upward fin cap');
    }
    const across = h => {
      const from = pos(.68,h,r+4);
      return new Raycaster(from,pos(.68,h,r).sub(from).normalize(),0,8);
    };
    assert.ok(across(128.92).intersectObjects(meshes,false).length,'crown rail');
    assert.equal(across(129.3).intersectObjects(meshes,false).length,0,'open crown slot');
    for (let floor=1; floor<24; floor++) {
      const y = 12.86+(129.72-12.86)*floor/24;
      const panes = [-.03,.034,.1].map(d=>across(y+d).intersectObjects(lamps,false)[0]);
      assert.ok(panes.every(Boolean),'no slit beside floor joint');
      const [lo,joint,hi] = panes;
      assert.ok(lo.uv.distanceTo(hi.uv)<.01 && joint.uv.distanceTo(lo.uv)>.03,'narrow floor joint');
    }
  }

  // The original stair lies below the west return. There must be no supports
  // or replacement ground floor in its walk-up area.
  for (const [a,b] of [[4229.8,7615],[4228.3,7615.4],[4227.1,7615.8]]) {
    const ray = new Raycaster(new Vector3(a,heightAt(a,b),b),new Vector3(0,1,0),0,8);
    assert.equal(ray.intersectObjects(meshes,false).length,0);
  }
  console.log(id,tri,'triangles',meshes.length,'draws',read(site.glb).length,'bytes');
} finally {
  lm?.dispose();
  restore();
}
