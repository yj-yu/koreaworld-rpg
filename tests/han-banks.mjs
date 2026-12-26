// Banks of the Han (scripts/build-han-bank.mjs, public/hanriver/banks.js): the baked line is current and deterministic, the strip and the
// plants stay off roads, paths and buildings, the strip covers the terrain and rises out of the water at 3.55 m, land is on its left.
// Run: node tests/han-banks.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { build, encode, obstacles } from '../scripts/build-han-bank.mjs';
import { decodeBanks, createHanBanks, plantsAt, reedClump, willow, WATER, R } from '../public/hanriver/banks.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { dryHanBank } from '../src/streamer.js';
import { HAN_RIVER_SPINE, shoreReach } from '../src/hanriver.js';

const file = fs.readFileSync(new URL('../public/data/han-bank.bin', import.meta.url)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
assert.ok(encode(build()).equals(file), 'han-bank.bin is stale: node scripts/build-han-bank.mjs');
assert.ok(file.length < 130e3, 'data size ' + file.length);
const runs = decodeBanks(ab(file)), clear = obstacles(runs.map(r => Array.from(r.x, (x, i) => [x, r.z[i]])));

const tiles = new Map(), tile = (x, z) => {
  const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(k)) { const f = new URL(`../public/chunks/height_${k}.bin`, import.meta.url); tiles.set(k, fs.existsSync(f) ? dryHanBank(decodeTerrainTile(ab(fs.readFileSync(f)), 1)) : null); }
  return tiles.get(k);
};
const H = (x, z) => {
  const t = tile(x, z), fx = (x - t.x0) / 10, fz = (z - t.z0) / 10, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, q = j * t.n + i;
  const [a, b, c, d] = [q, q + 1, q + t.n, q + t.n + 1].map(p => t.cover[p] === 3 && t.heights[p] < 5.8 ? Math.min(t.heights[p], 3.2) : t.heights[p]);
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};

let n = 0, up = 0, plants = 0, worst = 9; const kinds = [0, 0, 0];
runs.forEach((r, ri) => { for (let i = 0; i + 1 < r.n; i++) {
  const W = Math.min(r.w[i], r.w[i + 1]); if (!W) continue; kinds[r.kind[i]]++; n++;
  const at = (t, d) => { const m = a => a[i] + (a[i + 1] - a[i]) * t, l = Math.hypot(m(r.nx), m(r.nz)); return [m(r.x) + m(r.nx) / l * d, m(r.z) + m(r.nz) / l * d]; };
  for (const t of [0, .5]) for (let d = -2; d <= W; d += 1) worst = Math.min(worst, clear(...at(t, d)));
  if (tile(...at(0, -8)) && tile(...at(0, 8))) up += H(...at(0, 6)) > H(...at(0, -6));
  if (r.kind[i] === 2) {
    const P = plantsAt(ri, i, W); assert.deepEqual(P, plantsAt(ri, i, W)); plants += P.length;
    for (const [type, d, along] of P) { assert.ok(d <= W && along < 5); if (type) assert.ok(d >= 2, 'willow in the water'); }
  }
} });
assert.ok(worst > .1, 'strip on a road, path or building: clearance ' + worst);
assert.ok(up / n > .97, 'land must be on the left: ' + up / n);
assert.ok(kinds.every(k => k > 300) && plants > 5000, 'kinds ' + kinds + ', plants ' + plants);

