// Restore the missing theater at the head of Myeongdong 8-gil. Only the
// inline landmark, its vertical datum and localised name belong to this fit.
// See blender/myeongdong_theater.md for the reference views and assumptions.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, realpathSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { tmToWgs84 } from './lib/ngii-hdmap.js';
import { heightAt } from './bake-props.mjs';

const file = name => resolve('public', name);
const read = name => readFileSync(file(name), 'utf8');
const id = 'myeongdong-theater', name = '명동예술극장';
const glb = 'models/heroes/' + id + '.glb';
assert.ok(lstatSync(file(glb)).isFile(), 'build the theater first');

// Interpret the theater's map marker in Korea 2000 / Unified CS. Match
// the bearing of the 80 m section north of the junction in c_1_0.
const [lon, lat] = tmToWgs84(954448.31421935, 1951752.638886, 'EPSG:5179');
const o = JSON.parse(read('chunks/manifest.json')).origin;
const X = (lon-o.lon)*o.kx, Z = (o.lat-lat)*o.kz;
assert.ok(Math.hypot(X-548.199, Z-276.425) < .01);
const ry = +Math.atan2(12.9,80.2).toFixed(9), datum = +heightAt(X,Z).toFixed(5);

// The rounded facade recedes by 32 cm at street level under the canopy.
// Use the door jambs for the pedestrian edge, not the elevated canopy.
const round = v => +v.toFixed(3);
function outline(inset, radius, h) {
  const west = -11.60+inset, east = 13.25-inset;
  const front = 17.48-inset, back = -25.68+inset;
  const pts = [[west,back],[east,back],[east,11.10]];
  for (let i = 0; i <= 10; i++) {
    const a = i*Math.PI/20;
    const pt = [round(6.87+radius*Math.cos(a)),round(11.10+radius*Math.sin(a))];
    if (i && i < 10 || !inset) pts.push(pt);
  }
  pts.push([6.87,front],[west,front]);
  return { pts, h };
}
const coll = [
  outline(0,6.17,17.80),
  [-24.80,-11.60,-6.61,2.82,14.32],
  outline(1.86,4.52,22.22),
  [-6.07,6.07,-19.87,-1.73,23.98],
];
assert.ok(JSON.stringify(coll).length < 1500);
const site = {
  id, name, gu: '중구', inline: true, lat: +lat.toFixed(11), lon: +lon.toFixed(11),
  ry, h: 23.98, r: 32, near: 670, pre: 170, ev: 380, far: false,
  approxDims: true, approxFacade: true, walkableRoof: true, emissiveNight: 1.6, glb, coll,
};

const updates = new Map();
function edit(path, change) {
  const source = read(path), content = JSON.parse(source);
  const encode = () => JSON.stringify(content, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    source.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (source.endsWith('\n') ? '\n' : '');
  assert.equal(encode(), source, 'refusing to reformat ' + path);
  change(content);
  updates.set(path, encode());
}
edit('data/landmarks-meta.json', data => {
  const prior = data.meta.filter(m => m.id===id || m.glb===glb || m.name===name);
  assert.ok(!prior.length || prior.length===1 && prior[0].id===id && prior[0].glb===glb);
  if (prior.length) Object.assign(prior[0], site);
  else data.meta.push(site);
});
edit('data/world-static.json', data => {
  assert.ok(!data.heroLandmarks.some(m => m.id===id || m.name===name));
  data.landmarkDemY[id] = datum;
});
const dict = 'i18n/en.json', en = read(dict), english = 'Myeongdong Theater';
const text = JSON.parse(en)[name] ? en :
  en.replace(/\n}(\n?)$/, ',\n  ' + JSON.stringify(name) + ': ' + JSON.stringify(english) + '\n}$1');
assert.equal(JSON.parse(text)[name], english);
updates.set(dict, text);

const changed = [...updates].filter(([p, b]) => read(p)!==b);
if (process.argv.includes('--check')) {
  assert.deepEqual(changed.map(([p]) => p), [], 'rebuild theater metadata');
} else {
  for (const [p] of changed) {
    const path = file(p), stat = lstatSync(path);
    assert.ok(realpathSync(path)===path && stat.isFile() && stat.nlink===1, 'need a private copy of ' + p);
  }
  for (const [p, b] of changed) writeFileSync(file(p), b);
}
console.log('Myeongdong Theater', { X, Z, datum, changed: changed.map(([p]) => p) });
