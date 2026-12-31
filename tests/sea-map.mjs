// The map of the open sea for the ground shader (public/nature/sea.js), on the real land cover files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { M, N, openness, readLand, seaMap, seaTone, shoreline } from '../public/nature/sea.js';

const run = it => { let s; do s = it.next(); while (!s.done); return s.value; };
// Inland maps need no picture. The caller may also supply a view that the map must not detach.
{
  const U8 = Uint8Array, inland = () => -1;
  let bytes = 0;
  try {
    globalThis.Uint8Array = class extends U8 { constructor(...args) { super(...args); bytes += this.byteLength; } };
    assert.equal(run(seaMap(0, 0, inland, inland)), null);
  } finally { globalThis.Uint8Array = U8; }
  assert.ok(bytes < N * N * 4, 'no near picture for a map without sea');
  const n = N * (N + M) * 4, owner = new U8(n + 2).fill(23), image = owner.subarray(1, n + 1);
  const shore = (x, z) => z > 0 ? 1 : -1;
  const first = seaMap(0, 0, inland, shore, image), second = seaMap(0, 0, inland, () => 1);
  for (let i = 0; i < 28; i++) { first.next(); second.next(); }
  const open = run(second), bank = run(first);
  assert.equal(bank.data, image);
  assert.equal(owner[0], 23); assert.equal(owner[n + 1], 23);
  assert.equal(bank.data[3], 0); assert.equal(open.data[3], 255);
  assert.equal(bank.data[((N - 1) * N + 1) * 4 + 3], 255);
}
// A straight shore through x = 3.5: distances are exact and water is positive.
{ const n = 8, wet = new Float32Array(64).map((_, q) => q % 8 > 3 ? 1 : 0), { dist } = run(shoreline(wet, n)); for (let q = 0; q < 64; q++) assert.ok(Math.abs(dist[q] - (q % 8 - 3.5)) < 1e-6, 'distance to a straight shore'); }
// Open to one half of the horizon is a beach, a closed basin 400 m wide is a harbour.
assert.ok(openness(0, 0, (x, z) => z > 0, () => 50) > .95);
assert.equal(openness(0, 0, (x, z) => Math.hypot(x, z) < 400, () => 50), 0);

