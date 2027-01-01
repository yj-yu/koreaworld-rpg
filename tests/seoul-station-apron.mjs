// Inspect the shipped, watermarked modern landing, including the material it
// shares with the original street furniture. The historic deck has its own
// height, perimeter and illumination checks in plaza-paving.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

const read = file => readFileSync('public/'+file);
const data = name => JSON.parse(read('data/'+name+'.json'));
const id = 'seoul-station-street', meta = data('landmarks-meta').meta.find(p => p.id === id);
const { heroLandmarks } = data('world-static');
function anchor(id) {
  const { lat,lon } = heroLandmarks.find(p => p.id === id);
  return [(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz];
}
const [x0,z0] = anchor(id), y0 = heightAt(x0,z0), [hubX,hubZ] = anchor('seoul-station');
const file = read(meta.glb);
assert.ok(file.length < 190000);
const { issues } = await validateBytes(file,{externalResourceFunction: async uri => {
  assert.equal(uri,'tex/plaza-granite.png');
  return read('models/heroes/'+uri);
}});
assert.equal(issues.numErrors+issues.numWarnings,0);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc = await io.read('public/'+meta.glb);
const faces = doc.getRoot().listNodes().flatMap(n =>
  (n.getMesh()?.listPrimitives() || []).map(p => [p,n.getWorldMatrix()]));
assert.equal(faces.length,3);
const triangles = faces.reduce((s,[p]) => s+p.getIndices().getCount()/3,0);
assert.ok(triangles < 11000);
const [p,m] = faces.find(([p]) => p.getMaterial().getName() === 'Street_Stone');
const { vertices,indices } = p.getExtras().stationApron;
const pos = p.getAttribute('POSITION'), idx = p.getIndices().getArray(), mat = p.getMaterial();
assert.ok(mat.getExtras().receiveShadow && mat.getEmissiveTextureInfo().getTexCoord()===1);
const points = Array.from({length:pos.getCount()},(_,i) => {
  const [u,v,w] = pos.getElement(i,[]);
  return [x0+m[12]+u*m[0], z0+m[14]+w*m[10], y0+m[13]+v*m[5]];
});
const maps = [mat.getBaseColorTexture(),mat.getEmissiveTexture()].map(t => PNG.sync.read(Buffer.from(t.getImage())));
assert.ok(maps.reduce((n,t) => n+t.width*t.height,0)<=360000);
function sample(index,uv) {
  const {width,height,data} = maps[index];
  const [i,j] = uv.map((q,k) => Math.min((k?height:width)-1, Math.floor(q*(k?height:width))));
  const o = 4*(j*width+i);
  return Array.from(data.subarray(o,o+3));
}
const uv = [0,1].map(j => points.map((_,i) => p.getAttribute('TEXCOORD_'+j).getElement(i,[])));
for (let i=0;i<vertices;i++) {
  assert.deepEqual(sample(0,uv[0][i]),[255,255,255]);
  assert.deepEqual(sample(1,uv[1][i]),[0,0,0]);
}
assert.deepEqual([meta.near,meta.pre,meta.ev,meta.far],[409,250,500,false]);
const { roads } = decodeChunk(Uint8Array.from(read('chunks/c_-2_2.bin')).buffer);
const segments = [];
for (const {pts,w} of roads) for (let i=0;i<pts.length-2;i+=2) {
  const [x,z,u,v] = pts.subarray(i,i+4);
  if (Math.min(x,u)-w/2 < -569 && Math.max(x,u)+w/2 > -590 &&
      Math.min(z,v)-w/2 < 1324 && Math.max(z,v)+w/2 > 1272)
    segments.push([[x,z],[u,v],w/2]);
}
assert.ok(segments.length>=2);
function distance(x,z,[u,v],[a,b]) {
  const dx=a-u, dz=b-v;
  const t = Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-u-t*dx,z-v-t*dz);
}
function cross([x,z],[u,v],[a,b]) { return (v-z)*(a-x)-(u-x)*(b-z); }
const landing=[], boundary=new Map();
let low=Infinity,high=-Infinity,area=0;
for (let i=indices;i<idx.length;i+=3) {
  const tri = Array.from(idx.subarray(i,i+3));
  assert.ok(tri.every(k => k>=vertices && Math.hypot(points[k][0]-x0,points[k][1]-z0)<meta.r));
  if (!tri.every(k => points[k][2]-heightAt(...points[k]) < .13)) continue;
  const [a,b,c] = tri.map(k => points[k]);
  const s = cross(a,b,c);
  assert.ok(s>.01);
  area += s/2;
  landing.push(tri);
  for (const [k,j] of [[0,1],[1,2],[2,0]]) {
    const key = tri[k]*65536+tri[j];
    assert.ok(!boundary.has(key));
    if (!boundary.delete(tri[j]*65536+tri[k])) boundary.set(key,[tri[k],tri[j]]);
  }
  for (let u=0;u<=32;u++) for (let v=0;v<=32-u;v++) {
    const [x,z,y] = a.map((h,k) => h+(b[k]-h)*u/32+(c[k]-h)*v/32);
    const d = y-heightAt(x,z);
    low=Math.min(low,d); high=Math.max(high,d);
    for (const [p,q,r] of segments) assert.ok(distance(x,z,p,q)>r+.18,'overlaid path');
  }
}
let length=0;
for (const [i,j] of boundary.values()) {
  const [x,z] = points[i], [u,v] = points[j];
  length+=Math.hypot(u-x,v-z);
  if (Math.max(x,u)<-588.6) continue;
  for (let k=0;k<=64;k++) {
    const q = uv[1][i].map((a,l)=>a+(uv[1][j][l]-a)*k/64);
    assert.ok(Math.max(...sample(1,q))<3, 'light clipped by an exposed edge');
  }
}
// A nominal 12 mm offset keeps the amber pavers above the DEM but below
// the 20 mm foot shadows of low-spec and mobile players and citizens.
assert.ok(low>.007 && high<.0201, 'foot shadow or terrain occlusion');
assert.ok(Math.abs(length-141.25)<.36 && Math.abs(area-786)<1, 'open seam or footprint change');
function probe(x,z,map) {
  for (const tri of landing) {
    const [a,b,c] = tri.map(k=>points[k]);
    const d = cross(a,b,c), t = [x,z];
    const w = [cross(t,b,c),cross(a,t,c),cross(a,b,t)].map(v=>v/d);
    if (Math.min(...w) < -1e-6) continue;
    if (map===-1) return tri.reduce((s,k,j)=>s+w[j]*points[k][2],0)-heightAt(x,z);
    return sample(map,[0,1].map(i=>tri.reduce((s,k,j)=>s+w[j]*uv[map][k][i],0)));
  }
  assert.fail('uncovered landing at '+[x,z]);
}
for (const z of [100,110,120,130,140]) for (const dz of [-2.5,2.5]) {
  const c = probe(hubX-2.55,hubZ+z+dz,1);
  assert.ok(Math.min(...c)>48, 'missing light beneath soffit');
}
for (const [x,z] of [[-576.94,1297.5],[-576.05,1305.52],[-575.54,1310.11]]) {
  const clearance = probe(x,z,-1);
  assert.ok(clearance>.008 && clearance<.017, 'guide sole clearance at '+[x,z]);
}
const [r,g,b] = probe(-576,1300,0);
assert.ok(r>g && g>b*1.6 && r>178);
const walk = data('npc/templates').sp.plazas['-2,2'];
assert.equal(walk.length,8);
assert.deepEqual(meta.coll[0],[-44.16,-43.56,2.54,3.14,-2.1]);
// Canopy posts, taxi rank and bollards follow the tree grille and planters.
const furniture = meta.coll.slice(4);
assert.ok(p.getExtras().forecourt.nv > 3000 && furniture.length > 60);
const lines = [...walk,[[-577,1297],[-530,1178]],[[-574.75,1295],[-576.05,1305.52],[-575,1314.5]]];
for (const bay of [100,110,120,130,140]) {
  const door = [hubX-3.75,hubZ+bay];
  lines.push([door,[hubX+35,door[1]]],[door,[hubX+86,hubZ+148]]);
}
for (const [l,r,f,h,top] of meta.coll.slice(1,4)) {
  const x=x0+(l+r)/2, z=z0+(f+h)/2;
  const pot = points.slice(vertices).filter(([u,v])=>Math.hypot(x-u,z-v)<1.2);
  assert.ok(pot.length>=30);
  assert.ok(Math.abs(Math.max(...pot.map(p=>p[2]))-y0-top)<.024);
  for (const i of [l,r]) for (const j of [f,h]) {
    assert.ok(pot.some(([u,v,y])=>Math.hypot(u-x0-i,v-z0-j)<.035 && Math.abs(y-heightAt(u,v))<.04));
  }
  for (const line of lines) for (let i=1;i<line.length;i++)
    assert.ok(distance(x,z,line[i-1],line[i])>1.8,'blocked station approach');
}
for (const [l,r,f,h] of furniture) {
  const q = [x0+(l+r)/2, z0+(f+h)/2];
  for (const line of lines) for (let i=1;i<line.length;i++)
    assert.ok(distance(...q,line[i-1],line[i]) > Math.min(r-l,h-f)/2+.55,'furniture across a walking line at '+q);
}
console.log('[PASS] Modern Seoul Station landing', {
  triangles, bytes:file.length, area:area.toFixed(1), clearanceMM:[low,high].map(d=>Math.round(1000*d)),
  walks:walk.length, planters:3, furniture:furniture.length,
});
