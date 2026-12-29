// Insect and plant house and butterfly garden of Seoul Forest: outside (public/nature/insecthouse.js), room and rules (public/sights/insecthouse*.js).
// Run: node tests/sights-insecthouse.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
const Real = Date; let now = Real.UTC(2026, 11, 24, 3);
globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const N = await import('../public/nature/insecthouse.js'), R = await import('../public/sights/insecthouse-room.js'), S = await import('../public/sights/insecthouse.js');
const { hypot, abs } = Math, pass = s => console.log('[PASS] ' + s);

{ // outside: two stable sites, finite, in budget, the way in is free, the garden shut in the cold months
  const L = N.sites(null, N.HOUSE.x, N.HOUSE.z, 320); assert.deepEqual(L, N.sites(null, N.HOUSE.x, N.HOUSE.z, 300)); assert.equal(L.length, 5); assert.equal(N.sites(null, 0, 0, 200).length, 0);
  const line = (coll, a, b, r = .3) => { const n = 60; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (coll.some(([X, Z, R]) => abs(X - x) < R + r && abs(Z - z) < R + r)) return false; } return true; };
  for (const [when, bare] of [[Real.UTC(2026, 11, 24, 3), true], [Real.UTC(2026, 5, 17, 3), false]]) {
    now = when; const say = []; for (const s of L) {
      const coll = [], out = { far: sculpt(), near: sculpt(), coll: [], ways: [], text() {}, solid(x, z, r, top) { assert.ok([x, z, r, top].every(Number.isFinite)); coll.push([x, z, r]); }, path() {} }, env = { H: (x, z) => 14 + .004 * (x - 5400), cover: () => 1, free: () => true, road: () => null, winter: bare, bare };
      for (const _ of N.build(s, env, out)); const f = out.far.tris, n = out.near.tris; say.push(`${s.k} ${f} + ${n}`); assert.ok(f < 2600 && n < 2500, `${s.k}: ${f} + ${n}`); for (const o of [out.far.done(), out.near.done()]) assert.ok(o.p.every(Number.isFinite));
      if (s.k === 'house') assert.ok(line(coll, N.world(s, N.PORCH[0] - 9, N.PORCH[1]), N.world(s, N.PORCH[0] - 3.4, N.PORCH[1])), 'way to the door');
      else if (s.k === 'walk') assert.ok(!coll.length);
      else if (s.k === 'frame' || s.k === 'rest') assert.ok(coll.length > 10);
      else { assert.equal(line(coll, N.world(s, -N.GARDEN.h - 4, N.GATE[1]), N.world(s, -N.GARDEN.h + 1, N.GATE[1])), !bare, `gate, ${bare ? 'winter' : 'summer'}`); if (!bare) { const E = -N.GARDEN.h + 1; assert.ok(line(coll, N.world(s, E, N.GATE[1]), N.world(s, E, .8), .25) && line(coll, N.world(s, E, .8), N.world(s, -1.5, .8)), 'way from the door to the middle'); } }
    } pass(`outside in ${bare ? 'December' : 'June'}: ${say.join(', ')} triangles, ways free`);
  }
}
{ // both fronts stand on one line and look at the same walk (photographs), and the plain ones for the distance have the same size
  const F = await import('../public/nature/seoulsup-far.js'), n = [-Math.cos(N.YAW), Math.sin(N.YAW)], d = (s, u) => { const p = N.world(s, u, 0); return p[0] * n[0] + p[1] * n[1]; }; assert.ok(abs(d(N.HOUSE, N.PORCH[0]) - d(N.GARDEN, N.GATE[0])) < 1.5); assert.ok(n[1] < -.8, 'north');
  const [a, b] = F.GLASS; assert.deepEqual([a.x, a.z, a.half, a.E, a.T], [N.HOUSE.x, N.HOUSE.z, N.HOUSE.hx, N.SHELL.eave, N.SHELL.ridge]); assert.deepEqual([b.x, b.z, b.half, b.E, b.T], [N.GARDEN.x, N.GARDEN.z, N.GARDEN.h, N.SHELL.low, N.SHELL.high]); assert.ok(Math.abs(Math.sin(a.yaw - N.YAW)) < .002 && Math.cos(a.yaw - N.YAW) > 0); pass('fronts on the walk of bricks');
  { // the made-up three storeys on the outline of the toilets are gone
    const { decodeChunk } = await import('../src/chunk-format.js'), { isHiddenFootprint } = await import('../scripts/lib/carriageway-buildings.mjs'), b = readFileSync(new URL('../public/chunks/c_10_5.bin', import.meta.url)); for (const q of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).buildings) { const p = q.pts, k = p.length / 2; let x = 0, z = 0; for (let i = 0; i < k; i++) { x += p[i * 2] / k; z += p[i * 2 + 1] / k; } if (Math.hypot(x - N.REST.x, z - N.REST.z) < 6) assert.ok(isHiddenFootprint(p), 'house on the toilets'); } pass('toilets instead of a house'); }
}
{ // hours: Mondays shut, an hour less in winter; butterflies May to October
  for (let m = 1; m <= 12; m++) assert.equal(S.hours(m, 1), null); assert.deepEqual(S.hours(12, 4), [10, 16]); assert.deepEqual(S.hours(6, 0), [10, 17]);
  assert.equal(S.state(9.9, 6, 3), 'early'); assert.equal(S.state(10, 6, 3), 'open'); assert.equal(S.state(16.5, 6, 3), 'open'); assert.equal(S.state(16.5, 12, 3), 'late'); assert.equal(S.state(12, 6, 1), 'closed');
  assert.deepEqual([...Array(12)].map((_, i) => +!!S.gardenOpen(12, i + 1, 3)), [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0]); assert.ok(!S.gardenOpen(12, 6, 1)); pass('hours, Mondays, season of the butterflies');
}
{ // wrestling: patience wins, hammering and doing nothing do not
  const play = (seed, act) => { const b = S.newBout(seed); let t = 0; while (!b.over && t < 120) { act(b, t); S.boutStep(b, 1 / 60); t += 1 / 60; } return [b.over, t]; };
  let fast = 0, wins = 0; for (let i = 1; i <= 40; i++) { let up = 0; const [w, t] = play(i * 977, b => { up = b.up ? up + 1 / 60 : 0; if (up > .28) S.shove(b); }); if (w > 0) { wins++; fast += t; } assert.ok(play(i * 977, () => {})[0] < 0, 'nobody wins by watching'); assert.ok(play(i * 977, b => { S.shove(b); })[0] < 0, 'hammering loses'); }
  assert.ok(wins >= 38, `${wins} of 40 won with a reaction of 0.28 s`); fast /= wins; assert.ok(fast > 3 && fast < 30); pass(`bout: ${wins} of 40 won by reacting, ${fast.toFixed(1)} s each; hammering and waiting lose`);
}
{ // tortoise: comes to the leaf, eats, never leaves its pen
  let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, inside = t => t.x > R.PEN.x0 && t.x < R.PEN.x1 && t.z > R.PEN.z0 && t.z < R.PEN.z1, T = []; const t = S.newTortoise(); for (let i = 0; i < 60 * 300; i++) { S.tortoiseStep(t, 1 / 60, null, rnd); assert.ok(inside(t)); }
  for (const leaf of [{ x: R.PEN.x0 + .32, z: 9 }, { x: 16, z: R.PEN.z0 + .3 }, { x: 22, z: R.PEN.z0 + .3 }]) { const a = S.newTortoise(); let s = 0; while (a.bites < 4 && s < 60) { S.tortoiseStep(a, 1 / 60, leaf, rnd); s += 1 / 60; assert.ok(inside(a)); } assert.equal(a.bites, 4, `leaf at ${leaf.x}, ${leaf.z}`); T.push(s.toFixed(0)); } pass(`tortoise eats after ${T.join(', ')} s and stays in its pen`);
}
{ // carp: always in the water, gather when called
  const F = S.newCarp(12), wet = f => ((f.x - R.POND.x) / R.POND.a) ** 2 + ((f.z - R.POND.z) / R.POND.b) ** 2 < 1; for (let i = 0; i < 3600; i++) { S.carpStep(F, 1 / 60, null); assert.ok(F.every(wet)); }
  const c = S.callAt(R.BRIDGE.x, R.POND.z, 1.5); assert.ok(c); for (let i = 0; i < 1500; i++) { S.carpStep(F, 1 / 60, c); assert.ok(F.every(wet)); } const n = F.filter(f => hypot(f.x - c.x, f.z - c.z) < 1.2).length; assert.ok(n >= 9, `${n} of 12 came`); assert.equal(S.callAt(-17, 8, 0), null); pass(`carp: ${n} of 12 gather`);
}
{ // plan: every place can be walked to from the door, the camera has room
  const g = .2, key = (x, z, y) => `${Math.round(x / g)},${Math.round(z / g)},${y > 3.9 ? 2 : 1}`, seen = new Map(), y0 = R.step(R.DOOR[0], R.DOOR[1] - 1, 0); assert.equal(y0, 0); const Q = [[Math.round(R.DOOR[0] / g) * g, Math.round((R.DOOR[1] - 1) / g) * g, 0]]; seen.set(key(...Q[0]), 0);
  while (Q.length) { const [x, z, y] = Q.pop(); for (const [a, b] of [[g, 0], [-g, 0], [0, g], [0, -g]]) { const X = x + a, Z = z + b, h = R.step(X, Z, y); if (h === null) continue; const k = key(X, Z, h); if (!seen.has(k)) { seen.set(k, h); Q.push([X, Z, h]); } } }
  const near = (x, z, up, r = .5) => { for (let a = -r; a <= r; a += g) for (let b = -r; b <= r; b += g) if (seen.has(key(x + a, z + b, up ? 4.2 : 0))) return true; return false; };
  for (const [n, x, z, up] of [['log', R.LOG.x, R.LOG.z + .75], ['pen', R.PEN.x0 - .5, 9], ['pen front', 18, R.PEN.z0 - .5], ['bridge', R.BRIDGE.x, R.POND.z], ['cactus side', 18.5, -4], ['first chair', R.CHAIRS[0].x - .9, R.CHAIRS[0].z, 1], ['second chair', R.CHAIRS[1].x - .9, R.CHAIRS[1].z, 1]]) assert.ok(near(x, z, up), 'reach ' + n);
  for (const [x, z] of S.ROUND) assert.equal(R.step(x, z, 0), 0, `visitors at ${x}, ${z}`); for (let i = 0; i < S.ROUND.length; i++) { const a = S.ROUND[i], b = S.ROUND[(i + 1) % S.ROUND.length]; for (let k = 0; k <= 20; k++) assert.notEqual(R.step(a[0] + (b[0] - a[0]) * k / 20, a[1] + (b[1] - a[1]) * k / 20, 0, .15), null, `round from ${a} to ${b}`); }
  for (const [x, z] of S.ROUND) assert.ok(R.open(x, 1.7, z)); assert.equal(R.step(R.POND.x + 3, R.POND.z, 0), null, 'nobody walks on the pond'); assert.equal(R.step(R.X0, 0, 0), null); assert.ok(!R.open(0, 40, 0)); pass(`plan: ${seen.size} squares walked, all places reached`);
}
{ // room: budget and finite numbers
  const T = [false, true].map(low => { let it = R.model({ low }), r; do r = it.next(); while (!r.done); const m = r.value; for (const a of [m.S.pos, m.S.col, m.uv, m.G, m.Gc].filter(Boolean)) { assert.ok(a.length); for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail('not finite'); } return m.S.triangles + m.G.length / 9; });
  assert.ok(T[0] < 56000 && T[1] < 42000, `${T}`); pass(`room: ${T[0]} triangles, ${T[1]} on small devices`);
}
{ // words: every Korean line has English once merged
  const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url))), src = readFileSync(new URL('../public/sights/insecthouse.js', import.meta.url), 'utf8'), ko = [...src.matchAll(/say\('([^']*[가-힣][^']*)'/g)].map(m => m[1]), left = ko.filter(k => !en[k]); console.log(left.length ? `[NOTE] ${left.length} lines still wait for public/i18n/en.json` : `[PASS] ${ko.length} spoken lines in English`);
}
