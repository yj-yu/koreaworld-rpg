// The player's own 119 run outside Seoul: public/carjack/em-base-core.js, used by public/carjack/carjack.js.
//  1. selection: the place list where it reaches (Seoul unchanged), then the real base, then nothing
//  2. real towns: the old list (public/data/seoul-emergency.json) is hundreds of km from Busan, Jinju and Andong, while the baked
//     bases (public/data/bases/gyeongnam.json, public/data/bases/gyeongbuk.json) have an emergency room and a fire station in town
//  3. wiring: carjack.js asks through the core, loads it on demand, and keeps the list alone until it has arrived
// Run: node tests/carjack-em-base.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MAX, pick } from '../public/carjack/em-base-core.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// 1. selection
{
  const near = { n: '가까운병원', x: 1, z: 2, d: 900 }, far = { n: '먼병원', x: 0, z: 0, d: 300000 }, base = { kind: 'hospital', name: '온병원', x: 5, z: 6, d: 861, grade: 2 };
  assert.equal(pick('hospital', near, base), near, 'the list wins where it reaches');
  assert.equal(pick('hospital', { ...near, d: MAX.hospital }, null).d, MAX.hospital);
  assert.deepEqual(pick('hospital', far, base), { n: '온병원', x: 5, z: 6, d: 861 });
  assert.deepEqual(pick('hospital', null, base), { n: '온병원', x: 5, z: 6, d: 861 });
  assert.equal(pick('hospital', far, null), null); assert.equal(pick('hospital', null, undefined), null);
  assert.equal(pick('hospital', far, { ...base, d: MAX.hospital + 1 }), null, 'a base out of reach is not near');
  assert.equal(pick('fire', { n: '성남소방서', x: 0, z: 0, d: 304651 }, null), null, 'no station of the capital area is named in Busan');
  assert.equal(pick('fire', { n: '성남소방서', x: 0, z: 0, d: 304651 }, { name: '부산진소방서', x: 1, z: 1, d: 436 }).n, '부산진소방서');
  assert.ok(MAX.hospital === 6000 && MAX.fire > MAX.hospital);
  console.log('[PASS] 1. the list where it reaches, then the real base, then nothing');
}

// 2. real towns
{
  const O = read('public/chunks/manifest.json').origin, xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
  const list = read('public/data/seoul-emergency.json');
  const listed = (rows, x, z) => rows.map(([n, la, lo]) => { const [px, pz] = xz(la, lo); return { n, x: px, z: pz, d: Math.hypot(px - x, pz - z) }; }).sort((a, b) => a.d - b.d)[0];
  const based = (rows, x, z, max) => rows.map(([name, bx, bz]) => ({ name, x: bx, z: bz, d: Math.hypot(bx - x, bz - z) })).filter(b => b.d <= max).sort((a, b) => a.d - b.d)[0] || null; // dispatch.nearest
  const out = [];
  for (const [town, lat, lon, file, er, station] of [['Busan Seomyeon', 35.1578, 129.0597, 'gyeongnam', '온병원', '부산진소방서'], ['Jinju', 35.18, 128.1076, 'gyeongnam', '경상국립대학교병원', '진주소방서'], ['Andong', 36.5684, 128.7294, 'gyeongbuk', '안동의료원', '안동소방서']]) {
    const [x, z] = xz(lat, lon), B = read(`public/data/bases/${file}.json`);
    const h0 = listed(list.hospitals, x, z), f0 = listed(list.fire, x, z);
    assert.ok(h0.d > 100e3 && f0.d > 100e3, `${town}: the old list is in the capital area`);
    const h = pick('hospital', h0, based(B.hospital, x, z, MAX.hospital)), f = pick('fire', f0, based(B.fire, x, z, MAX.fire));
    assert.equal(h.n, er, town); assert.equal(f.n, station, town); assert.ok(h.d < 2000 && f.d < 2000);
    out.push(`${town} ${h.n} ${Math.round(h.d)} m, ${f.n} ${Math.round(f.d)} m (list: ${h0.n} ${Math.round(h0.d / 1000)} km)`);
  }
  // in Seoul the list still answers
  const [sx, sz] = xz(37.5665, 126.978), s = listed(list.hospitals, sx, sz);
  assert.equal(pick('hospital', s, { name: 'x', x: 0, z: 0, d: 1 }), s);
  console.log('[PASS] 2. ' + out.join('; '));
}

// 3. wiring
{
  const src = fs.readFileSync('public/carjack/carjack.js', 'utf8');
  assert.ok(src.includes("emBase('fire', EM?.fire, x, z)") && src.includes("emBase('hospital', EM?.hospitals, C.pos.x, C.pos.z)"));
  assert.ok(/import\(new URL\('\.\/em-base-core\.js', import\.meta\.url\)\.href\)/.test(src) && !/^import .*em-base-core/m.test(src), 'loaded on demand');
  assert.ok(/emPick \? emPick\.pick\(kind, a, tr\(\)\?\.dispatch\?\.nearest\?\.\(kind, x, z, emPick\.MAX\[kind\]\)\) : a/.test(src), 'the list alone until the core has arrived');
  assert.ok(!/nearestOf\(EM\?\./.test(src), 'no direct reading of the list is left');
  console.log('[PASS] 3. carjack.js asks through the core and loads it with the first 119 vehicle');
}
