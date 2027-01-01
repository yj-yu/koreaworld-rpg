// 삼성역 서쪽 테헤란로, 두 방향 운전자 시야와 실제 도로 메시에 안내판을 대조한다.
// Run from the repo root with node tests/station-guide-sign.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';
import { parseStreetTrees } from '../src/street-trees.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { getSignAtlas, getSignMaterial } from '../src/sign-glyphs.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { faceDests } from '../src/props/guide-signs.js';
import '../scripts/lib/world-static.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';

const read = p => readFileSync('public/' + p), json = p => JSON.parse(read(p + '.json'));
const bin = k => Uint8Array.from(read('chunks/'+k+'.bin')).buffer;
const manifest = json('chunks/manifest'), { lat, lon, kx, kz } = manifest.origin;
const rows = json('chunks/bake_7_6').filter(r => r[0] === 7);
const original = rows.find(([,x,,z]) => x===7393.2 && z===6451.1);
assert.deepEqual(original,[7,7393.2,27.7,6451.1,-1.13,1.59]);
const [,x,y,z,yaw,sx] = original, s = Math.sin(yaw), c = Math.cos(yaw);
const mast = { x:7308.04, z:6475.9 };
const dem = decodeTerrainTile(bin('height_7_6'));
const heightAt = (x,z) => sampleTri(dem.heights,dem.n,dem.n,dem.x0,dem.z0,dem.cell,x,z,dem.cover);
const coverAt = (x,z) => dem.cover[Math.round((z-dem.z0)/dem.cell)*dem.n+Math.round((x-dem.x0)/dem.cell)];
const grade = heightAt(mast.x,mast.z);
assert.ok(Math.abs(grade-28.7)<.01);
const point = (u,h,d=0) => new Vector3(mast.x+c*u+s*d, grade+h, mast.z-s*u+c*d);

// Use the worker's actual deck, including the approach where the westbound lanes bend.
let built;
const worker = new URL('../src/chunk-worker.js',import.meta.url);
globalThis.self = { postMessage:m=>{built=m;}, location:{href:worker.href} };
await import(worker.href);
self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
const scene = new Scene(), coll = new ChunkCollider(), tiles = [];
for (const tz of [12,13]) {
  self.onmessage({data:{type:'build',lod:'near',buffer:bin('c_14_'+tz),demBuf:bin('height_7_6'),
    extraDemBufs:['height_6_6','height_7_5','height_6_5','height_7_7','height_6_7'].map(bin)}});
  assert.equal(built.type,'built');
  coll.setRoad('14,'+tz,built.road,built.roadSegs);
  tiles.push(built);
}
for (const u of [-1,0,1]) for (const d of [-1,0,1]) {
  const p = point(u,0,d);
  assert.equal(coll.roadAt(p.x,p.z),-Infinity,'mast inside the median');
}

// A generated trunk at the north kerb obscured the reverse face. Check both
// worker arrival orders because the two kerbs compete for one tree slot.
const trees = parseStreetTrees(Uint8Array.from(read('data/seoul-street-trees.bin')).buffer);
const clear = json('data/landmark-tree-clear').circles.map(([la,lo,r])=>[(lo-lon)*kx,(lat-la)*kz,r]);
const conflict = clear.find(([x,z,r])=>Math.hypot(x-7301.331,z-6476.953)<.01 && r===.65);
assert.ok(conflict);
const id = t => t.x.toFixed(2)+','+t.z.toFixed(2);
for (const order of [tiles,tiles.slice().reverse()]) {
  const opts = {roads:order.flatMap(t=>t.roadSegs),blds:order.flatMap(t=>t.coll),cx:mast.x,cz:mast.z,
    R:54,heightAt,coverAt,pointInPoly,realTrees:trees};
  const before = placeBoulevardTrees({...opts,treeClear:clear.filter(p=>p!==conflict)}).map(id);
  const after = placeBoulevardTrees({...opts,treeClear:clear}).map(id);
  assert.equal(after.length,before.length);
  assert.ok(after.includes('7300.54,6483.46') && !after.includes('7301.33,6476.95'));
  assert.deepEqual(before.filter(k=>!after.includes(k)),order===tiles ? ['7301.33,6476.95'] : []);
}

