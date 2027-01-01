// Restore the missing one-way sections between Euljiro 1-ga and Sungnyemun.
// Geometry comes from the shipped Seoul chunks. Cross-check direction with
// the processed HD lane links. Never insert into the signed mapRoads array.
// OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright
// Southbound ways 708672701, 708858347, 218961360, 383097712, 183272462,
// 1312934686, 333972428, 289213613, 619342756, 919984683 and 619147728.
// Northbound ways 619147726, 619147730, 1499619449, 1499619446,
// 1499619443 and 1499619437.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-decode.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';

const dir = new URL('../public/chunks/', import.meta.url);
const file = fileURLToPath(new URL('manifest.json', dir));
const raw = fs.readFileSync(file, 'utf8'), map = JSON.parse(raw);
assert.equal(map.worldId, 'seoul-world');
const end = raw.endsWith('\n') ? '\n' : '';
assert.equal(JSON.stringify(map) + end, raw, 'Preserve manifest formatting');

// Left and right drivable widths are estimates in metres, inside the
// drawn kerbs and clear of the opposite lane. Wide junction aprons,
// turning pockets and the fifth lane outside the mesh are excluded.
// The tile order fixes IDs -5, -6, ... after the existing local repairs.
const sections = [
  ['0,0', 131, 4.6,6],   ['0,0', 117, 4.7,5.4],  ['0,0', 91, 5.2,7.1],
  ['0,1', 60, 3.7,5.9],  ['0,1', 114, 4,5.1],    ['0,1', 126, 4.2,5.1],
  ['-1,1', 10, 3.3,6.1], ['-1,1', 23, 3.6,6.5],  ['-1,1', 18, 3.6,6.5],
  ['-1,1', 26, 3,4.2],   ['-1,1', 20, 4.1,6.2],  ['-1,1', 127, 3.6,5.7],
  ['0,1', 119, 3.6,5.7],
];
const sides = {
  563:[3.6,5.8], 684:[4.3,5.3], 685:[3.8,4.3], 698:[3.6,5.8], 708:[4.6,4.7],
  742:[5.6,6.6], 744:[5.6,7.4], 754:[5.4,6.6], 755:[4.5,4.5], 756:[4.5,4.6],
};
const tiles = new Map(), dm = x => Math.round(x*10)/10;
const links = sections.map(([key, i, left, right], j) => {
  if (!tiles.has(key)) {
    const cell = map.chunks[key];
    const chunk = decodeChunk(fs.readFileSync(new URL(cell.file, dir)));
    assert.equal(chunk.tx + ',' + chunk.tz, key);
    tiles.set(key, chunk.roads);
  }
  const { c, w, flags, pts } = tiles.get(key)[i];
  assert.ok(c === 2 && (flags & RFLAG_ONEWAY) && !(flags & RFLAG_BRIDGE));
  assert.ok(w >= 2*Math.max(left,right));
  sides[-5-j] = [left,right];
  return [c, dm(w), ...Array.from(pts, dm)];
});
const path = i => {
  if (i < 0) return links[-5-i];
  assert.equal(map.mapOW[i], '1', 'Check one-way approach ' + i);
  return map.mapRoads[i];
};
const gap = (a,b) => Math.hypot(a.at(-2)-b[2],a.at(-1)-b[3]);
for (const chain of [
  [754,-5,-8,-9,698,-11,-12,-13,602],
  [595,-15,563,-16,-17,685,684,-10,708,756,755,-6,742,-7,744],
  [-11,-14,560], [565,-14], [-7,743],
]) for (let i=1; i<chain.length; i++) {
  assert.ok(gap(path(chain[i-1]),path(chain[i])) <= .71, 'Check join at ' + chain[i]);
}

// Check each metre against a same-direction through lane. The HD turns
// numbered 91 and up cannot stand in for a missing main carriageway.
const saved = globalThis.fetch;
globalThis.fetch = async u => {
  assert.equal(u.protocol, 'file:');
  return new Response(fs.readFileSync(u));
};
const { links: hd } = await hdNear(110,385,425).finally(() => { globalThis.fetch = saved; });
let samples = 0, length = 0;
for (const p of links) {
  assert.ok(!map.mapRoads.some(r => r[0]<=4 &&
    Math.hypot(r[2]-p[2],r[3]-p[3])<1 && Math.hypot(r.at(-2)-p.at(-2),r.at(-1)-p.at(-1))<1),
    'Section already in mapRoads');
  for (let i=2; i+3<p.length; i+=2) {
    const x=p[i], z=p[i+1], dx=p[i+2]-x, dz=p[i+3]-z;
    const d=Math.hypot(dx,dz), n=Math.ceil(d);
    length+=d;
    for (let j=0; j<n; j++) {
      const step=(j+.5)*d*d/n;
      const found=hd.some(([a,b,c,f,lane]) => {
        if (lane<1 || lane>8) return false;
        const u=c-a, v=f-b, dot=dx*u+dz*v;
        if (dot<=.9*d*Math.hypot(u,v)) return false;
        const t=((x-a)*dx+(z-b)*dz+step)/dot;
        return t>=0 && t<=1 && Math.abs((a+t*u-x)*dz-(b+t*v-z)*dx)<d*4.5;
      });
      assert.ok(found, 'Check HD direction near ' + [x,z]);
      samples++;
    }
  }
}
if (map.oneWayLinks != null) assert.deepEqual(map.oneWayLinks.slice(0,links.length), links, 'Review existing repairs');
map.oneWayLinks ??= links;
const bounds = map.laneBounds ??= {};
for (const [id, pair] of Object.entries(sides)) {
  if (bounds[id]!=null) assert.deepEqual(bounds[id],pair,'Review existing fit '+id);
  bounds[id]=pair;
}
const out = JSON.stringify(map)+end;
if (out!==raw && process.argv.includes('--write')) {
  assert.equal(fs.realpathSync(file),file,'Stage a regular manifest copy');
  assert.equal(fs.statSync(file).nlink,1,'Stage an independent manifest copy');
  assert.equal(fs.readFileSync(file,'utf8'),raw,'Manifest changed while checking');
  fs.writeFileSync(file,out);
}
console.log('Namdaemun-ro', links.length, 'one-way links,', dm(length), 'm,', samples,
  'HD checks, manifest byte change', Buffer.byteLength(out)-Buffer.byteLength(raw));
