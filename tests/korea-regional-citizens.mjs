// Regional citizens in the browser path (gpu-a shots-1211-j item 2: 0 pedestrians at Dongseong-ro at 03 and 12).
// The browser probe (headless Chrome, scratch, not part of this test) found citizens did appear outside Seoul, but few: every regional
// chunk counted as empty in the Seoul-only capacity grid (crowd multiplier at its 0.35 floor), the hour was read at a mid-afternoon
// reference, and citizens ignored __game.hour (the debug hour traffic follows). This test checks the parts node can run:
//  1. regional capacity tiles (public/korea/cp_*.bin) decode into the citizen density model: Dongseong-ro and Seomyeon chunks get
//     outdoor people and a crowd multiplier like Seoul streets, and Seoul cells are never overwritten;
//  2. npc.js wiring: regional capacity loading, peak-hour reference, regional per-chunk ceiling, countInView().
// Run: node tests/korea-regional-citizens.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

const W = fileURLToPath(new URL('..', import.meta.url));
const { decodeKCapTile } = await import('../public/npc/regional-crowd.js');
const { createCitizenDensity, crowdMix } = await import('../public/npc/citizen-density.js');
const O = JSON.parse(fs.readFileSync(W + 'public/chunks/manifest.json', 'utf8')).origin;
const cap = fs.readFileSync(W + 'public/data/citizens/capacity.bin'), curves = JSON.parse(fs.readFileSync(W + 'public/data/citizens/curves.json', 'utf8'));
const dens = createCitizenDensity(cap.buffer.slice(cap.byteOffset, cap.byteOffset + cap.byteLength), curves);
const chunk = (la, lo) => [Math.floor((lo - O.lon) * O.kx / 500), Math.floor((O.lat - la) * O.kz / 500)];
const load = (tx, tz) => { const gx = tx >> 5, gz = tz >> 5, u = zlib.inflateRawSync(fs.readFileSync(W + `public/korea/cp_${gx}_${gz}.bin`)); return decodeKCapTile(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), gx, gz); };

// 1) capacity cells
{
  const [mx, mz] = chunk(37.5636, 126.9850), seoul = dens.outdoorAt(mx, mz, 12.5, false);
  const rows = [];
  for (const [name, la, lo] of [['Dongseong-ro', 35.8690, 128.5960], ['Seomyeon', 35.1578, 129.0597]]) {
    const [tx, tz] = chunk(la, lo), before = dens.outdoorAt(tx, tz, 12.5, false), cells = load(tx, tz), added = dens.addCells(cells);
    assert.equal(before, 0, `${name}: no Seoul capacity cell before (so the crowd multiplier sat at its floor)`);
    assert.ok(added > 100 && cells.some(c => c[0] === tx && c[1] === tz), `${name}: its 16 km capacity tile decodes (${added} cells)`);
    const m = []; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) m.push(crowdMix(dens.outdoorAt(tx + dx, tz + dz, 12.5, false)));
    rows.push(`${name} 3x3 crowd multiplier at 12:30 ${Math.min(...m).toFixed(2)} to ${Math.max(...m).toFixed(2)} (before: 0.35 everywhere)`);
    assert.ok(Math.max(...m) > 0.5 && Math.min(...m) > 0.36, `${name}: chunks count as populated`);
  }
  // a Seoul tile overlapping Seoul cells adds only the cells Seoul lacks
  const [sx, sz] = chunk(37.5636, 126.9850); dens.addCells(load(sx, sz));
  assert.equal(dens.outdoorAt(mx, mz, 12.5, false), seoul, 'Seoul cells keep their own capacity');
  rows.push(`Myeongdong (Seoul grid) ${crowdMix(seoul).toFixed(2)}`);
  console.log('[info] ' + rows.join('; '));
  console.log('[PASS] 1. regional capacity tiles feed the citizen density model');
}

// 2) npc.js wiring
{
  const s = fs.readFileSync(W + 'public/npc/npc.js', 'utf8');
  // korea-crowd-time.mjs checks the hour override against the running NPC manager.
  assert.match(s, /if \(rc\) n3\(\(dx, dz\) => regCap\?\.need\(tx0 \+ dx, tz0 \+ dz\)\)/, 'regional capacity tiles requested around the player');
  assert.match(s, /createRegionalCap\(p => fetch\(assetUrl\(p\)\)/, 'tiles fetched like the other korea tiles');
  assert.match(s, /fh = rc \? 12\.5 : h;/, 'regional reference at the curve peak');
  assert.match(s, /crowdMix\(dens\.outdoorAt\(net\.tx, net\.tz, rc \? fh : h, wkEnd\)\)/, 'regional capacity read at the reference hour');
  assert.match(s, /nCr = min\(\(rc \? 64 : 32\) \*/, 'regional per-chunk ceiling');
  assert.match(s, /countInView\(\) \{/, 'console count');
  for (const k of ['inView', 'active', 'crowd', 'hour', 'hidden', 'walkChains', 'crowdWanted', 'rejected']) assert.ok(s.includes(k + ':'), `countInView reports ${k}`);
  console.log('[PASS] 2. npc.js: regional capacity, peak reference, ceiling, countInView()');
}
// 3) Only listed tiles are fetched: open sea and small islands have none.
{
  const { createRegionalCap } = await import('../public/npc/regional-crowd.js'), asked = [], cap = createRegionalCap(async p => (asked.push(p), null), () => {}, Promise.resolve({ tiles: [1, 2] }));
  cap.need(40, 70); cap.need(3200, 70); await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(asked, ['korea/cp_1_2.bin']);
}
console.log('=== KOREA REGIONAL CITIZENS TESTS PASSED ===');
