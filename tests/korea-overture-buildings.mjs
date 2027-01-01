// Regional m_*.bin building tiles patched with Overture Maps footprints (scripts/patch-korea-buildings-overture.mjs):
// fixture determinism and matching rules, then the shipped tiles: decode, counts within the cap, sane polygons, Seoul untouched.
// Run: node tests/korea-overture-buildings.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import {
  SKRB_MAGIC, CHUNK, OLD_CAP, M_CAP, HEST_BIT, toXZ, toLL, prepareFeature, patchTile, decodeSlotRecords, isSimplePolygon, pip,
} from '../scripts/patch-korea-buildings-overture.mjs';
import { REGIONAL_BLDG_CAP } from '../src/korea-stream.js';
import { polygonArea } from '../src/footprint-metrics.js';

const ROOT = process.cwd();
assert.ok(REGIONAL_BLDG_CAP >= M_CAP, `runtime cap ${REGIONAL_BLDG_CAP} must keep every m_ tile building (${M_CAP})`);

// ---- 1) fixture: one tile, one capped slot ----
const GX = 3, GZ = 1, SL = 37, TX = GX * 32 + (SL & 31), TZ = GZ * 32 + (SL >> 5), CX0 = TX * CHUNK, CZ0 = TZ * CHUNK;
const q = (w, b) => Math.round((w - b + 250) * 64);
function rectRec(cx, cz, w, d, kind = 2, h8 = 20) {
  const b = Buffer.alloc(10);
  b.writeUInt16LE((kind << 4) | (3 << 8), 0); b[2] = h8; b[3] = 0;
  b.writeUInt16LE(q(cx, CX0), 4); b.writeUInt16LE(q(cz, CZ0), 6); b[8] = Math.round(w * 2); b[9] = Math.round(d * 2);
  return b;
}
function fixtureTile() {
  const recs = [];
  // 439 small houses in the north half (z 0..200), plus one 20 x 16 rectangle that is really an L in Overture
  for (let i = 0; recs.length < OLD_CAP - 1; i++) recs.push(rectRec(CX0 + 8 + (i % 40) * 12, CZ0 + 6 + Math.floor(i / 40) * 17, 6, 6));
  recs.push(rectRec(CX0 + 100, CZ0 + 300, 20, 16, 3, 40));
  const signs = Buffer.from([1, 0x10, 0x27, 0x10, 0x27, 5, 2, 0x41, 0x42]); // 1 sign, kept byte for byte
  let slot = Buffer.concat([Buffer.from([OLD_CAP & 255, OLD_CAP >> 8]), ...recs, signs]);
  if (slot.length & 1) slot = Buffer.concat([slot, Buffer.alloc(1)]);
  const raw = Buffer.alloc(4104 + slot.length);
  raw.writeUInt32LE(SKRB_MAGIC, 0);
  for (let i = 0; i <= 1024; i++) raw.writeUInt32LE(4104 + (i > SL ? slot.length : 0), 4 + i * 4);
  slot.copy(raw, 4104);
  return zlib.deflateRawSync(raw, { level: 9 });
}
const ringLL = pts => { const r = []; for (let i = 0; i < pts.length; i += 2) { const [la, lo] = toLL(pts[i], pts[i + 1]); r.push(lo, la); } r.push(r[0], r[1]); return r; };
const rect = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
const X = CX0 + 100, Z = CZ0 + 300;
const feats = [
  // L shape over the 20 x 16 rectangle (notch 8 x 6): replaces it
  { id: '08b-a', ring: ringLL([X - 10, Z - 8, X + 10, Z - 8, X + 10, Z + 8, X + 2, Z + 8, X + 2, Z + 2, X - 10, Z + 2]), height: 0, floors: 0, cls: null, sub: null },
  // same as a house rectangle: matched, not added again, not replaced (already a rectangle)
  { id: '08b-b', ring: ringLL(rect(CX0 + 5, CZ0 + 3, CX0 + 11, CZ0 + 9)), height: 0, floors: 0, cls: null, sub: null },
  // new buildings in the empty south half
  { id: '08b-c', ring: ringLL(rect(CX0 + 300, CZ0 + 300, CX0 + 330, CZ0 + 320)), height: 31, floors: 9, cls: 'commercial', sub: null },
  { id: '08b-d', ring: ringLL([CX0 + 300, CZ0 + 400, CX0 + 320, CZ0 + 400, CX0 + 320, CZ0 + 430, CX0 + 310, CZ0 + 430, CX0 + 310, CZ0 + 410, CX0 + 300, CZ0 + 410]), height: 0, floors: 0, cls: 'residential', sub: null },
  // overlaps 08b-c by half: dropped as a duplicate
  { id: '08b-e', ring: ringLL(rect(CX0 + 315, CZ0 + 305, CX0 + 345, CZ0 + 318)), height: 0, floors: 0, cls: null, sub: null },
  // canopy class and a sliver: skipped
  { id: '08b-f', ring: ringLL(rect(CX0 + 200, CZ0 + 450, CX0 + 230, CZ0 + 470)), height: 0, floors: 0, cls: 'roof', sub: null },
  { id: '08b-g', ring: ringLL(rect(CX0 + 400, CZ0 + 450, CX0 + 440, CZ0 + 451)), height: 0, floors: 0, cls: null, sub: null },
];
const cands = feats.map(prepareFeature).filter(Boolean).filter(c => Math.floor(c.cx / CHUNK) === TX && Math.floor(c.cz / CHUNK) === TZ);
assert.equal(cands.length, 5, 'roof canopy and 1 m sliver are not candidates');
const comp = fixtureTile();
const run = () => patchTile(comp, GX, GZ, (tx, tz) => tx === TX && tz === TZ, () => cands);
const A = run(), B = run();
assert.ok(A.out && Buffer.compare(A.out, B.out) === 0, 'patch output is byte-identical on rerun');
assert.equal(A.tot.replaced, 1, 'the L footprint replaces its rectangle');
assert.equal(A.tot.added, 2, 'two new buildings fill the capped chunk (overlap and duplicates dropped)');
{
  const u8 = zlib.inflateRawSync(A.out), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const o0 = dv.getUint32(4 + SL * 4, true), o1 = dv.getUint32(8 + SL * 4, true);
  const { recs, tail } = decodeSlotRecords(u8, o0, o1, TX, TZ);
  assert.equal(recs.length, OLD_CAP + 2);
  assert.deepEqual([...tail.subarray(0, 9)], [1, 0x10, 0x27, 0x10, 0x27, 5, 2, 0x41, 0x42], 'signs kept');
  const L = recs[OLD_CAP - 1];
  assert.equal(L.nv, 6, 'replaced record is the 6-vertex L');
  assert.equal(L.hdr & 0xfff0, (3 << 4) | (3 << 8), 'kind and roof of the replaced record are kept');
  assert.equal(L.h8, 40, 'height of the replaced record is kept');
  assert.ok(!pip(X - 5, Z + 5, L.pts) && pip(X + 6, Z + 5, L.pts) && pip(X - 5, Z - 3, L.pts), 'notch is open');
  const added = recs.slice(OLD_CAP);
  const tall = added.find(r => pip(CX0 + 315, CZ0 + 310, r.pts)), est = added.find(r => pip(CX0 + 305, CZ0 + 405, r.pts));
  assert.ok(tall && !(tall.hdr & HEST_BIT) && Math.abs(tall.h8 / 2 - 31) < 0.6, 'Overture height used and not marked estimated');
  assert.ok(est && est.hdr & HEST_BIT, 'missing Overture height is estimated and flagged');
  for (const r of [L, ...added]) assert.ok(isSimplePolygon(r.pts) && polygonArea(r.pts) > 12, 'new polygons are simple');
  // other slots stay empty
  for (let i = 0; i < 1024; i++) if (i !== SL) assert.equal(dv.getUint32(4 + i * 4, true), dv.getUint32(8 + i * 4, true));
}
// with the cap at the current count only polygon swaps happen
{
  const r2 = patchTile(comp, GX, GZ, () => true, () => cands, { cap: OLD_CAP });
  assert.equal(r2.tot.added, 0);
}
console.log('  fixture: deterministic, 1 polygon swap, 2 fills, signs kept');

