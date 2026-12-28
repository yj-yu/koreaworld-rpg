// Real enforcement cameras as baked (public/data/enforcement, data/enforcement-cameras): form, source, size, every province, known places.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { TILE, decodeCameras, encodeCameras } from '../public/traffic-ext/enforcement/codec.js';
import { SECTIONS } from '../public/traffic-ext/section-cam.js';
import { FIELDS, LIMITS } from '../scripts/enforcement/parse.mjs';
import { SIDO } from '../scripts/lib/power-plants-province.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const at = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const DIR = 'public/data/enforcement/', index = json(DIR + 'index.json'), meta = json('data/enforcement-cameras/meta.json');
const tile = id => { const b = readFileSync(at(DIR + id + '.bin')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

{ // the format gives back what went in, and refuses a broken file
  const c = { x: 16010.25, z: -31999.5, yaw: 1, limit: 80, speed: true, signal: false, zone: 3, fast: true, deck: true, half: 11.5 }, b = encodeCameras(1, -2, [c]).buffer, [d] = decodeCameras('1_-2', b);
  for (const k of ['x', 'z', 'limit', 'speed', 'signal', 'zone', 'fast', 'deck', 'half']) assert.equal(d[k], c[k], k);
  assert.ok(Math.abs(d.yaw - 1) < .01); assert.throws(() => decodeCameras('1_-2', b.slice(0, 8))); assert.throws(() => decodeCameras('1_-2', new ArrayBuffer(8)));
}
{ // the reduced source: only the listed fields, no names, addresses or telephone numbers
  const s = JSON.parse(gunzipSync(readFileSync(at('data/enforcement-cameras/cameras.json.gz'))));
  assert.deepEqual(s.fields, FIELDS); assert.equal(s.license, '이용허락범위 제한 없음'); assert.match(s.home, /data\.go\.kr\/data\/15028200\//);
  for (const r of s.rows) assert.ok(r.length === FIELDS.length && r.every(Number.isFinite) && (r[3] === 0 || LIMITS.includes(r[3])));
  assert.equal(s.rows.length, meta.cameras);
  assert.ok(s.rows.length > 27000 && s.rows.length < 33000, `${s.rows.length} cameras. The police counted 30,248 at the end of April 2026 (red-light-cam.js)`);
}
const files = readdirSync(at(DIR)).filter(f => f.endsWith('.bin')).map(f => f.slice(0, -4)).sort(), all = [];
assert.deepEqual([...index.tiles].sort(), files, 'the index lists the tiles there are');
let bytes = 0;
for (const id of files) {
  const size = statSync(at(DIR + id + '.bin')).size, [gx, gz] = id.split('_').map(Number), cams = decodeCameras(id, tile(id)); bytes += size;
  assert.ok(size <= 12e3, `${id}: ${size} bytes`); assert.ok(cams.length, id);
  for (const c of cams) {
    assert.ok(c.speed || c.signal, id); assert.ok(!c.speed || LIMITS.includes(c.limit), id); assert.ok(c.half > 0 && c.half < 40, id);
    assert.ok(c.x >= gx * TILE && c.x <= (gx + 1) * TILE && c.z >= gz * TILE && c.z <= (gz + 1) * TILE, id);
  }
  all.push(...cams);
}
assert.ok(bytes < 300e3, `${bytes} bytes in all`); assert.equal(all.length, meta.sites);

// every province: most of its cameras found a road, and only Jeju has registered too few to speak for the whole island
assert.deepEqual(Object.keys(meta.provinces), [...SIDO]); assert.deepEqual(meta.partial, ['제주']);
for (const [name, p] of Object.entries(meta.provinces)) { assert.ok(p.onRoad / p.cameras > .9, `${name}: ${p.onRoad} of ${p.cameras}`); assert.ok(p.sites >= (name === '제주' ? 50 : 200), name); }
const jeju = xz(126.55, 33.38);
for (const id of index.partial) { const [gx, gz] = id.split('_').map(Number); assert.ok(Math.hypot((gx + .5) * TILE - jeju[0], (gz + .5) * TILE - jeju[1]) < 60e3, id + ' is on Jeju'); }

// rows of the source looked up by hand
const near = (lat, lon, r = 25) => { const [x, z] = xz(lon, lat); return all.filter(c => Math.hypot(c.x - x, c.z - z) < r); };
assert.ok(near(35.1997952, 128.0707134).some(c => c.limit === 30 && c.zone === 2 && !c.signal), 'Bongwon elementary school, Jinju');
assert.ok(near(36.5585198, 128.6853537).some(c => c.limit === 60 && !c.fast), 'towards the forest office, Andong');
assert.equal(near(36.5737861, 128.7503601, 200).length, 0, 'Dalbit bridge, Andong: the game has no road within 120 m, so the camera is left out');
assert.ok(near(35.2712421, 129.0033731, 40).some(c => c.limit === 100 && c.speed && c.fast), 'Busan outer ring expressway, Gimhae');
// section-cam.js fines at its own gates: a camera of the same limit there would fine one drive twice
for (const S of SECTIONS) for (const g of [S.a, S.b]) assert.ok(!all.some(c => c.limit === S.lim && Math.hypot(c.x - g[0], c.z - g[1]) < 300), S.n);

assert.match(execFileSync(process.execPath, [new URL('../scripts/bake-enforcement-cameras.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' }), /--check: same/);
console.log(`[PASS] enforcement-cameras-bake (${all.length} sites, ${files.length} tiles, ${bytes} bytes)`);
