// Mountains outside Seoul (public/mountains): the table of summits against the map, the rule that places a top on the game's ground, the rules of season and
// weather, the record of climbs, and every piece built on made up ground. Run: node tests/mountain-peaks.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt, CAP } from '../public/nature/kit.js';
import { PEAKS, byId, metres, xz, TONES } from '../public/mountains/peaks.js';
import { climb, topOf, wayDown, REACH, LEVEL } from '../public/mountains/top-rule.js';
import * as S from '../public/mountains/season.js';
import * as record from '../public/mountains/record.js';
import { goals, notice, told } from '../public/mountains/facts.js';
import { pieces, build, summit } from '../public/mountains/tops.js';
import { approach, runs, build as trailBuild } from '../public/mountains/approach.js';
import { near, paint, radii } from '../public/mountains/ground.js';
import { look } from '../public/mountains/plants.js';
import { place } from '../public/mountains/hiker.js';
import { SHELTERS } from '../public/mountains/places.js';
import { build as yard } from '../public/mountains/shelters.js';
import { GATES, gate, reading } from '../public/mountains/gates.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { readRegion } from '../scripts/lib/mountain-map.mjs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url))), { hypot, abs, sin, cos, max, min, PI } = Math;
const ok = m => console.log('[PASS] ' + m), O = J('public/chunks/manifest.json').origin;

