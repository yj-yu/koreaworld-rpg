// River, stream, park and hill details (public/nature): every module gives the same sites for the same place, builds them without an error
// on plain ground, stays inside its triangle allowance and faces its triangles outwards. Run: node tests/nature-details.mjs [module]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as NS from '../src/three-ns.js';
import { sculpt, naturePool, CAP } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

// a crossing is one unbroken way: a floor at every 10 cm from bank to bank, above the water, in steps a person can take, and nothing beside it
function crossing(s, ways) {
  assert.equal(ways.length, 1, s.k); const reg = createSolids(), [x, z, y, yaw, P, hw, rail] = ways[0], fx = Math.cos(yaw), fz = -Math.sin(yaw), top = (t, v = 0) => reg.top(x + fx * t - fz * v, z + fz * t + fx * v, 1e9);
  for (const { t, parts } of strip(P, hw, rail)) reg.move(reg.add(parts), x + fx * t, y, z + fz * t, fx, fz);
  let last = null; for (let t = 0; t <= s.L; t += .1) { const h = top(t), w = s.w[Math.round(t) + 8]; assert.ok(Number.isFinite(h), `${s.k}: hole at ${t}`); if (w != null) assert.ok(h > y + w / 100 + .1, `${s.k}: under water at ${t}`); if (last != null) assert.ok(Math.abs(h - last) < .3, `${s.k}: step at ${t}`); last = h; assert.equal(top(t, hw + .3), -Infinity); }
}