// ---- 2) shipped tiles ----
const cores = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/overture-korea-cores.json'), 'utf8')).boxes;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const tiles = new Set();
for (const { bbox: [w, s, e, n] } of cores) {
  const [x0, z1] = toXZ(s, w), [x1, z0] = toXZ(n, e);
  for (let gx = Math.floor(x0 / CHUNK / 32); gx <= Math.floor(x1 / CHUNK / 32); gx++) for (let gz = Math.floor(z0 / CHUNK / 32); gz <= Math.floor(z1 / CHUNK / 32); gz++) tiles.add(`${gx}_${gz}`);
}
let slots = 0, blds = 0, over440 = 0, polys = 0, badPoly = 0, maxN = 0;
for (const k of [...tiles].sort()) {
  const fp = path.join(ROOT, 'public/korea', `m_${k}.bin`);
  if (!fs.existsSync(fp)) continue;
  const [gx, gz] = k.split('_').map(Number);
  const u8 = zlib.inflateRawSync(fs.readFileSync(fp)), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  assert.equal(dv.getUint32(0, true), SKRB_MAGIC, `m_${k} magic`);
  assert.equal(dv.getUint32(4 + 1024 * 4, true), u8.length, `m_${k} last offset is the payload end`);
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    assert.ok(o1 >= o0, `m_${k} slot ${sl} offsets`);
    if (o1 <= o0 + 2) continue;
    const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5), seoul = !!manifest.chunks?.[`${tx},${tz}`];
    const { recs, tail } = decodeSlotRecords(u8, o0, o1, tx, tz);
    assert.ok(tail.length >= 0 && o0 + 2 <= o1, 'records do not overrun the slot');
    if (tail.length) { const ns = tail[0]; let o = 1; for (let i = 0; i < ns && o + 6 <= tail.length; i++) o += 6 + tail[o + 5]; assert.ok(o <= tail.length, `m_${k} slot ${sl} signs`); }
    slots++; blds += recs.length; maxN = Math.max(maxN, recs.length);
    assert.ok(recs.length <= M_CAP, `m_${k} slot ${sl}: ${recs.length} > cap ${M_CAP}`);
    if (recs.length > OLD_CAP) over440++;
    if (seoul) {
      // Seoul chunks keep their gap-fill only: never raised over the old cap, never patched (no estimated-height bit)
      assert.ok(recs.length <= OLD_CAP, `Seoul chunk ${tx},${tz} in m_${k} raised to ${recs.length}`);
      assert.ok(recs.every(r => !(r.hdr & HEST_BIT)), `Seoul chunk ${tx},${tz} patched`);
    }
    for (const r of recs) {
      const a = polygonArea(r.pts);
      assert.ok(a > 0.5 && a < 480 * 480, `m_${k} slot ${sl}: area ${a}`);
      if (r.nv) { polys++; if (!isSimplePolygon(r.pts)) badPoly++; assert.ok(r.nv >= 3 && r.nv <= 15); }
    }
  }
}
assert.ok(blds > 100000, `core tiles decode (${blds} buildings)`);
// pre-existing V-World polygons are about 0.2 percent self-touching after 0.1 m rounding; Overture swaps must not raise that
assert.ok(badPoly / Math.max(1, polys) < 0.004, `invalid polygons ${badPoly}/${polys}`);
console.log(`  core tiles: ${tiles.size} tiles, ${slots} slots, ${blds} buildings, ${over440} chunks over ${OLD_CAP} (max ${maxN}), ${polys} polygons (${badPoly} self-touching)`);

// ---- 3) Seoul chunk data untouched (when run inside a git checkout) ----
try {
  const st = execFileSync('git', ['status', '--porcelain', '--', 'public/chunks'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(st.trim(), '', `public/chunks changed:\n${st}`);
} catch (e) { if (e.code !== 'ENOENT' && !/not a git repository/.test(String(e.stderr || ''))) throw e; }
console.log('korea-overture-buildings: ok');
