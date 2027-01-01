// Nationwide Overture building patch (scripts/patch-korea-buildings-overture.mjs, range rule in data/overture-korea-cores.json):
// the South Korea rule on known places, then the shipped m_*.bin tiles: chunks outside South Korea (Kaesong, Haeju, Tsushima, Kyushu)
// and Seoul chunks keep their original records, regional chunks stay within the cap and few are left at the old 440 cap.
// Run: node tests/korea-overture-nationwide.mjs (offline; the byte comparison with the original tiles runs inside a git checkout)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { SKRB_MAGIC, CHUNK, OLD_CAP, M_CAP, HEST_BIT, BASE_REV, toXZ, toLL, makeInRegion, decodeSlotRecords } from '../scripts/patch-korea-buildings-overture.mjs';

const ROOT = process.cwd();
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/overture-korea-cores.json'), 'utf8'));
assert.ok(cfg.region && cfg.release === '2026-11-18.0', 'range is the South Korea region rule');
const inR = makeInRegion(cfg.region);

// ---- 1) region rule ----
const places = {
  in: [['Busan Seomyeon', 35.1578, 129.0597], ['Jeju', 33.4996, 126.5312], ['Marado', 33.117, 126.267], ['Seogwipo', 33.2541, 126.56], ['Baengnyeong', 37.96, 124.68],
    ['Yeonpyeong', 37.666, 125.70], ['Gyodong', 37.79, 126.27], ['Ganghwa', 37.747, 126.488], ['Paju Munsan', 37.856, 126.785], ['Cheorwon', 38.146, 127.313],
    ['Goseong Geojin', 38.445, 128.457], ['Ulleung', 37.484, 130.905], ['Dokdo', 37.241, 131.866], ['Geoje', 34.88, 128.62], ['Gangneung', 37.7519, 128.8761]],
  out: [['Kaesong', 37.97, 126.55], ['Kaepung', 37.88, 126.45], ['Haeju', 38.04, 125.71], ['Kumgang', 38.67, 128.32], ['Tsushima Izuhara', 34.2, 129.29],
    ['Tsushima Hitakatsu', 34.65, 129.47], ['Iki', 33.79, 129.72], ['Fukuoka', 33.59, 130.40], ['Shimonoseki', 33.96, 130.94], ['Pyongyang', 39.03, 125.75], ['Dandong', 40.13, 124.39],
    ['Sunwi island', 37.727, 125.35], ['Yonan coast', 37.80, 126.10], ['Kangryong coast', 37.78, 125.90]],
};
for (const [n, la, lo] of places.in) assert.ok(inR(lo, la), `${n} is in South Korea`);
for (const [n, la, lo] of places.out) assert.ok(!inR(lo, la), `${n} is outside the range`);
console.log(`  region: ${places.in.length} South Korean places in, ${places.out.length} North Korean, Japanese and Chinese places out`);

// ---- 2) shipped tiles ----
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const [W, S, E, N] = cfg.region.bbox, [X0, Z1] = toXZ(S, W), [X1, Z0] = toXZ(N, E), T = CHUNK * 32;
const keys = fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4))
  .filter(k => { const [gx, gz] = k.split('_').map(Number); return (gx + 1) * T > X0 && gx * T < X1 && (gz + 1) * T > Z0 && gz * T < Z1; }).sort();
let regional = 0, est = 0, at440 = 0, over440 = 0, outside = 0, blds = 0;
const outsideSlots = new Map(); // tile -> slots outside the range (compared with the originals below)
for (const k of keys) {
  const [gx, gz] = k.split('_').map(Number);
  const u8 = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', `m_${k}.bin`))), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  assert.equal(dv.getUint32(0, true), SKRB_MAGIC, `m_${k} magic`);
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    if (o1 <= o0 + 2) continue;
    const tx = gx * 32 + (sl & 31), tz = gz * 32 + (sl >> 5), [la, lo] = toLL((tx + 0.5) * CHUNK, (tz + 0.5) * CHUNK);
    const { recs } = decodeSlotRecords(u8, o0, o1, tx, tz), nEst = recs.filter(r => r.hdr & HEST_BIT).length;
    blds += recs.length;
    if (manifest.chunks?.[`${tx},${tz}`] || !inR(lo, la)) {
      assert.ok(recs.length <= OLD_CAP && !nEst, `chunk ${tx},${tz} (${la.toFixed(3)}, ${lo.toFixed(3)}) outside the range was patched`);
      if (!manifest.chunks?.[`${tx},${tz}`]) { outside++; (outsideSlots.get(k) || outsideSlots.set(k, []).get(k)).push(sl); }
      continue;
    }
    regional++; est += nEst;
    assert.ok(recs.length <= M_CAP, `chunk ${tx},${tz}: ${recs.length} > ${M_CAP}`);
    if (recs.length === OLD_CAP) at440++;
    if (recs.length > OLD_CAP) over440++;
  }
}
assert.ok(regional > 50000 && blds > 5e6, `regional chunks decode (${regional} chunks, ${blds} buildings)`);
assert.ok(est > 100000, `estimated-height Overture buildings across the country (${est})`);
assert.ok(at440 < 60, `chunks left at exactly the old 440 cap: ${at440}`);
console.log(`  tiles: ${keys.length} tiles, ${regional} regional chunks (${over440} over ${OLD_CAP}, ${at440} at ${OLD_CAP}), ${est} estimated heights, ${outside} chunks outside the range`);

// ---- 3) chunks outside the range are byte-identical to the original tiles ----
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
let haveBase = false;
try { git('cat-file', '-e', `${BASE_REV}^{commit}`); haveBase = true; } catch { console.log('  (no git history: original tile comparison skipped)'); }
if (haveBase) {
  let cmp = 0;
  for (const [k, sls] of outsideSlots) {
    const a = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', `m_${k}.bin`))), b = zlib.inflateRawSync(git('show', `${BASE_REV}:public/korea/m_${k}.bin`));
    const da = new DataView(a.buffer, a.byteOffset, a.byteLength), db = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (const sl of sls) {
      const sa = a.subarray(da.getUint32(4 + sl * 4, true), da.getUint32(8 + sl * 4, true)), sb = b.subarray(db.getUint32(4 + sl * 4, true), db.getUint32(8 + sl * 4, true));
      assert.equal(Buffer.compare(sa, sb), 0, `m_${k} slot ${sl} outside the range differs from ${BASE_REV}`);
      cmp++;
    }
  }
  assert.ok(cmp > 1000, `outside chunks compared (${cmp})`);
  console.log(`  originals: ${cmp} chunks outside South Korea byte-identical to ${BASE_REV}`);
}
console.log('korea-overture-nationwide: ok');
