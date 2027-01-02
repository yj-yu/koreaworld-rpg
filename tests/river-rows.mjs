// What stands beside the cycle paths of the Hangang parks (rose walk of Gwangnaru, blocks of Ichon, poplars) follows the paths of the map, stays off
// them and is light enough; the colours of the paths themselves (public/structs/river-path-colours.js) keep every metre of a path.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { sculpt } from '../public/nature/kit.js';
import { rows } from '../public/nature/river-rows.js';
import { rowsBeside } from '../public/lib/park-range.js';
import { cyclePieces, walkPieces } from '../public/structs/river-path-colours.js';
import { hanGround } from '../scripts/lib/han-ground.mjs';

const root = new URL('../', import.meta.url), J = p => JSON.parse(readFileSync(new URL(p, root))), { hypot, abs, max, min, round } = Math;
execFileSync('node', ['scripts/nature/river-rows.mjs', '--check'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
const D = J('public/data/nature/river-rows.json'), O = J('public/chunks/manifest.json').origin, H = hanGround('.').ground, ways = [];
const len = P => P.slice(1).reduce((a, p, i) => a + hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
let red = 0, band = 0, grey = 0, walk = 0;
for (const f of readdirSync(new URL('public/chunks', root))) if (/^c_/.test(f)) {
  const b = readFileSync(new URL('public/chunks/' + f, root)); for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads) {
    if (r.c !== 7) continue; const P = []; for (let i = 0; i < r.pts.length; i += 2) P.push([r.pts[i], r.pts[i + 1]]); const l = len(P); ways.push({ P, w: r.w });
    const cycle = r.w > 2.95 && r.w < 3.15, L = cycle ? cyclePieces(P, r.w) : walkPieces(P, r.w); if (!L) continue;
    assert.ok(abs(L.reduce((a, p) => a + len(p), 0) - l) < .05, 'no metre of a path is lost'); L.forEach((p, i) => { if (i) assert.deepEqual([...L[i - 1].at(-1)], [...p[0]], 'the pieces meet'); });
    for (const p of L) if (p.p) { if (!cycle) walk += len(p); else { assert.ok(p.p[1] > .25 && p.p[1] < .4); p.p[0][0] > .5 ? red += len(p) : p.p[0][2] > p.p[0][0] ? band += len(p) : grey += len(p); } }
  }
}
assert.ok(red > 1700 && red < 2600 && band > 350 && band < 550 && walk > 3500 && walk < 6000 && grey > 250e3, `red ${round(red)}, bands ${round(band)}, paved walks ${round(walk)} m`);
{ const P = [[0, 0], [10, 0]]; assert.equal(walkPieces(P, 2.6), null); assert.equal(cyclePieces(P, 2.1)[0].p[1], .42, 'a one-way path keeps its mark'); }

const out = () => { const o = { far: sculpt(), near: sculpt(), coll: [], crowns: [], words: 0, crown(...a) { o.crowns.push(a); }, text() { o.words++; }, solid(x, z, r, top) { o.coll.push([x, z, r, top]); } }; return o; };
const away = (x, z) => { let d = 1e9; for (const { P, w } of near) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, t = max(0, min(l, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); d = min(d, hypot(x - a[0] - dx / l * t, z - a[1] - dz / l * t) - w / 2); } return d; };
let near = [];
for (const [group, { at, R: reach }] of Object.entries(D).filter(([, v]) => v.runs)) {
  const [range, load, [lat, lon]] = rowsBeside['rows-' + group], m = await load(), x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
  assert.ok(hypot(x - at[0], z - at[1]) < 10 && range >= reach + m.R + 40, `${group} is entered before its first site is in reach`);
  near = ways.filter(w => w.w > 2.95 && w.P.some(p => hypot(p[0] - at[0], p[1] - at[1]) < reach + 200));
  const S = await m.load({ json: async p => J('public/data/' + p) }); assert.ok(S.length); assert.equal(new Set(S.map(s => s.k)).size, S.length, 'site names differ');
  for (const month of [1, 6, 11]) {
    const T = S.map(s => { const o = out(); for (const _ of m.build(s, { H, month }, o)); return { s, o, far: o.far.tris, near: o.near.tris }; });
    for (const { s, o } of T) {
      for (const g of [o.far.done(), o.near.done()]) for (let i = 0; i < g.p.length; i += 3) { const y = g.p[i + 1] - H(g.p[i], g.p[i + 2]); assert.ok(y > -1.1 && y < 3.2, `${s.k}: ${y.toFixed(2)} m from the ground`); }
      for (const [a, b, r] of o.coll) assert.ok(away(a, b) > 0, `${s.k} stands ${away(a, b).toFixed(2)} m from a cycle path`);
      for (const [, , y, , h, w] of o.crowns) assert.ok(h > 14 && h < 28 && w < .35 && y > 1);
    }
    // the most that is drawn at once, walking along
    let most = 0; for (const a of S) { let n = 0; for (const t of T) { const d = hypot(t.s.x - a.x, t.s.z - a.z) - t.s.r; if (d < m.R) n += t.far; if (d < m.FINE) n += t.near; } most = max(most, n); }
    assert.ok(most < 7000, `${group}: ${most} triangles in month ${month}`); console.log(group, 'month', month, S.length, 'sites,', most, 'triangles at most,', T.reduce((n, t) => n + t.o.coll.length, 0), 'solids');
  }
}
console.log(`PASS river-rows: ${round(red)} m red, ${round(band)} m with bands, ${round(walk)} m of paved walk`);
