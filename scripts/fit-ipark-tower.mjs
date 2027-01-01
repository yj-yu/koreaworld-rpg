// Fit just the exterior of Hyundai I-Park Tower to the occupied block.
// The Korean name plaque and the tenants come from the existing sign chunk.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { heightAt } from './bake-props.mjs';
const file = name => new URL('../public/'+name,import.meta.url);
const read = name => readFileSync(file(name));
const text = name => read(name+'.json').toString();
const chunk = name => Uint8Array.from(read('chunks/'+name+'.bin')).buffer;
const id = 'ipark-tower', name = '현대아이파크타워';
const tower = decodeChunk(chunk('c_14_11')).buildings[137];
const { cx:x,cz:z } = minAreaRect(tower.pts);
const { origin:o } = JSON.parse(text('chunks/manifest'));
const at = (a,b) => Math.hypot(x-a,z-b);
assert.ok(tower.pts.length===22 && at(7338.924,5865.683)<.005 && Math.abs(tower.h-94.1)<.001,
  'Refit the existing I-Park footprint first');
const proxies = decodeHLOD(chunk('hlod')).filter(b=>at(b.cx,b.cz)<8);
assert.ok(proxies.length===1 && Math.abs(proxies[0].h-tower.h)<.01, 'Keep the original skyline block');
const changes = [];
function update(name, mutate) {
  const content = text(name), doc = JSON.parse(content);
  const emit = () => JSON.stringify(doc,(k,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v,
    content.startsWith('{\n')?2:0)+(content.endsWith('\n')?'\n':'');
  assert.ok(emit()===content,name+' needs a lossless round trip');
  mutate(doc);
  if (emit()!==content) changes.push([file(name+'.json'),emit()]);
}
const item = { id, name, gu:'강남구', inline:true,
  lat:o.lat-z/o.kz, lon:o.lon+x/o.kx, h:94.1, r:42, near:1150, pre:250, ev:490,
  far:false, approxDims:true, approxFacade:true, emissiveNight:1.23,
  glb:'models/heroes/'+id+'.glb', coll:[] };
update('data/landmarks-meta', ({ meta,farShapes })=>{
  const old=meta.filter(m=>m.id===id || m.name===name || m.glb===item.glb);
  assert.ok(old.length<=1 && (!old.length || old[0].id===id && old[0].glb===item.glb),
    'Reconcile the second building first');
  assert.ok(!farShapes[id]);
  if (old.length) meta[meta.indexOf(old[0])]=item;
  else meta.push(item);
});
update('data/world-static', ({ heroLandmarks, landmarkDemY })=>{
  assert.ok(!heroLandmarks.some(m=>m.id===id||m.name===name));
  landmarkDemY[id]=+heightAt(x,z).toFixed(3);
});
update('data/tower-names', names=>{
  const old=names.filter(([u,v,,,,,,n])=>n===name && at(u,v)<1);
  assert.ok(old.length<=1);
  if (old.length) {
    assert.equal(old[0][6],item.h);
    names.splice(names.indexOf(old[0]),1);
  }
});
const en = text('i18n/en');
const english = "Hyundai I'Park Tower";
if (!JSON.parse(en)[name]) {
  const next=en.replace(/\n}(\n?)$/,',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
  assert.equal(JSON.parse(next)[name],english);
  changes.push([file('i18n/en.json'),next]);
}
if (process.argv.includes('--check')) assert.equal(changes.length,0,'Run fit-ipark-tower.mjs');
for (const [path,content] of changes) writeFileSync(path,content);
console.log(id, 'existing HLOD and street', changes.length, 'metadata files changed');