{ // the list: 100 mountains less the three of Seoul and the two on the islands; places against other data of the game
  assert.equal(PEAKS.filter(p => p.listed).length, 95); assert.equal(new Set(PEAKS.map(p => p.id)).size, PEAKS.length);
  const [ax, az] = xz(35, 128); assert.ok(abs(ax - (128 - O.lon) * O.kx) < .01 && abs(az - (O.lat - 35) * O.kz) < .01, 'same origin as the map');
  for (const p of PEAKS) { assert.ok(TONES[p.rock] !== undefined && REACH[p.near], p.id); assert.ok(p.ele > 300 && p.ele < 1950, p.id); for (const q of PEAKS) assert.ok(q === p || hypot(p.x - q.x, p.z - q.z) > 1500, `${p.id} and ${q.id} are one place`); }
  // OpenStreetMap by way of Overture knows seven of them too: within 60 m, 400 m where the row says that it is coarse
  const marked = PEAKS.filter(p => p.marked), other = J('public/data/nature/mountain-courses.json').summits;
  for (const p of marked) { const d = min(...other.filter(s => abs(s[3] - p.ele) < 12).map(s => hypot(s[0] - p.x, s[1] - p.z))); assert.ok(d < (p.near === 'w' ? 400 : 60), `${p.id} lies ${Math.round(d)} m from the course map`); }
  assert.equal(marked.length, 7);
}
{ // the coarse overview of the country (2 km) must have mountains where the table says so: ground rises towards the high ones, none lies in the sea
  const b = fs.readFileSync(new URL('../public/data/korea-overview.bin', import.meta.url)), G = decodeTerrainOverview(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const H = (x, z) => G.heights[Math.round((z - G.z0) / G.cell) * G.nx + Math.round((x - G.x0) / G.cell)], A = [], B = [];
  for (const p of PEAKS) { let hi = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) hi = max(hi, H(p.x + i * G.cell, p.z + j * G.cell)); assert.ok(p.id === 'gitdae' || hi > p.ele * .25, `${p.id}: ${hi} m near a top of ${p.ele} m`); A.push(p.ele); B.push(hi); }
  const mean = a => a.reduce((q, v) => q + v, 0) / a.length, ma = mean(A), mb = mean(B), r = mean(A.map((v, i) => (v - ma) * (B[i] - mb))) / Math.sqrt(mean(A.map(v => (v - ma) ** 2)) * mean(B.map(v => (v - mb) ** 2))); assert.ok(r > .85, `heights agree only by ${r}`);
  ok(`${PEAKS.length} summits, heights follow the overview (r ${r.toFixed(2)})`);
}
{ // the district the Forest Service names for each mountain is the district of the nearest place name of the game
  const D = J('data/mountains/districts.json').rows, d = J('public/data/kr-dong-points.json'), u = Uint8Array.from(Buffer.from(d.p, 'base64')), q = new Uint16Array(u.buffer), bad = []; let n = 0;
  const names = d.names.map(s => s.split('|')[1].split(' ').map(t => t.replace(/(?<=.)[시군구]$/, '')));
  for (const p of PEAKS.filter(p => p.listed)) { // places where people live near the top, nearest first (Hongdo is far from the rest of its county): [distance in km, district]
    const near = []; for (let i = 0; i < q.length; i += 3) { const km = hypot((q[i] / 1e4 + 33 - p.lat) * 110.95, (q[i + 1] / 8000 + 124 - p.lon) * 89); if (km < (p.id === 'gitdae' ? 45 : 14)) near.push([km, names[q[i + 2]]]); }
    const around = new Set(near.sort((a, b) => a[0] - b[0]).slice(0, 40).flatMap(a => a[1])); assert.ok(D[p.id], `no district for ${p.id}`); if (!D[p.id].some(t => around.has(t))) bad.push(`${p.id}: ${D[p.id]} against ${[...around]}`); n++;
  }
  assert.deepEqual(bad, []);
  ok(`${n} mountains lie in the districts the Forest Service names`);
}
{ // placement: the top is found where the drawn ground has it, never beyond the reach, never on a higher neighbour
  const cone = (cx, cz, h, w) => (x, z) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (w * w)), p = { x: 1000, z: -500, near: 'o' };
  const off = topOf(cone(1052, -470, 400, 180), p); assert.ok(hypot(off.x - 1052, off.z + 470) < 4, 'finds a top 60 m off the map');
  const two = (x, z) => max(cone(1000, -500, 300, 120)(x, z), cone(1300, -500, 700, 120)(x, z)), t = topOf(two, p); assert.ok(hypot(t.x - 1000, t.z + 500) < 12 || t.off <= REACH.o, 'stays by its own top'); assert.ok(t.off <= REACH.o + .01);
  const flat = topOf(() => 250, p); assert.ok(flat.off < .01, 'a flat top keeps its mapped place'); const small = topOf((x, z) => 300 + (hypot(x - 1060, z + 500) < 15 ? LEVEL * .5 : 0), p); assert.ok(small.off < 1, 'a few centimetres do not move it');
  const slope = topOf((x) => x * .3, p); assert.ok(slope.off <= REACH.o + .01, 'on a slope that goes on it stops at the reach'); assert.ok(topOf(two, { ...p, near: 'w' }).y > 300, 'a coarse position may look farther');
  assert.ok(climb(cone(0, 0, 100, 60), 40, 0, 0, 0, 90)[2] > 99.9);
  // the way down follows the crest: a ridge along +z with steep sides
  const ridge = (x, z) => 500 - abs(x) * .8 - max(0, z) * .15 - max(0, -z) * .7, W = wayDown(ridge, 0, 0, 0); assert.ok(W.length > 15 && W.every(q => abs(q[0]) < 6), 'keeps to the crest'); for (let i = 1; i < W.length; i++) assert.ok(abs(hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]) - 8) < .01);
  assert.ok(wayDown(ridge, 0, 0, 0, { ok: (x, z) => z < 60 }).every(q => q[1] < 60), 'ends before what is in the way');
  const kinds = g => new Set(runs({ pts: Array.from({ length: 12 }, (_, i) => [0, i * 8]) }, (x, z) => 500 - z * g, 5, false).map(r => r.t)); assert.ok(![...kinds(.35)].some(t => 'mr'.includes(t)) && ![...kinds(.03)].some(t => 'gst'.includes(t)), 'steps where it is steep, matting where it is not');
  ok('placement rule and the line of the way up');
}
{ // the tall wood gives way on a top, roads and water do not, and nothing changes farther out
  const n = 105, cell = 10, p = byId.get('gariwang'), tx = Math.floor(p.x / 1000), tz = Math.floor(p.z / 1000), H = (x, z) => 1500 - .3 * hypot(x - p.x - 60, z - p.z), tile = i => { const x0 = i * 1000 - 20, z0 = tz * 1000 - 20, cover = new Uint8Array(n * n).fill(1); for (let q = 0; q < n * n; q += 9) cover[q] = q % 2 ? 0 : 3; const was = cover.slice(), k = paint(near(i, tz), x0, z0, n, cell, H, cover); return { x0, z0, cover, was, k }; };
  assert.deepEqual(near(tx, tz), [p]); assert.equal(near(0, 0).length, 0); const A = tile(tx), B = tile(tx + 1); assert.ok(A.k > 80 && A.k < 400 && B.k > 40, `${A.k} and ${B.k} cells`); // the top lies 50 m from the edge of its tile
  for (const { x0, z0, cover, was } of [A, B]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, d = hypot(x0 + i * cell - p.x - 60, z0 + j * cell - p.z); if (was[q] !== 1 || d > 130) assert.equal(cover[q], was[q]); else if (d < 70) assert.notEqual(cover[q], 1); }
  for (let j = 0; j < n; j++) for (let i = 100; i < 105; i++) if (A.was[j * n + i] === 1 && B.was[j * n + i - 100] === 1) assert.equal(A.cover[j * n + i], B.cover[j * n + i - 100], 'both tiles agree on the ground they share');
  for (const p of PEAKS) { const [a, b, c] = radii(p); assert.ok(a <= b && b <= c && c < 140, p.id); }
}
{ // season, hours, weather
  const D = (m, d) => ({ m, d }); assert.equal(S.fireSeason(D(1, 31)), null); assert.equal(S.fireSeason(D(2, 1)).half, 'spring'); assert.equal(S.fireSeason(D(5, 16)), null); assert.equal(S.fireSeason(D(12, 15)).half, 'autumn'); assert.equal(S.fireSeason(D(12, 16)), null);
  assert.equal(S.parkClosed(D(2, 10)), null); assert.ok(S.parkClosed(D(2, 15)) && S.parkClosed(D(11, 15)) && !S.parkClosed(D(11, 14))); assert.equal(S.entry(D(12, 1)).open, 5); assert.equal(S.entry(D(3, 1)).open, 4);
  assert.ok(!S.mayStart(D(12, 26), 4.5) && S.mayStart(D(12, 26), 6) && !S.mayStart(D(12, 26), 16)); assert.ok(abs(S.topTemp(0, 100, 1700) + 10.4) < .01);
  assert.equal(S.rime({ temp: 3 }), 0); assert.ok(S.rime({ temp: -10, wind: 8, moist: true }) > .9 && S.rime({ temp: -10, wind: 1, clear: true, hour: 15 }) < .15); assert.equal(S.step3(.56, 1), 1); assert.equal(S.step3(.62, 1), 2); assert.equal(S.snowOn({ temp: 5, lying: 1, month: 1 }), 0);
  assert.equal(S.cloudSea({ hour: 12, month: 10, clear: true, top: 1500 }), 0); assert.ok(S.cloudSea({ hour: 6.5, month: 10, clear: true, top: 1500 }) > .6); assert.equal(S.cloudSea({ hour: 6.5, month: 10, clear: true, top: 400 }), 0); assert.ok(S.cloudTop(1500, 500) < 1200);
  let m = 0; for (let i = 0; i < 3000; i++) m += S.cloudMorning(20000 + i, 7, 10); assert.ok(m > 950 && m < 1330, `${m} of 3000 mornings`);
  assert.ok(!S.resting({ hour: 2, month: 5, weekend: true }) && S.resting({ hour: 11.5, month: 1, weekend: true }) && !S.resting({ hour: 11.5, month: 1, weekend: false }) && S.resting({ hour: 11.5, month: 10, weekend: false })); assert.ok(!S.resting({ hour: 11, month: 5, weekend: true, mode: 'rain' }));
  assert.ok(look('azalea', 5).flower > .5 && !look('azalea', 1).leaf && look('eulalia', 10).flower && look('eulalia', 1).straw);
  assert.ok(notice(byId.get('chiak'), D(3, 1)).warn && notice(byId.get('gari'), D(3, 1)).warn && !notice(byId.get('gari'), D(7, 1)) && !notice(byId.get('chiak'), D(7, 1)).warn); assert.ok(reading(D(4, 1), 9)[1].from && reading(D(7, 1), 9)[1].a === 4);
  ok('fire season, entry hours, rime, sea of clouds, people at rest');
}
{ // the record: one climb a day, the hundred count without the additions
  const k = {}, a = record.climb(k, 'jiri', 100); assert.ok(a.first && a.got === 1); assert.equal(record.climb(k, 'jiri', 100), null); assert.equal(record.climb(k, 'jiri', 101).times, 2); assert.equal(record.climb(k, 'banya', 101).got, 1);
  const n = record.next(k, byId.get('jiri').x, byId.get('jiri').z); assert.ok(n && n.id !== 'jiri' && n.listed); for (const p of PEAKS) record.climb(k, p.id, 200); assert.ok(record.climb(k, 'gari', 300).all && record.next(k, 0, 0) === null); assert.ok(JSON.stringify(k).length < 4000, 'small in the save');
  assert.ok(record.onTop({ x: 5, y: 101, z: 0 }, { x: 0, y: 100, z: 0 }) && !record.onTop({ x: 5, y: 300, z: 0 }, { x: 0, y: 100, z: 0 }), 'flying over does not count');
}
{ // shelters stand on real footprints of the building map; walking distances are never shorter than the straight line
  for (const s of SHELTERS) { const [x, z] = xz(s.lat, s.lon), b = readRegion.buildings(x, z, 25)[0]; assert.ok(b && b.w * b.d > 60, s.name); }
  const at = new Map([...SHELTERS.map(s => [s.name, xz(s.lat, s.lon)]), ['천왕봉', [byId.get('jiri').x, byId.get('jiri').z]]]);
  for (const s of SHELTERS) for (const [n, km] of s.to) if (at.has(n)) { const d = hypot(at.get(n)[0] - at.get(s.name)[0], at.get(n)[1] - at.get(s.name)[1]) / 1000; assert.ok(d < km && km < d * 2.2, `${s.name} to ${n}: ${km} km walked, ${d.toFixed(2)} km straight`); }
  const W = JSON.stringify(J('public/data/world-static.json')); for (const g of GATES) { const i = W.indexOf(`"npark-${g.k}"`); assert.ok(i > 0, g.k); const t = W.slice(i, i + 260); assert.ok(t.includes(`"lat":${g.lat}`) && t.includes(`"lon":${g.lon}`), g.k); }
  ok(`${SHELTERS.length} shelters, ${GATES.length} gates on the map`);
}
{ // everything can be built on rough ground, in both seasons, inside the allowance of the shared mesh, and nothing hangs or sinks
  const H = (x, z) => 900 + 60 * Math.exp(-(x * x + z * z) / 26000) - .22 * hypot(x, z) + .5 * sin(x * .11) * cos(z * .13), env = { H, cover: () => 1, free: () => true, road: () => null, low: false, bare: false };
  let most = 0, who = '', count = 0; const run = (s, make) => {
    const out = { far: sculpt(), near: sculpt(), text(t, x, z, nx, nz, hw, y, h) { assert.ok(t && [x, z, nx, nz, hw, y, h].every(Number.isFinite), `${s.k}: ${t}`); assert.ok(y > H(x, z) - .5 && y < H(x, z) + 6, `letters of ${t} ${(y - H(x, z)).toFixed(1)} m over the ground`); }, solid(x, z, r, top) { assert.ok(r > 0 && top > H(x, z) - 1, `${s.k} solid`); }, path(x, z, y) { assert.ok(y > H(x, z) - .1); } };
    let n = 0; for (const _ of make(s, env, out)) assert.ok(++n < 1e5); const f = out.far.done(), g = out.near.done();
    for (const q of [f, g]) for (let i = 0; i < q.p.length; i += 3) { const y = q.p[i + 1] - H(q.p[i], q.p[i + 2]); assert.ok(y > -6 && y < 60, `${s.k}: point ${y.toFixed(1)} m from the ground`); } count++; return f.n + g.n;
  };
  for (const p0 of PEAKS) for (const [month, white] of [[5, { snow: 0, rime: 0 }], [1, { snow: 2, rime: 2 }]]) {
    const p = { ...p0, x: 0, z: 0 }, t = topOf(H, p); let n = 0; for (const s of pieces(p, t, env, white, month)) n += run({ ...s, k: p.id + s.part }, build); if (n > most) { most = n; who = p.id; }
    if (p.marked) assert.ok(!pieces(p, t, env, white, month)[0].c.stone, 'mountain-courses.js has the stone of ' + p.id);
    if (month === 5 && !p.marked) { const A = approach({ p, x: t.x, z: t.z }, env, goals(p), notice(p, { m: 4, d: 1 })); assert.ok(A.length > 12, p.id); if (p.i % 9 === 0) for (const s of A) run({ ...s, white }, (q, e, o) => build({ ...q, make: s.t ? trailBuild : null }, e, o)); }
  }
  assert.ok(most < CAP * .8, `${who} has ${most} corners`);
  for (const s of SHELTERS) run({ ...s, x: 0, z: 0 }, yard); for (const d of [{ m: 3, d: 1 }, { m: 7, d: 1 }]) run({ ...GATES[0], x: 0, z: 0, day: d }, gate);
  ok(`${count} pieces built, at most ${Math.round(most / 3)} triangles on one top (${who})`);
}
for (const p of PEAKS) { assert.match(metres(p), /^[\d,]+m$/); for (const [n, d] of goals(p)) assert.ok(n && /km$/.test(d)); assert.equal(typeof told(p), 'string'); }
for (let d = 0; d < 60; d++) { const a = place({ x: 0, z: 0, i: 3 }, 0, d), r = hypot(a.x, a.z); assert.ok(r > 3.5 && r < 5.1 && a.age < 70); assert.deepEqual(a, place({ x: 0, z: 0, i: 3 }, 0, d), 'the same person all day'); }
assert.equal(summit({ ...PEAKS[0], id: 'x' }, () => 5).ver, 1); ok('words and people');