const only = process.argv[2], dir = new URL('../public/nature/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url)));
const { origin: O } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
// closed solids: signed volume > 0 when every face looks outwards
{
  const vol = s => { const { p } = s.done(); let v = 0; for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) + p[i + 1] * (p[i + 5] * p[i + 6] - p[i + 3] * p[i + 8]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]); return v / 6; };
  const c = [.5, .5, .5], near = (a, b, t, m) => assert.ok(Math.abs(a - b) < t, `${m}: ${a} against ${b}`);
  near(vol(sculpt().at(3, 0, 2, .7).box(0, 0, 0, 1, 2, 3, c, { bottom: true, yaw: .4 })), 6, .01, 'box');
  near(vol(sculpt().bar([0, 0, 0], [0, 2, 0], 1, 1, 24, c, 2)), 2 * Math.PI, .1, 'upright bar'); near(vol(sculpt().bar([0, 0, 0], [2, 0, 1], .5, .5, 24, c, 2)), Math.PI * .25 * Math.hypot(2, 1), .05, 'lying bar');
  near(vol(sculpt().rock(0, 0, 0, 1, 1, 1, c, { rough: 0, sunk: 0, sides: 20, rows: 12 })), 4.19, .2, 'rock');
  for (const L of [[[0, 0], [2, 0], [2, 3], [0, 3]], [[0, 3], [2, 3], [2, 0], [0, 0]]]) assert.ok(vol(sculpt().at(0, -1, 0).slab(L, 0, 1, c)) !== 0);
}
{
  const scene = new THREE.Scene(), pool = naturePool(NS, scene), g = sculpt().box(0, 0, 0, 1, 1, 1, [1, 0, 0]).done();
  assert.equal(pool.show([{ id: 'a', g }, { id: 'b', g }]), g.n * 2); assert.equal(scene.children.length, 1); assert.ok(pool.show([]) === 0 && !pool.mesh.visible); assert.ok(g.n * 2 < CAP);
}
{ // the silvergrass of Haneul Park: its size, and the straw stands all winter, is cut in spring and flowers in autumn
  const { cells, silverSeason } = await import('../public/nature/silver-field.js'), n = cells(J('nature/silver-field.json')).length * 4, S = silverSeason;
  assert.ok(n > 50000 && n < 110000, `field of ${n} m2`); assert.ok(S(10).h > .8 && S(355).h > .8 && !S(355).green); assert.ok(S(85).h < .2); assert.ok(S(210).green === 1 && !S(210).plume && S(290).plume === 1);
}
if (!only || only === 'han-bridge') { // the footways of the bridges: posts, phones and shelters are solid from the deck up, and a person 0.7 m wide still gets past all of them
  const m = await import('../public/nature/han-bridge.js'), grid = await m.load({ json: async p => J(p) }), all = [...grid.values()].flat(), B = m.bridges(J('han-river.json')), solid = B.map(() => []); let n = 0;
  for (const s of all) {
    if (s.k[0] === 'p' || s.k[0] === 'n') continue; const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid(x, z, r, top) { out.coll.push({ x, z, r, top }); } }; for (const _ of m.build(s, {}, out));
    for (const c of out.coll) { assert.ok(c.low < c.top && Math.abs(c.low + .6 - s.b.y(s.s)) < 3, `${s.k}: height of a solid`); solid[s.b.bi].push(c); n++; }
    if (s.tel) for (const p of s.tel) { const [x, z] = s.b.pt(p, s.e * (s.b.hw - .72)); assert.ok(out.coll.some(c => Math.abs(c.x - x) < c.r && Math.abs(c.z - z) < c.r), `${s.k}: walk through telephone`); }
  }
  const R = .35, hit = (b, L, s, v, e) => { const [x, z] = b.pt(s, e * (b.hw - v)); return L.some(c => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.r), Math.max(0, Math.abs(z - c.z) - c.r)) < R); };
  for (const b of B) if (solid[b.bi].length) for (const e of [1, -1]) {
    const V = []; for (let v = .5 + R; v <= b.hw - b.road + .001; v += .05) V.push(v); let open = V.map(() => true), L = [], at = -1e9;
    for (let s = b.sA + 2; s < b.sB - 2; s += .1) {
      if (s > at + 10) { at = s; const [x, z] = b.pt(s, e * b.hw); L = solid[b.bi].filter(c => Math.hypot(c.x - x, c.z - z) < 20); }
      const free = V.map(v => !hit(b, L, s, v, e)), next = free.map((f, i) => f && (open[i] || open[i - 1] || open[i + 1])); for (let i = 1; i < V.length; i++) next[i] ||= free[i] && next[i - 1]; for (let i = V.length - 2; i >= 0; i--) next[i] ||= free[i] && next[i + 1]; assert.ok(next.some(Boolean), `bridge ${b.bi} side ${e}: footway closed at ${s.toFixed(1)}`); open = next; }
  }
  assert.ok(n > 600, `${n} solids`); console.log(`[PASS] han-bridge.js: ${n} solids, every footway stays open`);
}
if (!only || only.startsWith('stream-')) { // the posts, machines and pergolas beside the streams and the rock of the waterfall leave the paths of the map open to a person 0.7 m wide
  const { decodeChunk } = await import('../src/chunk-format.js'), { gunzipSync } = await import('node:zlib'), chunk = new Map(), dirC = new URL('../public/chunks/', import.meta.url);
  const ways = (x, z) => { const L = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const k = `${Math.floor(x / 500) + a}_${Math.floor(z / 500) + b}`; if (!chunk.has(k)) { const f = new URL(`c_${k}.bin`, dirC); let B = fs.existsSync(f) && fs.readFileSync(f); if (B && B[0] === 31 && B[1] === 139) B = gunzipSync(B); chunk.set(k, B ? decodeChunk(B.buffer.slice(B.byteOffset, B.byteOffset + B.length)).roads : []); } L.push(...chunk.get(k)); } return L; };
  const env = { H: () => 28, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, json: async p => J(p) }, bad = []; let n = 0;
  for (const f of ['stream-banks', 'stream-stones']) { const m = await import(`../public/nature/${f}.js`), d = await m.load(env), all = d instanceof Map ? [...d.values()].flat() : d;
    for (const s of all) { if (f === 'stream-banks' ? s.t !== 'k' && s.t !== 'x' : s.k !== 'falls') continue; const near = ways(s.x, s.z), G = { far: sculpt(), near: sculpt(), text() {}, path() {}, solid(x, z, r) { n++; let gap = 99;
      for (const w of near) for (let i = 2; i < w.pts.length; i += 2) { const [a, b, c, e] = [w.pts[i - 2], w.pts[i - 1], w.pts[i], w.pts[i + 1]], dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(x - a - dx * t, z - b - dz * t) - r; gap = Math.min(gap, q - Math.max(.35, w.w / 2)); }
      if (gap < 0) (G.bad ||= []).push(gap.toFixed(2)); } }; for (const _ of m.build(s, env, G) || []); if (G.bad) bad.push(`${s.k} ${s.x},${s.z}: ${G.bad}`); } }
  assert.ok(!bad.length, 'stands in a path: ' + bad.join(' | ')); console.log(`[PASS] streams: ${n} solids beside the paths`);
}
// small parks: nothing solid on the way in from the street, on a tree or outside the park; parks differ from each other; open squares stay open
if (!only || only === 'play-parks') {
  const m = await import('../public/nature/play-parks.js'), env = { H: () => 20, free: () => true, road: () => null, winter: true, json: async p => J(p) }, all = [...(await m.load(env)).values()].flat(), kinds = {}, sets = new Set();
  assert.ok(!all.some(s => /광장|테니스장|옥상|탑골/.test(s.nm) && s.rest)); let ways = 0, n = 0;
  const pip = (x, z, P) => { let c = false; for (let i = 0, k = P.length / 2, j = k - 1; i < k; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
  for (const s0 of all.filter((_, i) => i % 9 === 0)) {
    const taken = [], s = { ...s0, taken }, solid = []; for (let x = Math.ceil(s.x0 / 17) * 17; x < s.x1; x += 17) for (let z = Math.ceil(s.z0 / 17) * 17; z < s.z1; z += 17) if (pip(x, z, s.P)) taken.push([x, z, 3]);
    for (const _ of m.build(s, env, { far: sculpt(), near: sculpt(), text() {}, path() {}, solid(...a) { solid.push(a); } }));
    if (!s.kinds) continue; n++; sets.add(s.kinds.join()); for (const k of s.kinds) kinds[k] = (kinds[k] || 0) + 1; if (s.way) ways++;
    for (const [x, z, r] of solid) {
      assert.ok(pip(x, z, s.P), `${s.k}: a solid outside the park`); for (const t of taken) assert.ok(Math.hypot(t[0] - x, t[1] - z) > r + .25, `${s.k}: a solid on a tree`);
      for (const [a, b] of (s.way || []).slice(0, -1)) assert.ok(Math.hypot(a - x, b - z) > r + .4, `${s.k}: a solid of ${r} m on the way in, ${Math.hypot(a - x, b - z).toFixed(2)} m from its middle`);
    }
  }
  assert.ok(ways > n * .6, `${ways} of ${n} parks have a way in`); assert.ok(Object.keys(kinds).length === 9 && sets.size > 40, `kinds ${JSON.stringify(kinds)}, ${sets.size} mixes`); console.log(`[PASS] small parks: ${n} laid out, ${ways} with a way in, ${sets.size} mixes, ${JSON.stringify(kinds)}`);
}
if (!only || only === 'han-park') { // the courts and fields of the river parks: laid on the ground, open somewhere, and no fitting stands on them
  const m = await import('../public/nature/han-park.js'), all = [...(await m.load({ json: async p => J(p) })).values()].flat(), C = all.filter(s => s.kind > 9), G = (x, z) => 12 + .2 * Math.sin(x / 40) + .3 * Math.sin(z / 55), n = {}; let most = 0;
  assert.equal(C.length, 33); for (const s of C) {
    const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid() {} }; for (const _ of m.build(s, { H: G, road: () => null, cover: () => 1 }, out)); n[s.kind] = (n[s.kind] || 0) + 1; most = Math.max(most, out.far.tris + out.near.tris);
    for (const g of [out.far.done(), out.near.done()]) for (let i = 0; i < g.p.length; i += 3) { const y = g.p[i + 1] - G(g.p[i], g.p[i + 2]); assert.ok(y > -.6 && y < 11, `${s.k}: ${y} m from the ground`); }
    const c = Math.cos(s.yaw), q = Math.sin(s.yaw); for (const o of all) if (o.kind < 10) { const u = o.x - s.x, v = o.z - s.z; assert.ok(s.kind === 14 || Math.abs(q * u + c * v) > s.L / 2 || Math.abs(c * u - q * v) > s.W / 2, `${o.k} stands on ${s.k}`); }
  }
  assert.ok(most < 4000, `${most} triangles in a court`); console.log(`[PASS] river park courts: ${JSON.stringify(n)}, at most ${most} triangles`);
}
const H = (x, z) => 20 + x * .03 + Math.sin(z / 30);
{ // a deck walk is one floor from end to end: over the ground everywhere, never a step a person cannot take, level across
  const m = await import('../public/nature/hill-walks.js'), G = (x, z) => 60 + x * .12 + 3 * Math.sin(z / 9) + 2 * Math.sin(x / 7), env = { H: G, cover: () => 1, json: async p => J(p) }, D = await m.load(env), reg = createSolids();
  for (const way of new Set(D.demo.filter(s => s.t === 'e').map(s => s.w))) {
    const runs = D.demo.filter(s => s.w === way && s.t === 'e'), P = way.pts; assert.ok(runs.length > 1);
    for (const s of runs) for (const _ of m.build(s, env, { far: sculpt(), near: sculpt(), text() {}, solid() {}, path(x, z, y, yaw, L, hw, rail) { const fx = Math.cos(yaw), fz = -Math.sin(yaw); for (const { t, parts } of strip(L, hw, 0)) reg.move(reg.add(parts), x + fx * t, y, z + fz * t, fx, fz); } }));
    let last = null; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += .2) { const x = a[0] + (b[0] - a[0]) * d / l, z = a[1] + (b[1] - a[1]) * d / l, h = reg.top(x, z, 1e9); assert.ok(h > G(x, z) - .03, `deck: ${h - G(x, z)} over the ground at ${d} of ${i}`); if (last !== null) assert.ok(Math.abs(h - last) < .32, `deck: step of ${h - last}`); last = h; } }
  }
}
{ // the houses the tiles hold in place of open pavilions are left out, the slots of all other buildings stay
  const { clearPavilions } = await import('../public/structs/pavilion-lots.js'), sq = (x, z) => ({ h: 9.5, pts: [x - 2, z - 2, x + 2, z - 2, x + 2, z + 2, x - 2, z + 2] }), B = [sq(-2700, -876), sq(-2785, -876), sq(-2770, -876)], veto = []; clearPavilions(B, veto);
  assert.deepEqual(veto, [1]); assert.equal(B.length, 3); assert.equal(B[1].pts.length, 2); assert.equal(B[0].pts.length, 8);
}
globalThis.location ??= { search: '' };
for (const f of fs.readdirSync(dir).filter(f => !/^(kit|index|silver-field|bird-motion)\.js$/.test(f) && (!only || f === only + '.js'))) {
  const m = await import(new URL(f, dir)), env = { THREE: NS, H, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, low: false, xz: (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], json: async p => J(p) };
  assert.equal(m.id + '.js', f); assert.ok(m.R > 0 && m.R <= 900, f + ' R');
  const data = await m.load?.(env), seen = new Map();
  for (let x = -14000; x <= 14000; x += 700) for (let z = -15500; z <= 15500; z += 700) for (const s of m.sites(data, x, z, 500, env)) { const o = seen.get(s.k); if (o) assert.ok(o.x === s.x && o.z === s.z, `${f} ${s.k} moved`); seen.set(s.k, s); }
  let max = 0, n = 0, step = Math.max(1, Math.floor(seen.size / 150));
  for (const s of [...seen.values()].filter((_, i) => i % step === 0)) {
    const out = { far: sculpt(), near: sculpt(), text(t, ...a) { assert.ok(typeof t === 'string' && a.slice(0, 7).every(Number.isFinite)); }, solid(...a) { assert.ok(a.every(Number.isFinite)); }, path(...a) { ways.push(a); } }, ways = [];
    for (const _ of m.build(s, env, out) || []);
    const t = out.far.tris + out.near.tris, a = out.far.done(), b = out.near.done(); for (const g of [a, b]) assert.ok(g.p.every(Number.isFinite), `${f} ${s.k}: not a number`);
    max = Math.max(max, t); n++; if (m.id === 'stream-stones' && s.kind < 2) crossing(s, ways);
  }
  assert.ok(max <= 6000, `${f}: ${max} triangles in one site`);
  console.log(`[PASS] ${f}: ${seen.size} sites, ${n} built, at most ${max} triangles`);
}
