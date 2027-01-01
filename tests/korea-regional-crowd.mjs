// Regional citizens by hour and five-day market crowds (public/npc/regional-crowd.js, used by public/npc/npc.js outside Seoul).
// Before, regional crowds were flat over the day (the citizen capacity grid has Seoul cells only, so crowdMix stayed 0.35, and the
// 40-person cap flattened it further) apart from 4 coarse sidewalk periods (night still 10 to 30 % of rush).
// Checks: the hourly curve re-derives from the repo's seoulsim departures (pulse.json); Seomyeon (Busan) and Dongseong-ro (Daegu)
// are detected as regional (real korea data, offline) and get busy at 12 and 18, near empty at 03; a five-day market on its day and
// hours draws a bigger crowd; npc.js is wired to it. On-screen counts need the browser (gpu-a): npc.js needs the game's sidewalk,
// building and road indexes, so this test measures the crowd scale and the people-in-view cap it sets.
// Run: node tests/korea-regional-crowd.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const W = fileURLToPath(new URL('..', import.meta.url));
const RC = await import('../public/npc/regional-crowd.js');
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const manifest = JSON.parse(fs.readFileSync(W + 'public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 0) the curve is the smoothed seoulsim departure histogram (floor 0.04)
{
  const d = JSON.parse(fs.readFileSync(W + 'public/data/news/pulse.json', 'utf8')).dep;
  const s = d.map((_, h) => 0.25 * d[(h + 23) % 24] + 0.5 * d[h] + 0.25 * d[(h + 1) % 24]), m = Math.max(...s);
  s.forEach((v, h) => assert.ok(Math.abs(Math.max(0.04, v / m) - RC.PED_SHARE[h]) < 0.006, `PED_SHARE[${h}] ${RC.PED_SHARE[h]} vs pulse.json ${(v / m).toFixed(3)}`));
  const R = await import('../public/traffic-ext/regional.js'), am = a => [6, 7, 8, 9].reduce((b, h) => (a[h] > a[b] ? h : b), 6), pm = a => [16, 17, 18, 19, 20].reduce((b, h) => (a[h] > a[b] ? h : b), 16);
  console.log(`[info] peaks: people ${am(RC.PED_SHARE)} h and ${pm(RC.PED_SHARE)} h, traffic ${am(R.RUSH_SHARE)} h and ${pm(R.RUSH_SHARE)} h`);
  assert.ok(Math.abs(am(RC.PED_SHARE) - am(R.RUSH_SHARE)) <= 1 && pm(RC.PED_SHARE) === pm(R.RUSH_SHARE), 'people and traffic peak together');
  console.log('[PASS] 0. hourly people curve matches the repo departures and the traffic rush peaks');
}

// 1) Seomyeon and Dongseong-ro: regional, busy at 12 and 18, near empty at 03
globalThis.fetch = async url => { const s = String(url).replace(/^\.?\//, ''), fp = path.join(W, 'public', s); if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false }; };
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const C = RC.createRegionalCrowd(MARKET_DATA, toXZ), CROWD_MAX = 40;
for (const [name, la, lo] of [['Seomyeon', 35.1578, 129.0597], ['Dongseong-ro', 35.8695, 128.5960]]) {
  const r = kr.detectRegion(la, lo);
  assert.ok(r?.sigungu, `${name} is a regional city (${JSON.stringify(r)})`);
  const [x, z] = toXZ(la, lo), row = {};
  for (const h of [3, 8, 12, 13, 18, 22]) { const q = C.at(x, z, h, 5); row[h] = q; assert.equal(q.market, null); }
  console.log(`[info] ${name} (${r.sigungu}): crowd scale / people in view: ` + Object.entries(row).map(([h, q]) => `${String(h).padStart(2, '0')}h ${q.f.toFixed(2)} / ${q.cap(CROWD_MAX)}`).join(', '));
  // on the hour = halfway between the two hour buckets either side (12:00 = mean of 11 to 12 and 12 to 13)
  assert.ok(row[12].f >= 0.8 && row[18].f >= 0.8 && row[12].cap(CROWD_MAX) >= 32 && row[18].cap(CROWD_MAX) >= 32, `${name} busy at 12 and 18`);
  assert.ok(row[3].f < 0.06 && row[3].cap(CROWD_MAX) <= 4, `${name} near empty at 03`);
  assert.ok(row[13].f < row[12].f && row[22].f < row[18].f / 3, `${name} thins after lunch and late evening`);
}
console.log('[PASS] 1. regional crowds follow the hour at Seomyeon and Dongseong-ro');

// 2) market day: Miryang Arirang market (days 2, 7), 08 to 16
{
  const m = MARKET_DATA.markets.find(q => q[0] === '밀양 아리랑시장'); assert.ok(m, 'market in the list');
  const [x, z] = toXZ(m[2], m[3]), on = C.at(x + 120, z, 11, 17), off = C.at(x + 120, z, 11, 18), late = C.at(x + 120, z, 17, 17), far = C.at(x + 600, z, 11, 17);
  console.log(`[info] ${m[0]} 120 m away at 11h: market day ${on.f.toFixed(2)} / ${on.cap(CROWD_MAX)} (${on.market}), other day ${off.f.toFixed(2)} / ${off.cap(CROWD_MAX)}, market day 17h ${late.market}, 600 m away ${far.market}`);
  assert.equal(on.market, m[0]); assert.ok(on.f > off.f * 1.7 && on.cap(CROWD_MAX) === off.cap(CROWD_MAX) + RC.MKT_CAP, 'market day crowd');
  assert.equal(off.market, null); assert.equal(late.market, null); assert.equal(far.market, null);
  console.log('[PASS] 2. five-day market on its day and hours draws a bigger crowd');
}

// 3) npc.js uses it outside Seoul only
{
  const src = fs.readFileSync(W + 'public/npc/npc.js', 'utf8');
  assert.match(src, /const rc = krR \? regCrowd\(\)\?\.at\(/);
  assert.match(src, /\* \(rc \? rc\.f : 1\)/);
  assert.match(src, /crMax = rc \? rc\.cap\(crMax0\) : crMax0/);
  // the named citizens and the walking crowd share one answer per net, read at the peak hour (fh)
  assert.equal((src.match(/netFlow\(net\.chs, fh, wKey\)/g) || []).length, 1);
  assert.equal((src.match(/flowNet\(net\)/g) || []).length, 2);
  console.log('[PASS] 3. npc.js applies it when korea.detectRegion hits (Seoul unchanged)');
}
console.log('=== KOREA REGIONAL CROWD TESTS PASSED ===');
