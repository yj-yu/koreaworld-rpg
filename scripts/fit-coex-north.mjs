// Extend the existing COEX block to its northern doors. The mapped 39 m
// extrusion includes the vault. Lower only the slab behind the curved roof.
// The 12 points, use type, neighbouring ASEM Tower, shops and roads stay put.
// See blender/station_coex.md for the reference views.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';

const file = p => new URL('../public/' + p, import.meta.url);
const read = p => readFileSync(file(p));
const json = p => JSON.parse(read(p));
const hash = b => createHash('sha256').update(b).digest('hex');
const updates = new Map();
const id = 'coex-north', name = '코엑스 북문', glb = 'models/heroes/' + id + '.glb';
const original = '340f6a2c0dc771655366b4740879c08e8bb250dd2a8a226c5155517de56681b1';
const manifest = json('chunks/manifest.json');
const item = manifest.chunks['14,11'];
assert.equal(item.file, 'c_14_11.bin');
const path = 'chunks/' + item.file;
const previous = read(path);
const { tx, tz, buildings, roads } = decodeChunk(previous);
const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert.equal(previous.length, item.bytes);
assert.ok(encode().equals(previous), 'chunk codec changed');
const hall = buildings[135];
assert.ok(hall.k === 7 && hall.pts.length === 24);
assert.ok((hall.h === 39 && !hall.hEst) || (hall.h === 33 && hall.hEst));
// Validate the original record even on a repeated run.
const start = buildings.slice(0, 135).reduce((n, b) => n+6+2*b.pts.length, 20);
hall.h = 39;
hall.hEst = 0;
assert.equal(hash(encode().subarray(start, start+54)), original, 'review the changed hall outline');
hall.h = 33;
hall.hEst = 1;
assert.equal(Math.round(Math.max(...buildings.map(b => b.h))), item.maxH);
const corrected = encode();
updates.set(path, corrected);
const arch = 'data/arch-inst/14_11.bin', inst = read(arch);
assert.equal(inst.toString('ascii', 0, 4), 'ARCH');
assert.equal(inst.toString('hex', 16, 48), hash(previous));
assert.equal(inst.readUInt16LE(14), buildings.length);
for (let i = 48; i < inst.length; i += 28) {
  assert.notEqual(inst.readUInt16LE(i+26), 135, 'review a new north hall instance');
}
inst.write(hash(corrected), 16, 'hex');
updates.set(arch, inst);

