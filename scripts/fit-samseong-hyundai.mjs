// Hyundai Department Store, Trade Center. Reuse the occupied building and
// its roof, signs, food and retail entrances, covered approach and HLOD.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { heightAt } from './bake-props.mjs';
const file = name => new URL('../public/'+name,import.meta.url);
const read = name => readFileSync(file(name));
const text = name => read(name+'.json').toString();
const chunk = name => Uint8Array.from(read('chunks/'+name+'.bin')).buffer;
const id = 'samseong-hyundai', name = '현대백화점 무역센터점';
const store = decodeChunk(chunk('c_14_12')).buildings[50];
const { cx:x,cz:z } = minAreaRect(store.pts);
const { origin:o } = JSON.parse(text('chunks/manifest'));
const at = (a,b) => Math.hypot(x-a,z-b);
assert.ok(store.pts.length===78 && at(7215.624,6422.497)<.005 && Math.abs(store.h-63.2)<.001,
  'Refit the existing Trade Center store footprint first');
const proxies = decodeHLOD(chunk('hlod')).filter(b=>at(b.cx,b.cz)<18);
// The legacy far box uses the unweighted vertex mean. The curved corners
// pull that point south of the oriented rectangle used by the actual walls.
const mean=k=>store.pts.reduce((n,v,i)=>n+(i%2===k?v:0),0)*2/store.pts.length;
assert.ok(proxies.length===1 && Math.abs(proxies[0].h-store.h)<.01 &&
  Math.hypot(proxies[0].cx-mean(0),proxies[0].cz-mean(1))<.01, 'Keep the original skyline block');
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
  lat:o.lat-z/o.kz, lon:o.lon+x/o.kx, h:63.2, r:47, near:1050, pre:240, ev:440,
  far:false, approxDims:true, approxFacade:true, emissiveNight:1.18,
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
assert.ok(!JSON.parse(text('data/tower-names')).some(([u,v])=>at(u,v)<47),
  'Reconcile the extra rooftop lettering before fitting');
const en = text('i18n/en');
const english = "Hyundai Department Store, Trade Center";
if (!JSON.parse(en)[name]) {
  const next=en.replace(/\n}(\n?)$/,',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
  assert.equal(JSON.parse(next)[name],english);
  changes.push([file('i18n/en.json'),next]);
}
if (process.argv.includes('--check')) assert.equal(changes.length,0,'Run fit-samseong-hyundai.mjs');
for (const [path,content] of changes) writeFileSync(path,content);
console.log(id, 'existing HLOD and street', changes.length, 'metadata files changed');