// The river mesh runs on under the land (shoreReach). It has to meet the drawn banks without flooding low dry ground behind them.
{
  const O = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, S = HAN_RIVER_SPINE.map(([la, lo, w]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, w]);
  const rows = S.map(([x, z, w], i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    return [0, 1].flatMap(s => [0, 1].map(k => { const d = (w / 2 + k * shoreReach(i, s)) * (s ? 1 : -1); return [x + dz * d, z - dx * d]; })); }); // left edge, left end, right edge, right end
  const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const flood = new Map(); let shore = 0, met = 0;
  for (let i = 1; i < S.length; i++) for (const s of [0, 2]) {
    const q = [rows[i - 1][s], rows[i - 1][s + 1], rows[i][s + 1], rows[i][s]], xs = q.map(a => a[0]), zs = q.map(a => a[1]); let dry = 0;
    for (let x = Math.ceil(Math.min(...xs) / 10) * 10; x <= Math.max(...xs); x += 10) for (let z = Math.ceil(Math.min(...zs) / 10) * 10; z <= Math.max(...zs); z += 10) {
      if (!inside(q, x, z)) continue; const t = tile(x, z); if (!t) continue; const k = Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10); dry += t.cover[k] !== 3 && t.heights[k] < WATER;
    }
    if (dry) flood.set(i - 1 + (s ? 'R' : 'L'), dry);
  }
  const water = [...rows.map(r => r[1]), ...rows.map(r => r[3]).reverse()];
  for (const r of runs) for (let i = 0; i < r.n; i++) if (r.w[i]) { shore++; met += inside(water, r.x[i], r.z[i]); }
  console.log('river mesh meets', (met / shore * 100).toFixed(1) + '% of the drawn bank, low dry cells', JSON.stringify([...flood]));
  // Bays that the elevation model used to fill (level-han-water.mjs) lie past the reach at Banpo and Hanam, the terrain draws the water there.
  assert.ok(met / shore > .88, 'the river mesh ends short of the banks: ' + met / shore);
  for (const [k, v] of flood) assert.ok(v < 60, `low dry ground flooded at stretch ${k}: ${v} cells, lower shoreReach there`);
}

// Run the module itself on the decoded terrain at Yeouido (steps), Ichon (natural) and Seobinggo (blocks).
globalThis.fetch = async () => new Response(file);
const cost = [];
for (const [lat, lon] of [[37.5286, 126.9342], [37.518, 126.967], [37.5189, 126.9947]]) {
  const x = (lon - 126.978) * 88237.38, z = (37.5665 - lat) * 110950, scene = new THREE.Scene();
  const make = async () => {
    globalThis.__game = { heightAt: H, camera: { position: new THREE.Vector3(x, 8, z) }, streamer: { hasTerrainAt: (a, b) => !!tile(a, b) } };
    const m = createHanBanks({ THREE, scene, assetUrl: u => u }); await new Promise(s => setTimeout(s, 20));
    for (let i = 0; i < 4000 && !m.stats.builds; i++) m.update(.016, { x, y: 0, z }); assert.equal(m.stats.builds, 1); return m;
  };
  const m = await make(), p = m.strip.geometry.attributes.position, nor = m.strip.geometry.attributes.normal, bank = m.strip.geometry.attributes.bank, idx = m.strip.geometry.index;
  let wet = 0, buried = 0, top = 0, flat = 0;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); assert.ok(Number.isFinite(y) && y > 1 && y < 25, 'height ' + y); assert.ok(Math.hypot(p.getX(i) - x, p.getZ(i) - z) < R + 20);
    wet += y < WATER; if (nor.getY(i) > .5) { flat++; const g = H(p.getX(i), p.getZ(i)); if (g > WATER + .03 && y < g - .02) buried++; } // ground below the water may cover the foot top = Math.max(top, y);
  }
  assert.ok(wet > p.count * .1 && wet < p.count * .56, 'foot below the water line ' + wet / p.count); assert.ok(buried < flat * .01, 'strip under the terrain ' + buried + ' of ' + flat);
  const A = new THREE.Vector3(), B = A.clone(), C = A.clone(); let down = 0;
  for (let i = 0; i < idx.count; i += 3) { [A, B, C].forEach((v, k) => v.fromBufferAttribute(p, idx.getX(i + k))); if (bank.getY(idx.getX(i)) < 1 && B.sub(A).cross(C.sub(A)).y < -.02) down++; }
  assert.ok(down < idx.count / 3 * .01, 'triangles facing down ' + down);
  const again = await make(); assert.deepEqual(again.strip.geometry.attributes.position.array, p.array, 'deterministic');
  const drawn = scene.children.filter(o => o.visible), s = m.stats; assert.ok(drawn.length / 2 <= 3, 'draw calls ' + drawn.length / 2);
  const tris = s.triangles + s.reeds * reedClump().idx.length / 3 + s.willows * willow().idx.length / 3; cost.push(`${drawn.length / 2} calls, ${Math.round(tris / 1000)}k triangles (${s.reeds} reeds, ${s.willows} willows)`);
  assert.ok(tris < 6e5, 'triangles ' + tris); m.dispose(); again.dispose(); assert.equal(scene.children.length, 0, 'disposed');
}
console.log(`PASS han-banks: ${n} stations, clearance ${worst.toFixed(2)} m, land side ${(up / n * 100).toFixed(1)}%, ${plants} plants;`, cost.join('; '));
