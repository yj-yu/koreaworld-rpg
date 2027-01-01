import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {decode, alongAxis} from '../public/props-ext/small-stations/data.js';
import {boardSites, crossCut, FROM_STATION} from '../public/props-ext/timetable/board-sites.js';
import {AT, nameSites, namesFor} from '../public/props-ext/timetable/name-board.js';
import {createBoards, REPAINT} from '../public/props-ext/timetable/departure-board.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url)));
const stations = decode(read('data/small-stations')), tiles = read('data/railways').k;

// Reconstruct railways.js principal axes from the actual decimetre tile
// polygons. Uniform elevation isolates sign placement from terrain streaming.
function platform(pp) {
  const n = pp.length / 2;
  let x = 0, z = 0;
  for (let i = 0; i < pp.length; i += 2) {
    x += pp[i] / 10;
    z += pp[i + 1] / 10;
  }
  x /= n;
  z /= n;
  let xx = 0, xz = 0, zz = 0;
  for (let i = 0; i < pp.length; i += 2) {
    const dx = pp[i] / 10 - x, dz = pp[i + 1] / 10 - z;
    xx += dx * dx;
    zz += dz * dz;
    xz += dx * dz;
  }
  const angle = Math.atan2(2 * xz, xx - zz) / 2, ux = Math.cos(angle), uz = Math.sin(angle);
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < pp.length; i += 2) {
    const t = (pp[i] / 10 - x) * ux + (pp[i + 1] / 10 - z) * uz;
    a = Math.min(a, t);
    b = Math.max(b, t);
  }
  return [x + ux * (a + b) / 2, z + uz * (a + b) / 2, ux, uz, b - a, 2, pp];
}

const platforms = [];
for (let i = 0; i < tiles.length; i += 2) {
  const tile = read('korea/rw_' + tiles[i] + '_' + tiles[i + 1]);
  for (const [pp] of tile.p || []) platforms.push(platform(pp));
}
const affected = new Set();
let before = 0, after = 0, moved = 0, eligible = 0, corrected = 0;
for (const p of platforms) {
  const [x, z, ux, uz, len, , outline] = p;
  const dist = s => Math.hypot(x - s.x, z - s.z);
  const station = stations.filter(s => dist(s) < FROM_STATION).sort((a,b) => dist(a) - dist(b))[0];
  if (!station) continue;
  const boards = boardSites([p], x, z, station);
  if (!boards.length) continue;
  eligible++;
  const sites = nameSites([p], boards);
  const initial = AT.filter(t => {
    const c = Math.abs(t) < len / 2 - 6 && crossCut(outline, x, z, ux, uz, t);
    return c && c[1] - c[0] >= 3;
  });
  assert.equal(sites.length, initial.length);
  const at = sites.map(q => (q.x - x) * ux + (q.z - z) * uz);
  for (const [i,t] of at.entries()) {
    if (Math.abs(t - initial[i]) < .001) continue;
    assert.ok(len >= 180 && initial[i] !== -16);
    const m = (sites[i].z - z) * ux - (sites[i].x - x) * uz;
    for (const d of [-1.35, 0, 1.35]) {
      const [a,b] = crossCut(outline, x, z, ux, uz, t + d, true);
      assert.ok(a <= m - 1.4999 && b >= m + 1.4999);
    }
  }
  if (len < 180 || sites.length !== 3) continue;
  const maxWalk = ts => Math.max(len/2 + ts[0], len/2 - ts[2], (ts[1]-ts[0])/2, (ts[2]-ts[1])/2);
  assert.ok(maxWalk(at) <= maxWalk(AT) + .001);
  if (maxWalk(AT) - maxWalk(at) > 1) {
    moved++;
    before += maxWalk(AT);
    after += maxWalk(at);
    affected.add(station.name);
  }
}
assert.ok(moved > 200 && affected.size > 100 && after < before * .55);

for (const [i, station] of stations.entries()) {
  const near = boardSites(platforms, station.x, station.z, station);
  const signs = nameSites(platforms, near, stations, i);
  const expected = namesFor(stations, i, signs);
  for (const s of signs) {
    assert.deepEqual(alongAxis(stations, i, s.ux, s.uz), expected);
  }
  if (nameSites(platforms, near).some((q,k) => q.ux !== signs[k].ux || q.uz !== signs[k].uz)) corrected++;
}
assert.ok(corrected > 0);

// Arrival before the repaint interval must not show the previous city's
// timetable. Exercise the real texture and geometry with a text recorder.
const prev = {document:globalThis.document, fetch:globalThis.fetch};
globalThis.document = {baseURI:'https://example.invalid/'};
globalThis.fetch = async () => ({ok:true,json:async () => read('data/small-stations')});
try {
  const scene = new THREE.Scene(), words = [];
  const ctx = {fillText(word,x,y){ if (y === 30) words.push(word); },fillRect(){}};
  let here;
  const service = {min:100,station:() => here,departures:() => []};
  const boards = createBoards({THREE,scene,service,canvas:() => ({getContext:() => ctx})});
  const usable = stations.filter(s => boardSites(platforms,s.x,s.z,s).length);
  for (const s of usable.slice(0,2)) {
    here = {...s,i:stations.indexOf(s)};
    boards.update(REPAINT/2, s.x, s.z, platforms);
    assert.equal(words.at(-1), s.name + '\uC5ED');
    assert.equal(scene.children.length,1);
  }
  boards.dispose();
  assert.equal(scene.children.length,0);
} finally {
  Object.assign(globalThis,prev);
}
console.log('PASS platform names', {eligible,moved,stations:affected.size,before:before/moved,after:after/moved,corrected});
