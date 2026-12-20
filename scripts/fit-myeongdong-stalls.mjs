// Bake interactions, ground and the narrow collision rectangles from the
// very same rows as the Blender exporter. The market has no duplicate props.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { heightAt } from './bake-props.mjs';

const id = 'myeongdong-street', market = 'myeongdong-central';
const read = p => readFileSync(p,'utf8');
const layout = JSON.parse(read('scripts/blender/myeongdong-layout.json'));
const changes = [];
function edit(name, fn) {
  const path = 'public/data/'+name+'.json', raw = read(path);
  const data = JSON.parse(raw);
  const encode = () => JSON.stringify(data, (k,v) => Object.is(v,-0) ? '__NEG_ZERO__' : v,
    raw.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0')+(raw.endsWith('\n') ? '\n' : '');
  assert.equal(encode(),raw,'Refusing a formatting change in '+name);
  fn(data);
  const json = encode();
  if (raw !== json) changes.push([path,json]);
}
const o = JSON.parse(read('public/chunks/manifest.json')).origin;
const elevation = (x,z) => heightAt(x,z,resolve('public/chunks'));
let x0,z0,y0;
edit('world-static', w => {
  const anchors = w.heroLandmarks.filter(a => a.id === id);
  assert.equal(anchors.length,1);
  x0 = (anchors[0].lon-o.lon)*o.kx;
  z0 = (o.lat-anchors[0].lat)*o.kz;
  assert.ok(Math.hypot(x0-592,z0-421) < .01);
  w.landmarkDemY[id] = y0 = +elevation(x0,z0).toFixed(5);
});
// Coordinates are transformed around the hero's origin before the
// engine rotates each footprint. Tops may lie below that uphill origin.
const mm = v => +v.toFixed(3);
edit('landmarks-meta', ({meta}) => {
  const entries = meta.filter(a => a.id === id);
  assert.equal(entries.length,1);
  const e = entries[0];
  assert.equal(e.ry,0);
  assert.ok(!e.fitProps && !e.collF);
  e.approxDims = e.approxFacade = true;
  e.emissiveNight = 2.64;
  const rect = (a,b,h) => ([x,z,yaw]) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const u = (x-x0)*c - (z-z0)*s, v = (x-x0)*s + (z-z0)*c;
    return [mm(u-a),mm(u+a),mm(v-b),mm(v+b),mm(elevation(x,z)-y0+h),yaw];
  };
  // Only the pole at street level is solid, not the elevated LED face.
  e.coll = [...layout.stalls.map(rect(1.1,.58,2.3)), ...layout.signs.map(rect(.201,.268,7.73))];
  e.trees = 'zelk';
  e.treePts = layout.trees.map(([x,z,h]) => [mm(x-x0),mm(z-z0),h]);
});
edit('seoul-markets', data => {
  const row = data.filter(a => a.id === market);
  assert.equal(row.length,1);
  row[0].v = layout.openCounters.map(i => layout.stalls[i]);
  // every cart of the street model (not only the 19 staffed counters): app-ext/rooftops.js switches their lamps off after trading hours
  row[0].all = layout.stalls;
});
if (process.argv.includes('--write')) {
  for (const [p,b] of changes) writeFileSync(p,b);
} else assert.ok(!changes.length,'Run node scripts/fit-myeongdong-stalls.mjs --write');
console.log(id, layout.stalls.length, 'carts,', layout.openCounters.length, 'counters, floor', y0);
