import { createHash } from 'node:crypto';
// Keep the optional studio usable from a plain static deployment. Test the
// shipped index separately from --fresh, so adding a new place stays cheap.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { groupOf } from '../scripts/lib/json-merge.mjs';
import { unpackDetail } from '../public/app-ext/north-world.js';
import { decoder } from '../public/app-ext/pyongyang.js';

const asset = file => new URL('../public/' + file,import.meta.url);
const read = file => readFileSync(asset(file));
const unpack = file => inflateRawSync(read(file));
const json = file => JSON.parse(read(file));
const catalogue = json('project/models.json');
const all = Object.entries(catalogue);
const group=groupOf('public/project/models.json');
assert(group);
if (process.argv.includes('--map')) {
  // The map is a dated snapshot. Check each pin when refreshing both editions.
  const pins=json('project/peninsula.json').sites;
  const byName=new Map(all.map(([id,[ko]])=>[ko,id]));
  const matched=new Set();
  for (const [ko,en] of pins) {
    const id=byName.get(ko);
    assert(id && catalogue[id][1]===en && !matched.has(id),ko);
    matched.add(id);
  }
  assert.equal(matched.size,all.length);
}
const names = [new Set(),new Set()];
const outlines = unpack('project/geometry/buildings.bin');
const buildings = JSON.parse(outlines);
const version = createHash('sha256').update(outlines).digest('hex').slice(0,12);
const linked = all.filter(([,entry])=>entry[3]);
assert.deepEqual(linked.map(([id])=>id).sort(), Object.keys(buildings).sort());
for (const [id,[,,file,stamp]] of linked) {
  assert.equal(stamp,version,id);
  if (buildings[id].file) assert.equal(file,buildings[id].file,id);
}
assert.equal(catalogue['ara-tower'][2],'gangnam-crossing');
assert.equal(catalogue['pagoda-tower'][2],'gangnam-pagoda');
let glbs=0, built=0;
const districts=new Map(), surfaces=new Set();
const north=JSON.parse(unpack('north/atlas.bin'));
const places=new Map(north.sites.filter(p=>!p.name.includes('(가상)')).map(p=>[p.key,p]));
for (const [id,[ko,en,file=id]] of all) {
  assert.match(id,/^[\w-]+$/);
  for (const [i,name] of [ko,en].entries()) {
    assert(name && !names[i].has(name),name);
    names[i].add(name);
  }
  if (file?.pack) {
    const {pack,key,finish,panel}=file;
    const p=places.get(key);
    assert(p && p.name===ko && p.en===en,id);
    assert.equal(id,['ryugyong','namdae','puyong'].includes(key) ? key : 'kp-'+key);
    assert.match(pack,/^[\w-]+$/);
    if (finish) {
      assert.match(finish,/^(heritage|north-[a-zA-Z0-9-]+)\.js$/);
      assert(existsSync(asset('app-ext/'+finish)),finish);
      surfaces.add(finish);
    }
    if (panel) assert(existsSync(asset('north/station-art.webp')));
    if (!districts.has(pack)) districts.set(pack,[]);
    districts.get(pack).push(p);
    places.delete(key);
  } else if (file !== null) {
    assert.match(file,/^[\w-]+$/);
    assert(existsSync(asset('models/heroes/'+file+'.glb')),file);
    glbs++;
  } else {
    assert.equal(groupOf('public/project/geometry/'+id+'.bin'),group);
    const data=JSON.parse(unpack('project/geometry/'+id+'.bin'));
    assert(data.length,id);
    for (const [bucket,mesh] of data) {
      const g = new T.BufferGeometryLoader().parse({data:mesh});
      const n = g.attributes.position.count;
      assert(n>0 && n===g.attributes.normal.count && n===g.attributes.color.count,bucket);
      g.computeBoundingSphere();
      assert(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius>0,id);
      g.dispose();
    }
    built++;
  }
}
if (process.argv.includes('--fresh')) {
  assert.deepEqual([...places.keys()],[]);
  for (const file of surfaces) assert.equal(typeof (await import(asset('app-ext/'+file))).paintHeritage,'function',file);
}
let detailed=0, near=0;
for (const [pack,sites] of districts) {
  const { directory,geo }=decoder(T,Uint8Array.from(unpack('north/'+pack+'.bin')).buffer);
  for (const {key:id,h} of sites) {
    const spec=directory.get(id);
    assert(spec,pack+'/'+id);
    const { detail }=spec;
    let geometry;
    if (detail) {
      assert.equal(north.detailPlanes[id],detail.hash,id);
      const bytes=unpackDetail(unpack('north/detail/'+detail.hash+'.bin'));
      assert.equal(bytes.byteLength,detail.count*13,id);
      geometry=geo([0,detail.count],detail.shine,new DataView(bytes.buffer));
      detailed++;
    } else {
      geometry=geo(spec.near,spec.nearShine);
      near++;
    }
    geometry.computeBoundingBox();
    const {x,y,z}=geometry.boundingBox.getSize(new T.Vector3());
    assert([x,y,z].every(v=>Number.isFinite(v)&&v>0),id);
    if (['ryugyong','namdae','puyong'].includes(id)) {
      assert(y>.7*h && y<1.6*h && x<600 && z<600, id+' bounds '+[x,y,z]);
    }
    geometry.dispose();
  }
}
const view=read('project/model-view.js').toString();
const page=read('project/index.html').toString();
assert(page.includes('model-view.js') && page.includes('model-view.css'));
assert(!page.includes('three-tools') && !page.includes('model-stage.js'));
assert(view.includes("await import('./model-stage.js"));
const stage=read('project/model-stage.js').toString();
for (const [,path] of stage.matchAll(/(?:from |import\()'(\.\.\/[^']+)'/g)) {
  assert(existsSync(new URL(path,asset('project/'))),path);
}
console.log('Model viewer',glbs,'file-backed sites,',built,'generated sites,',detailed,'northern detail meshes,',near,'northern near meshes');
