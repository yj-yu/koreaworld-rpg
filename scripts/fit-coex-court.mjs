// Install the Blender placement data of the COEX north forecourt or the works across the road.
// Only its own entry and Korean and English name are added. The service
// lanes, pedestrian paths, grade and hall itself retain their exact records.
import assert from 'node:assert/strict';
import { readFileSync, lstatSync, writeFileSync } from 'node:fs';
import { heightAt } from './bake-props.mjs';

const file = path => new URL('../public/'+path, import.meta.url);
const works = process.argv.includes('--works');
const [id,name,english] = works
  ? ['yeongdong-works', '영동대로 복합환승센터 공사 구간', 'Yeongdong-daero transfer centre works']
  : ['coex-north-plaza', '코엑스 북문 광장', 'COEX North Plaza'];
const glb = 'models/heroes/'+id+'.glb';
const { anchor, dem, h, coll, plat, treePts, trees } = JSON.parse(readFileSync(process.argv[2]));
const { origin } = JSON.parse(readFileSync(file('chunks/manifest.json')));
const [x,z] = anchor;
assert.ok(works ? x===7390 && z===6108 : Math.hypot(x-7064.884,z-5893.563)<.002);
assert.ok(Math.abs(heightAt(x,z)-dem)<.0001);
assert.ok((works ? coll.length===11 && !treePts && !plat : coll.length===treePts.length) && JSON.stringify(coll).length<1500);
if (!works) assert.ok(plat.every(p=>p.d>0 && p.d<.4 && p.pts.length>=3));
assert.ok(lstatSync(file(glb)).isFile());
const site = {
  id, name, gu:'강남구', inline:true,
  lat:+(origin.lat-z/origin.kz).toFixed(11), lon:+(origin.lon+x/origin.kx).toFixed(11),
  ry:.382, h, pre:210, ev:530, far:false,
  ...(works ? { r:246, near:925, emissiveNight:1.31 } : { r:116, near:705 }),
  approxDims:true, approxFacade:true, glb, coll, plat, trees, treePts
};
const changed = [];
function edit(key, transform) {
  const path = file(key+'.json'), raw = readFileSync(path, 'utf8');
  const json = JSON.parse(raw);
  const encode = () => JSON.stringify(json,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
    raw.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"','-0')+(raw.endsWith('\n')?'\n':'');
  assert.equal(encode(),raw,'unexpected formatting in '+key);
  transform(json);
  const text = encode();
  if (raw!==text) changed.push([path,text]);
}

edit('data/landmarks-meta', ({meta}) => {
  const hall = meta.find(m=>m.id==='coex-north');
  assert.ok(hall && hall.ry===site.ry);
  const match = meta.filter(m=>m.id===id || m.name===name || m.glb===glb);
  assert.ok(!match.length || match.length===1 && match[0].id===id && match[0].glb===glb);
  if (match.length) Object.assign(match[0],site);
  else meta.push(site);
});
edit('data/world-static', world => {
  assert.ok(!world.heroLandmarks.some(m=>m.id===id));
  world.landmarkDemY[id] = dem;
});
const dict = file('i18n/en.json'), raw = readFileSync(dict,'utf8');
const text = JSON.parse(raw)[name] ? raw :
  raw.replace(/\n}(\n?)$/, ',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
assert.equal(JSON.parse(text)[name],english);
if (text!==raw) changed.push([dict,text]);

if (process.argv.includes('--write')) {
  for (const [path] of changed) {
    const s = lstatSync(path);
    assert.ok(s.isFile() && s.nlink===1,'make a private copy of '+path);
  }
  for (const [path,body] of changed) writeFileSync(path,body);
} else assert.ok(!changed.length,'rebuild '+id+' and run with --write');
console.log(id,{x,z,dem,solids:coll.length,updates:changed.length});
