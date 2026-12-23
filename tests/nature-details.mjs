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
  assert.ok(n > 60000 && n < 110000, `field of ${n} m2`); assert.ok(S(10).h > .8 && S(355).h > .8 && !S(355).green); assert.ok(S(85).h < .2); assert.ok(S(210).green === 1 && !S(210).plume && S(290).plume === 1);
}
const H = (x, z) => 20 + x * .03 + Math.sin(z / 30);
globalThis.location ??= { search: '' };
for (const f of fs.readdirSync(dir).filter(f => !/^(kit|index|silver-field)\.js$/.test(f) && (!only || f === only + '.js'))) {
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