const atlas = getSignAtlas(), glyph = atlas.glyph, saved = globalThis.fetch;
const dests = json('data/guide-sign-dests');
const D = dests.map(r=>[...r,(r[3]-lon)*kx,(lat-r[2])*kz]);
const catalog = json('data/rooftop-props-meta');
const calls = [];
let props, deliver, low = false;
const tick = (p,t='noon') => { for (let i=0; i<8; i++) props.update(.25,p,t); };
const west = {x:7253,z:6486};
const camera = (id,start,t,lateral) => {
  const [a,b,e,f] = manifest.mapRoads[id].slice(2+start*2);
  const L = Math.hypot(e-a,f-b), dx=(e-a)/L, dz=(f-b)/L;
  const x = a + t*(e-a) - lateral*dz, z = b + t*(f-b) + lateral*dx;
  const road = coll.roadAt(x,z);
  assert.ok(Number.isFinite(road) && coll.inTrafficLane(x,z,road));
  assert.ok(!coll.hits({x,z},1));
  const cam = new PerspectiveCamera(48,16/9,.1,700);
  cam.position.set(x,road+1.24,z);
  cam.lookAt(x+dx,road+1.24,z+dz);
  cam.updateMatrixWorld();
  // src/main.js default car camera at road speed, 11 m behind the target.
  const chase = new PerspectiveCamera(65,16/9,.1,700);
  const lead = 11*Math.cos(.22), cx=x+dx*lead, cz=z+dz*lead, cy=coll.roadAt(cx,cz);
  assert.ok(Number.isFinite(cy) && coll.inTrafficLane(cx,cz,cy));
  chase.position.set(x,cy+1.8+11*Math.sin(.22),z);
  chase.lookAt(cx,cy+1.8,cz);
  chase.updateMatrixWorld();
  return [cam,chase];
};
try {
  // Delay the real destination table. A stationary driver still gets the labels.
  atlas.glyph = ch => { calls.push(ch); return glyph(ch); };
  globalThis.fetch = async url => {
    if (url.endsWith('chunks/bake-tiles.json')) return Response.json(['7_6']);
    if (url.endsWith('chunks/bake_7_6.json')) return Response.json(rows);
    if (url.endsWith('guide-sign-dests.json')) return new Promise(resolve=>{deliver=resolve;});
    if (url.endsWith('rooftop-props-meta.json')) return Response.json({...catalog,files:catalog.files.slice(0,8)});
    if (url.endsWith('.glb')) return new Response(read('models/'+url.split('/').at(-1)));
    return Response.json([]);
  };
  props = createRooftopProps({scene,coll,manifest,heightAt,isLowSpec:()=>low,streamer:{committedCount:1}});
  await props.readyPromise;
  tick(west); await new Promise(setImmediate); tick(west);
  const host = scene.getObjectByName('highway-gantry');
  const legend = () => host.getObjectByName('guide-sign-legends');
  assert.ok(host.visible && !host.count && legend() && host.children.length===1);
  assert.equal(coll.propObstacles.length,2);
  assert.ok(coll.hits(point(1,0,2),.25));
  assert.ok(!coll.push(point(1,0,2),.25,grade+1));
  assert.ok(coll.push({...mast},.3,grade+.6));
  for (const u of [-10.5*sx,10.5*sx]) assert.ok(!coll.hits({x:x+c*u,z:z-s*u},.35));
  const frame = legend(), n = frame.geometry.attributes.position.count;
  const tri = frame.geometry.index.count / 3;
  assert.ok(tri<650 && n<1400);
  let clearance = Infinity, samples = 0;
  for (let u=-7.7;u<=-1.96;u+=.05) for (const d of [-.09,0,.09]) {
    const p = point(u,0,d), deck = coll.roadAt(p.x,p.z);
    if (!Number.isFinite(deck)) continue;
    assert.ok(!coll.hits(p,1.25),'road under the cabinet remains open');
    const hits = new Raycaster(p,new Vector3(0,1,0)).intersectObject(frame,false);
    assert.ok(hits.length);
    clearance = Math.min(clearance,hits[0].point.y-deck);
    samples++;
  }
  assert.ok(samples>210 && clearance>5.95, 'vehicle clearance');
  for (const face of [1,-1]) for (const x of [-6.3,-3.4]) {
    const ray = new Raycaster(point(x,7.42,face*3),new Vector3(-s*face,0,-c*face));
    const hit = ray.intersectObject(frame,false)[0], i = hit.face.a;
    const {color,aSgEm} = frame.geometry.attributes;
    assert.ok(color.getY(i)>.14 && color.getX(i)<.02 && color.getZ(i)<color.getY(i)*.6);
    assert.ok(aSgEm.getX(i)>.35 && aSgEm.getX(i)<.72,'restrained green dusk glow');
  }
  let released = 0;
  frame.geometry.addEventListener('dispose',()=>released++);
  deliver(Response.json(dests)); await new Promise(setImmediate);
  assert.equal(released,1);
  assert.equal(legend().material,getSignMaterial());
  const {position,normal,aSgEm} = legend().geometry.attributes;
  let first=n, offset=0;
  const minPx=[Infinity,Infinity,Infinity,Infinity];
  for (const face of [1,-1]) {
    // Actual Teheran-ro one-way centrelines, inner lanes of the 11 m and 20.9 m carriageways.
    const cameras = face===1 ? camera(12614,0,.81,-3.6) : camera(12615,1,.72,-6.7);
    const names = faceDests(D,{x,y,z,yaw,sx},face);
    assert.deepEqual(names.map(a=>a.length),[2,2]);
    for (const [pi,ds] of names.entries()) for (const [j,row] of ds.entries()) for (const lang of [0,1]) {
      const chars = [...row[lang]];
      assert.deepEqual(calls.slice(offset,offset+chars.length),chars);
      offset+=chars.length;
      for (let k=0;k<chars.length;k++) {
        const p = new Vector3().fromBufferAttribute(position,first);
        const q = new Vector3().fromBufferAttribute(position,first+2);
        const mid = p.clone().lerp(q,.5).sub(point(-4.85,0));
        const local = (mid.x*c-mid.z*s)*face;
        assert.ok((pi ? local : -local)>.13 && Math.abs(local)<2.78,'glyph assigned to correct panel');
        assert.ok(Math.abs(mid.y-(8.155-.99*j+(lang ? -.19 : .27)))<.01);
        assert.ok(Math.abs((mid.x*s+mid.z*c)*face-.154)<.002,'legend clear of enamel');
        assert.ok((normal.getX(first)*s+normal.getZ(first)*c)*face>.995);
        assert.ok(aSgEm.getX(first)>.64);
        for (const [ci,cam] of cameras.entries()) {
          const a=p.clone().project(cam), b=q.clone().project(cam);
          for (const v of [a,b]) assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1);
          const i = 2*ci+lang;
          minPx[i]=Math.min(minPx[i],(b.y-a.y)*360*.78);
        }
        first+=4;
      }
    }
  }
  assert.equal(position.count,first);
  assert.equal(calls.length,offset);
  assert.ok(minPx[0]>12 && minPx[1]>7.2,JSON.stringify(minPx));
  assert.ok(minPx[2]>10 && minPx[3]>6,JSON.stringify(minPx));
  const count = position.count;
  tick({x:6950,z:6476},'sunset');
  assert.equal(legend().geometry.attributes.position.count,count,'range measured from new mast');
  tick({x:7475,z:6460});
  assert.ok(host.visible && host.count>0 && coll.propObstacles.length===host.count*2+2);
  assert.ok(legend().geometry.attributes.position.count>count,'adjacent portal legends coexist');
  tick({x:7740,z:6460});
  assert.ok(!coll.hits(mast,.3) && coll.propObstacles.length===host.count*2);
  tick(west);
  low=true; tick(west);
  assert.ok(!host.visible && !coll.propObstacles);
  low=false; tick(west);
  assert.ok(host.visible && legend() && coll.hits(mast,.3));
  legend().geometry.addEventListener('dispose',()=>released++);
  props.dispose(); props.dispose();
  assert.equal(released,2);
  assert.equal(coll.propObstacles,null);
  assert.equal(scene.children.length,0);
  console.log('Teheran-ro',tri,'frame tris,',samples,'road probes, min clearance',clearance.toFixed(2),
    'm, 720p Korean and English em px on lane and chase cameras',minPx.map(v=>v.toFixed(1)).join('/'));
} finally {
  props?.dispose(); atlas.glyph=glyph; globalThis.fetch=saved;
}
