// Keep the existing 65 m corner mass, its shops, collision and roof.
// The cinema overlay is fitted to c_1_1, not the nearby POI centroid.
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import assert from 'node:assert/strict';

export function stationCinema() {
  const chunk = new URL('../public/chunks/c_1_1.bin', import.meta.url);
  const matches = decodeChunk(readFileSync(chunk)).buildings.filter(b =>
    b.pts.length===44 && b.h===65 && b.k===3 && Math.hypot(b.pts[0]-630.2,b.pts[1]-564.3)<.03);
  assert.equal(matches.length,1,'review Myeongdong cinema block');
  const pts = matches[0].pts;
  const corners = Array.from({length:pts.length/2},(_,i)=>[pts[i*2],pts[i*2+1]]);
  const [x,z] = [0,1].map(j=>corners.reduce((sum,p)=>sum+p[j],0)/corners.length);
  const dem = heightAt(x,z);
  const edges = corners.map(([a,b],i)=>{
    const [u,v] = corners[(i+1)%corners.length];
    const w = Math.hypot(a-u,b-v);
    const angle = Math.atan2(v-b,a-u);
    const n = Math.ceil(w*2);
    const ground = Array.from({length:n+1},(_,j)=>{
      const X = u+(a-u)*j/n+Math.sin(angle)*.15;
      const Z = v+(b-v)*j/n+Math.cos(angle)*.15;
      return +(heightAt(X,Z)-dem).toFixed(3);
    });
    return { ox:u-x, oz:v-z, w, angle, ground };
  });
  return { x, z, dem, edges };
}

// The hero contains only exterior finishes. Keep the mapped walls and roof in
// the ordinary city mesh at every LOD. There is no extra collision or far box.
function register() {
  const file = name => resolve('public', name);
  const read = name => readFileSync(file(name), 'utf8');
  const id = 'myeongdong-station-cinema', name = 'CGV 명동역 씨네라이브러리';
  const glb = 'models/heroes/'+id+'.glb';
  assert.ok(lstatSync(file(glb)).isFile(), 'build the cinema facade first');
  const {x:X,z:Z,dem} = stationCinema();
  const datum = +dem.toFixed(5);
  const o = JSON.parse(read('chunks/manifest.json')).origin;
  const site = {
    id, name, gu: '중구', inline: true,
    lat: +(o.lat-Z/o.kz).toFixed(11), lon: +(o.lon+X/o.kx).toFixed(11),
    ry: 0, h: 65, r: 34, near: 670, pre: 170, ev: 380, far: false,
    approxDims: true, approxFacade: true, emissiveNight: 1.25, glb, coll: [],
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
  const dict = 'i18n/en.json', en = read(dict), english = 'CGV Myeongdong Station Cine Library';
  const text = JSON.parse(en)[name] ? en :
    en.replace(/\n}(\n?)$/, ',\n  ' + JSON.stringify(name) + ': ' + JSON.stringify(english) + '\n}$1');
  assert.equal(JSON.parse(text)[name], english);
  updates.set(dict, text);

  const changed = [...updates].filter(([p, b]) => read(p)!==b);
  if (process.argv.includes('--check')) {
    assert.deepEqual(changed.map(([p]) => p), [], 'rebuild cinema metadata');
  } else {
    for (const [p] of changed) {
      const path = file(p), stat = lstatSync(path);
      assert.ok(realpathSync(path)===path && stat.isFile() && stat.nlink===1, 'need a private copy of ' + p);
    }
    for (const [p, b] of changed) writeFileSync(file(p), b);
  }
  console.log('CGV Myeongdong Station Cine Library', { X, Z, datum, changed: changed.map(([p]) => p) });

}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) register();
