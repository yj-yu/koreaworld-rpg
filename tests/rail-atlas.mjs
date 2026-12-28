// The journey atlas can grow independently of the rideable 3D track set.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { railNetwork } from '../public/metro/intercity.js';

const json = path => JSON.parse(readFileSync(new URL('../public/'+path+'.json', import.meta.url)));
const {origin:o} = json('chunks/manifest');
const {names} = json('data/regional-names');
// Reconstruct the sparse entrance offsets independently from the game.
const offsets = new Map();
for (let i = 0; i < RAIL_DATA.exits.length; i += 3) {
  const [index, lat, lon] = RAIL_DATA.exits.slice(i, i + 3);
  assert.ok(RAIL_DATA.stations[index] && !offsets.has(index));
  offsets.set(index, [lat, lon]);
}
const expected = RAIL_DATA.stations.map(([name,a,b], index) => {
  const [lat, lon] = offsets.get(index) ?? [0, 0];
  return [name.endsWith('역') ? name : name+'역', 'rail',
    Math.round((b + lon / 1e6 - o.lon) * o.kx), Math.round((o.lat - (a + lat / 1e6)) * o.kz)];
});
assert.deepEqual(names.filter(row=>row[1]==='rail'), expected, 'rail pins must match the journey exits');
for (const [station,,x,z] of expected) {
  const here = names.filter(([name,,u,v])=>name===station && Math.hypot(x-u,z-v)<=25);
  assert.equal(here.length,1,station+' has a duplicate map pin');
}

const {lines,stations,services} = railNetwork(o);
const codes = ['K1','K2','K3','K4','S1','S2','K5','K6','M1'];
assert.deepEqual(Object.keys(lines),codes);
assert.deepEqual(services.map(s=>s.line),codes);
for (const [i,s] of stations.entries()) {
  assert.equal(s.id,'rail-'+i);
  assert.ok(s.lines.length>0);
  for (const code of s.lines) assert.ok(lines[code].indices.includes(i));
}
for (const [code,line] of Object.entries(lines)) {
  assert.equal(line.brand, {K:'ktx',S:'srt',M:'mugunghwa'}[code[0]]);
  assert.ok(line.indices.every(i=>stations[i]?.lines.includes(code)));
}
console.log('[PASS]',expected.length,'rail map labels and',services.length,'physical services');
