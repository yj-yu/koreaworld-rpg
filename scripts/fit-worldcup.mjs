// Fit the generated Sangam model to the Seoul tiles. Run after gen_hero_stadiums.py worldcup --site.
// Keep the service road, the small structure beside the stair and every other building index.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { clearLandmarkTrees } from './lib/landmark-tree-clear.mjs';
import { inside } from './lib/clear-circles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), dir = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const ck = '-15,-1', meta = manifest.chunks[ck], buf = fs.readFileSync(path.join(dir, meta.file));
const dec = decodeChunk(new Uint8Array(buf).buffer);
const cx = -7082.3, cz = -360.6; // centroid of the 36 x 37.5 m north stair block
const bi = dec.buildings.findIndex(({pts, h}) => h === 8 && pts.length === 8 &&
  Math.hypot((pts[0]+pts[4])/2-cx, (pts[1]+pts[5])/2-cz) < .15);
assert.ok(bi >= 0, 'review the north stair after a footprint update');
const {pts: P, h} = dec.buildings[bi];
const removeShop = !isHiddenFootprint(P);
if (removeShop) {
  assert.equal(buf.toString('ascii', 0, 4), 'SEOU');
  assert.ok(Math.abs(Math.hypot(P[0]-P[2], P[1]-P[3])-37.5) < .2);
  hideBuildings({ROOT, manifest, manTxt, chunks: new Map([[ck, {ck, meta, buf, dec}]]),
    targets: [{ck, bi, h, P, cx, cz}], tag: 'worldcup'});
  // The old wall also had a storefront in the worker's list of shop fronts.
  for (const task of ['bake-real-shops', 'gen-worker-tables'])
    execFileSync(process.execPath, [`scripts/${task}.mjs`], {cwd: ROOT, stdio: 'inherit'});
}

// Four vertices of the 10 m grid reach or exceed the turf clearance at 16.61 m. All fall within the pitch,
// away from tile seams, overview vertices, survey patches and building foundations.
const file = path.join(dir, 'height_-8_-1.bin'), data = fs.readFileSync(file);
const original = Buffer.from(data);
const {x0, z0, cell, n, heights, cover} = decodeTerrainTile(data);
assert.equal(data.toString('ascii', 0, 4), 'HDEM');
for (const [x, z, old] of [[-7140,-180,166], [-7130,-170,172], [-7120,-170,170], [-7120,-160,171]]) {
  const index = (z-z0)/cell*n+(x-x0)/cell, offset = 16+index*2;
  assert.ok(Number.isInteger(index) && index >= 0 && index < n*n);
  assert.notEqual(cover[index], 3);
  const raw = data.readInt16LE(offset);
  assert.ok([old, 163].includes(raw) && Math.abs(heights[index]*10 - raw) < .01);
  data.writeInt16LE(163, offset);
}
const {origin: o} = manifest;
const {heroLandmarks} = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json')));
const {lat, lon} = heroLandmarks.find(site => site.id === 'worldcup');
const originX = (lon-o.lon)*o.kx, originZ = (o.lat-lat)*o.kz;
const x = originX-5.6, z = originZ+2.2;
// Beyond 480 m the forest shader raises wooded terrain by up to 7 m.
// Use the outside edge of the generated terrace, preserving the trees outside it.
const {meta: sites} = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json')));
const deck = sites.find(site => site.id === 'worldcup').coll.filter(p => p.h === 5);
assert.equal(deck.length, 64);
const outline = deck.map(p => p.pts[1]);
const c = Math.cos(Math.PI/12), s = Math.sin(Math.PI/12);
cover.forEach((type, i) => {
  if (type !== 1) return;
  const a = x0 + i%n*cell, b = z0 + Math.floor(i/n)*cell;
  if (!inside(outline, a-originX, b-originZ)) return;
  const u = (a-x)*c+(b-z)*s, v = (b-z)*c-(a-x)*s;
  const offset = 16+n*n*2+i;
  assert.equal(data[offset], type);
  data[offset] = Math.abs(u) <= 39 && Math.abs(v) <= 58.5 ? 2 : 6;
});
if (!data.equals(original)) fs.writeFileSync(file, data);
// The playground inventory fingerprints building footprints and the raw height tiles.
if (removeShop || !data.equals(original))
  execFileSync(process.execPath, ['scripts/build-playgrounds.mjs'], {cwd: ROOT, stdio: 'inherit'});

clearLandmarkTrees({name:'서울월드컵경기장', x, z, ry:-Math.PI/12}, [
  [0,0,142,'회랑'], [0,-80,72,'북측 데크'], [0,80,76,'남측 데크'], [0,-169,27,'북문 계단'],
]);