const files = new Map(), land = (x, z) => {
  const gx = Math.floor(x / 16e3), gz = Math.floor(z / 16e3), k = gx + '_' + gz, f = new URL(`../public/korea/lc_${k}.bin`, import.meta.url);
  if (!files.has(k)) files.set(k, fs.existsSync(f) ? readLand(new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))), gx, gz) : null);
  const t = files.get(k); return t ? t[Math.floor((z - gz * 16e3) / 40) * 400 + Math.floor((x - gx * 16e3) / 40)] : 1;
};
const at = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
// The 2 km overview used to leave a dark, rectangular corner inside
// Busan North Port. Walk its two edges every 10 m, including the first
// sample on the far side. These are all water on the underlying 40 m map.
function share(r, x, z, far = false) {
  const [x0, z0, scale] = far ? r.wide : r.box;
  const i = Math.round((x - x0) * scale), j = Math.round((z - z0) * scale);
  assert.ok(i >= 0 && j >= 0 && i < (far ? M : N) && j < (far ? M : N));
  return r.data[((j + (far ? N : 0)) * N + i) * 4 + 3];
}
{
  const original = zlib.inflateRawSync(fs.readFileSync('public/korea/lc_11_17.bin'));
  const terrain = readLand(original), surface = readLand(original, 11, 17);
  const quay = 19 * 400 + 169; // 182780,272780
  assert.equal(terrain[quay], 0, 'the ground bitmap cannot lower the quay');
  assert.equal(surface[quay], 1);
  assert.equal(readLand(original)[quay], 0, 'reading a bay does not mutate terrain');
  const marked = Uint8Array.from(original.subarray(0, 160008));
  marked[8 + quay] = 255;
  assert.equal(readLand(marked, 11, 17)[quay], 0, 'missing data is not an inlet');
  for (let i = 0; i < terrain.length; i++) if (surface[i] !== terrain[i]) {
    assert.equal(original[i + 8], 13);
    assert.equal(surface[i], 1);
  }
  const r = run(seaMap(182830, 272600, (x, z) => Math.abs(x - 182780) < 80 && Math.abs(z - 272780) < 80 ? 0 : -1, land));
  assert.equal(share(r, 182780, 272780), 0, 'streamed dry land takes precedence over the basin');
  function port(x, z) {
    assert.equal(land(x, z), 1, 'missing inlet at ' + [x, z]);
    assert.equal(share(r, x, z), 255, 'near sea at ' + [x, z]);
    assert.equal(share(r, x, z, true), 255, 'distant sea at ' + [x, z]);
  }
  for (let d = -20; d <= 20; d += 10) {
    for (let x = 182400; x < 183000; x += 10) port(x, 273000 + d);
    for (let z = 272320; z < 273000; z += 10) port(183000 + d, z);
  }
  // Two actual ferry placements, plus the other cut-off basins to the north.
  for (const [x, z] of [[182883, 271794], [182787, 271895], [182980, 271340], [184060, 270980], [183140, 270980]]) port(x, z);
}
// The same overview cut bisects a cove in Goseong. The reach of the
// Nakdong, on the other hand, must remain a river. A shorter view should
// not move the boundary. Verify both resolutions used by the shader.
assert.equal(land(121020, 294340), 1, 'Goseong inlet');
{
  const r = run(seaMap(174300, 271000, () => -1, land));
  const x = 174300, z = 271000;
  assert.equal(land(x, z - 20), 0);
  assert.equal(land(x, z + 20), 1);
  let prev = 0;
  for (let d = -120; d <= 400; d += 10) {
    const next = share(r, x, z + d);
    if (d < 0) assert.equal(next, 0, 'no saltwater upstream');
    assert.ok(next >= prev && next - prev <= 11, 'a seam at ' + d);
    prev = next;
  }
  assert.equal(prev, 255);
  assert.equal(share(r, x, z - 128, true), 0);
  assert.equal(share(r, x, z + 512, true), 255);
  const center = share(r, x, z + 128, true);
  assert.ok(center > 0 && center < 255);
}
// A narrow dry levee separates a reservoir and the sea. The west and
// east margins of a texture must not become neighbors across the row.
{
  const r = run(seaMap(0, 0, () => -1, x => x < -20 ? 0 : x > 20 ? 1 : -1));
  for (const x of [-2560, -100, -30]) assert.equal(share(r, x, 0), 0);
  for (const x of [30, 100, 2550]) assert.equal(share(r, x, 0), 255);
}
// The terrain may show a channel where the coarse survey has dry
// samples. Fill only 150 m from the last adjacent-sea sample. The right
// edge of the picture must not connect back to the left edge.
{
  const channel = x => x <= 0 ? 1 : -1;
  const r = run(seaMap(0, 0, () => 3, channel));
  assert.equal(share(r, -210, 0), 255);
  for (let x = -210; x <= 200; x += 10) assert.ok(Math.abs(share(r, x, 0) - share(r, x + 10, 0)) <= 11);
  assert.ok(share(r, 200, 0) > 0);
  assert.equal(share(r, 210, 0), 0);
  assert.equal(share(r, 2550, 0), 0);
}
// Mean surge of the water within 60 m of the shore and 800 m of the place, and the share of its water that is sea.
function coast(lat, lon, quay) {
  const [x, z] = at(lat, lon), r = run(seaMap(x, z, quay ? (a, b) => land(a, b) >= 0 ? 3 : 0 : () => -1, land));
  if (!r) return null;
  let n = 0, surge = 0, wet = 0, sea = 0;
  for (let j = 176; j < 336; j++) for (let i = 176; i < 336; i++) { const o = (j * N + i) * 4, d = r.data[o] / 2 - 24; if (d <= 5) continue; wet++; sea += r.data[o + 3] / 255; if (d < 60) { n++; surge += r.data[o + 1] / 255; } }
  return { surge: surge / n, sea: sea / wet };
}
const haeundae = coast(35.158, 129.16), jagalchi = coast(35.0962, 129.03, true), nakdong = coast(35.25, 128.99);
assert.ok(haeundae.surge > .55 && haeundae.sea > .95, `Haeundae has surf (${haeundae.surge.toFixed(2)})`);
assert.ok(jagalchi.surge < .08, `the harbour at Jagalchi is calm (${jagalchi.surge.toFixed(2)})`);
assert.ok(!nakdong || nakdong.sea < .01, 'the Nakdong river is no sea');
// In Seoul the Han stays a river, also where the wide map reaches the sea.
for (const p of [[37.533, 126.925], [37.518, 127.0]]) { const c = coast(...p); assert.ok(!c || c.sea < .01, 'the Han is no sea'); }
// One clump of trees on a long sand beach must not draw a dark wedge of deep water out to sea: 200 m off, the bed is that of sand.
const clump = run(seaMap(0, 0, (x, z) => z > 0 ? 3 : Math.abs(x) < 70 ? 5 : 9, (x, z) => z > 0 ? 1 : -1)), off = i => clump.data[((256 + 20) * N + i) * 4 + 2] / 255;
for (let i = 200; i < 312; i++) assert.ok(off(i) > .7 && Math.abs(off(i) - off(i + 1)) < .04, `the bed changes gently along the coast (${off(i).toFixed(2)})`);
// Turquoise shallows need a slow fade of green, the West Sea is brown green and clouds within a metre or two.
const jeju = seaTone(33.39, 126.24), west = seaTone(37.447, 126.373), east = seaTone(37.8, 128.9);
assert.ok(jeju.fade[1] < east.fade[1] && east.fade[1] < west.fade[1] / 3); assert.ok(west.deep[1] > west.deep[2] && east.deep[2] > east.deep[1] * 1.5);
// Every sea value the ground shader uses is declared before its first use: a lost line here is a black country, and only a GPU would say so.
const ground = [0, 1, 2, 3, 4, 5, 6].map((i) => fs.readFileSync(new URL(`../data/shaders/streamer-shaders/terrain.${i}.glsl`, import.meta.url), 'utf8')).join('');
for (const [name, type] of [['seaS', 'vec4 '], ['seaK', 'float '], ['seaRough', 'float seaK=0.,'], ['seaWet', 'float seaK=0.,seaRough=.2,']]) {
  const first = ground.search(new RegExp(`\\b${name}\\b`)); assert.equal(ground.slice(first - type.length, first), type, `${name} is declared before its first use`);
}
console.log(`[PASS] sea map: Haeundae ${haeundae.surge.toFixed(2)}, Jagalchi ${jagalchi.surge.toFixed(2)}, rivers untouched`);
