// Fit the golden tower to the existing Yeouido block. See blender/sky_63.md.
// Run on a fresh checkout with --write, or omit the flag to inspect the plan.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SEOUL_ORIGIN as origin, heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), id = '63-building';
const pub = p => path.join(ROOT, 'public', p);
const text = p => fs.readFileSync(pub(p), 'utf8');
const worldText = text('data/world-static.json'), world = JSON.parse(worldText);
const metaText = text('data/landmarks-meta.json'), landmarks = JSON.parse(metaText);
const hero = world.heroLandmarks.find(h => h.id === id);
const lm = landmarks.meta.find(h => h.id === id), far = landmarks.farShapes[id];
const angle = .669, c = Math.cos(angle), s = Math.sin(angle);
const lat = 37.519811, lon = 126.940283;
const x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
const round = n => +n.toFixed(3);
const outline = [[-27.2,-16.7],[27.2,-16.7],[27.2,16.7],[-27.2,16.7]]
  .map(([u,v]) => [round(c*u+s*v), round(c*v-s*u)]);
assert.ok((hero.lat === 37.5194 && hero.lon === 126.9403) || (hero.lat === lat && hero.lon === lon));
assert.deepEqual(lm.coll, [[-27,27,-16.5,16.5,249.6,lm.coll[0][5]]]);
assert.ok([-.38, angle].includes(lm.coll[0][5]) && far.length === 4);
assert.ok(far.every(f => f[0] === 'f' && f[10] === lm.coll[0][5]));
assert.ok(far[3][2] === 249.6 && far[3][8] === 24.4);
const ground = +heightAt(x,z).toFixed(2);
assert.equal(ground, 13.14, 'recheck the two landings against changed terrain');

// Replace only the named records. Preserve other projects' precision,
// whitespace and unrelated changes in the two shared catalogues.
function replaceOne(file, before, after) {
  assert.ok(file.includes(before) && file.indexOf(before) === file.lastIndexOf(before), 'ambiguous record');
  return file.replace(before, after);
}
const block = o => JSON.stringify(o,null,2).replaceAll('\n','\n    ');
const next = {...hero, lat, lon, exclusionOutline: outline};
const sky = replaceOne(worldText, block(hero), block(next));
const worldOut = replaceOne(sky, '"63-building": ' + world.landmarkDemY[id], '"63-building": ' + ground);
const aligned = structuredClone(lm), shapes = structuredClone(far);
aligned.coll[0][5] = angle;
for (const shape of shapes) shape[10] = angle;
shapes[3][1] = 21*c;
shapes[3][3] = -21*s;
const changed = replaceOne(metaText, JSON.stringify(lm), JSON.stringify(aligned));
const metaOut = replaceOne(changed, JSON.stringify(far), JSON.stringify(shapes));
assert.deepEqual(JSON.parse(worldOut).heroLandmarks.find(h => h.id === id),next);
assert.deepEqual(JSON.parse(metaOut).farShapes[id],shapes);

// Match the one low generic proxy by its exact footprint, never by
// proximity or height alone. The 14.4 m building across the passage stays.
const manTxt = text('chunks/manifest.json'), manifest = JSON.parse(manTxt);
const ck = '-7,10', meta = manifest.chunks[ck], buf = fs.readFileSync(pub('chunks/' + meta.file));
const dec = decodeChunk(new Uint8Array(buf).buffer);
const bounds = heroLandmarkExclusion(next, () => x, () => z);
const targets = [];
const hash = input => createHash('sha256').update(input).digest('hex');
dec.buildings.forEach(({pts:P,h}, bi) => {
  if (isHiddenFootprint(P)) return;
  let cx=0,cz=0;
  for (let i=0; i<P.length; i+=2) { cx += P[i]; cz += P[i+1]; }
  cx *= 2/P.length; cz *= 2/P.length;
  if (!heroLandmarkHitsBuilding(bounds,P,cx,cz)) return;
  assert.ok(h === 12 && hash(JSON.stringify([...P])) === '012b86bed4f65446cb35587c621dda4ab4eb6c7ca0e278509deb03903b4dd43f',
    'unexpected neighbour under the 63 Building, verify the new footprint');
  targets.push({ck,bi,h,P,cx,cz});
});
const inst = fs.readFileSync(pub('data/arch-inst/-7_10.bin'));
const chunkSha = hash(buf);
assert.equal(inst.subarray(16,48).toString('hex'), chunkSha, 'arch instance out of date');
assert.equal(JSON.parse(text('data/arch-map/index.json')).chunks[meta.file]?.chunkSha256,
  chunkSha, 'arch map out of date');
assert.ok(targets.length <= 1);
console.log(id, lat, lon, angle, ground, 'proxy rows to hide', targets.length);
if (process.argv.includes('--write')) {
  if (targets.length) {
    // A future business or facade must be reviewed, not silently removed.
    const signs = JSON.parse(text('chunks/' + meta.sFile));
    assert.ok(!signs.some(([sx,sz]) => Math.hypot(sx-x,sz-z)<55), 'check shop signs before replacing the proxy');
    if (manifest.hlod?.file) {
      const bytes = fs.readFileSync(pub(manifest.hlod.file)), t = targets[0];
      const hlod = decodeHLOD(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      assert.ok(!hlod.some(b => Math.abs(b.cx-t.cx)<1 && Math.abs(b.cz-t.cz)<1 && Math.abs(b.h-t.h)<.2),
        'check the far skyline before removing a proxy');
    }
    for (let i=0; i<inst.readUInt16LE(12); i++) assert.notEqual(inst.readUInt16LE(74+28*i), targets[0].bi);
    const chunks = new Map([[ck,{ck,meta,buf,dec}]]);
    hideBuildings({ROOT,manifest,manTxt,chunks,targets,tag:id});
  }
  if (worldText !== worldOut) fs.writeFileSync(pub('data/world-static.json'),worldOut);
  if (metaText !== metaOut) fs.writeFileSync(pub('data/landmarks-meta.json'),metaOut);
}