function edit(path, change) {
  const source = read(path).toString(), content = JSON.parse(source);
  const encode = () => JSON.stringify(content, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    source.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (source.endsWith('\n') ? '\n' : '');
  assert.equal(encode(), source, 'refusing to reformat ' + path);
  change(content);
  updates.set(path, Buffer.from(encode()));
}
edit('data/arch-map/index.json', data => {
  const record = data.chunks[item.file];
  assert.equal(record.chunkSha256, hash(previous));
  record.chunkSha256 = hash(corrected);
});

const source = json('data/world-static.json');
const south = source.heroLandmarks.find(l => l.id === 'coex');
const { kx, kz, lat, lon } = manifest.origin;
const ry = .382, c = Math.cos(ry), s = Math.sin(ry);
const X = (south.lon-lon)*kx-43*c-204*s;
const Z = (lat-south.lat)*kz+43*s-204*c;
const two = v => +v.toFixed(2);
const datum = +heightAt(X, Z).toFixed(5);
const yOff = +(source.landmarkDemY.coex-datum).toFixed(5);

// The old 120 m square left a corner outside the western wall. Use a
// single inset prism in the same HLOD slot, with the north-south bearing
// already quantised by the city encoder. No second far landmark is needed.
const proxyBytes = read(manifest.hlod.file);
const blocks = decodeHLOD(Uint8Array.from(proxyBytes).buffer);
const pack = () => Buffer.from(encodeHLOD(blocks));
assert.ok(pack().equals(proxyBytes));
const proxies = blocks.filter(b => b.kind === 7 && Math.hypot(b.cx-X, b.cz-Z) < 14);
assert.equal(proxies.length, 1);
const [proxy] = proxies;
assert.ok(Math.abs(proxy.yaw-3*Math.PI/8) < 1e-6);
assert.ok((proxy.w === 120 && proxy.d === 120 && proxy.h === 39) ||
  (proxy.w === 170 && proxy.d === 113 && Math.abs(proxy.h-34.4)<.001));
Object.assign(proxy, { cx: X, cz: Z, w: 170, d: 113, h: 34.4 });
updates.set(manifest.hlod.file, pack());

// One walkable arch runs through both halls. The player checks obstruction
// at shoe height + 0.5 m, so divide the 5.21 m rise into 11 increments.
// Reuse the outline of the 7 original south slabs, with smaller steps.
const profile = [];
const edge = i => 59*Math.sqrt(Math.min(1, (i+.5)/11));
for(let i=-11; i<=11; i++) {
  const lo = i>0 ? edge(i-1) : -edge(-i);
  const hi = i<0 ? -edge(-i-1) : edge(i);
  const y = i===0 ? 40.05 : 40.1-5.21*Math.abs(i)/11;
  profile.push([two(lo),two(hi),two(y)]);
}
// Only cells fully supported by the mapped wall get collision, never the
// overhanging cornice. Include the eastern stone pylon in the north return.
const coll = [[-60.18,-59,-87.28,87.09,two(34.84+yOff)]];
for (const [lo, end, top] of profile) {
  const hi = Math.min(end,57.86);
  const xs = [lo, ...[39.47,49.48].filter(u=>u>lo && u<hi), hi];
  for (let i=1; i<xs.length; i++) {
    const a = xs[i-1], b = xs[i];
    const start = a>=39.47 && b<=49.48 ? -92.77 : -87.28;
    coll.push([a,b,start,87.09,two(top+yOff)]);
  }
}
assert.ok(JSON.stringify(coll).length < 1500);
// Bridge the expansion joint over the gap between the two map footprints.
// Walking below it must never hit the roof support as a ground-level wall.
// platformAt uses unrotated local axes. Approximate the top with four chords
// slightly above their endpoints, with a maximum deviation under 0.17 m.
const plat = [];
const y = u => 40.05-5.21*(u/59)**2;
const corner = (u,v) => [+(c*u+s*v).toFixed(3), +(c*v-s*u).toFixed(3)];
for(let i=-2;i<2;i++) {
  const a = i*29, b = (i+1)*29, dy = (y(b)-y(a))/(b-a);
  plat.push({
    pts: [corner(a,87.04), corner(b,87.04), corner(b,88.37), corner(a,88.37)],
    slope: [+(y(a)-dy*a+.157+yOff).toFixed(4), +(-s*dy).toFixed(6), 0, +(c*dy).toFixed(6)]
  });
}
const site = {
  id, name, gu: '강남구', inline: true, lat: +(lat-Z/kz).toFixed(11), lon: +(lon+X/kx).toFixed(11),
  ry, h: 40.13, r: 118, near: 940, pre: 260, ev: 680, far: false,
  approxDims: true, approxFacade: true, walkableRoof: true, yOff, glb, coll, plat
};
edit('data/landmarks-meta.json', data => {
  // Keep every facade, tower and skyline reference at its previous index.
  const south = data.meta.find(m=>m.id==='coex');
  const slabs = profile.map(([a,b,h])=>[two(a-43),two(b-43),-116,42,h,ry]);
  const current = south.coll.slice(1,8);
  if (JSON.stringify(current)!==JSON.stringify(slabs.slice(0,7))) {
    assert.deepEqual(current.map(r=>r[4]),[36.222,38.349,39.625,40.05,39.625,38.349,36.222]);
    assert.ok(current.every(r=>r[2]===-116 && r[3]===42 && r[5]===ry));
    assert.ok(current[0][0]===-102 && current.at(-1)[1]===16);
    south.coll.splice(1,7,...slabs.slice(0,7));
    south.coll.push(...slabs.slice(7));
  }
  assert.deepEqual(south.coll.filter(r=>Array.isArray(r) && r[2]===-116 && r[3]===42 && r[0]>=-102 && r[1]<=16),slabs);
  assert.ok(JSON.stringify(south.coll).length < 1500);
  const prior = data.meta.filter(m => m.id === id || m.glb === glb || m.name === name);
  assert.ok(!prior.length || prior.length === 1 && prior[0].id === id && prior[0].glb === glb);
  if (prior.length) Object.assign(prior[0], site);
  else data.meta.push(site);
});
edit('data/world-static.json', data => {
  assert.ok(!data.heroLandmarks.some(m => m.id === id));
  data.landmarkDemY[id] = datum;
});
const dict = 'i18n/en.json', en = read(dict).toString(), english = 'COEX North Entrance';
const text = JSON.parse(en)[name] ? en :
  en.replace(/\n}(\n?)$/, ',\n  ' + JSON.stringify(name) + ': ' + JSON.stringify(english) + '\n}$1');
assert.equal(JSON.parse(text)[name], english);
updates.set(dict, Buffer.from(text));

const changed = [...updates].filter(([p, b]) => !read(p).equals(b));
if (process.argv.includes('--check')) {
  assert.deepEqual(changed.map(([p]) => p), [], 'rebuild COEX north');
} else {
  // Refuse partial writes into a linked staging tree.
  for (const [p] of changed) {
    const stat = lstatSync(file(p));
    assert.ok(stat.isFile() && stat.nlink === 1, 'make a private copy of '+p+' before rebuilding');
  }
  for (const [p, b] of changed) writeFileSync(file(p), b);
}
console.log('COEX north', { X, Z, datum, yOff, strips: coll.length, changed: changed.map(([p]) => p) });
