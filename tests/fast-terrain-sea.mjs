// Fast regional terrain tiles (src/korea-stream.js buildTerrain fast = true: used while moving faster than 28 m/s, so right after a teleport,
// until the full tile replaces them) agree with the full tiles on the sea and the shore heights, offline (no map tiles).
// gpu-a shots-1214-p: Sokcho 38.2010,128.5930 a grey slab over teal water (the fast tile drew the Cheongcho channel as paved land 1.7 m up),
// Gwangalli 35.15252,129.11850 facing 180 a one-off flat slab over the lower half (the fast tile drew the sea as land 28.9 m up).
// Run: node tests/fast-terrain-sea.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const W = fileURLToPath(new URL('..', import.meta.url));
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const { decodeTerrainTile } = await import('../src/chunk-decode.js');
const manifest = JSON.parse(fs.readFileSync(path.join(W, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const f0 = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(W, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const T = new Map();
const tile = async (tx, tz, fast) => { const k = `${tx},${tz},${fast}`; if (!T.has(k)) T.set(k, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, fast), 1)); return T.get(k); };
const at = async (x, z, fast) => { const t = await tile(Math.floor(x / 1000), Math.floor(z / 1000), fast), q = Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell); return [t.cover[q], +t.heights[q].toFixed(1)]; };

// Regional ground queries and meshes use the same grid on arrival and upgrade.
{
  const { buildTerrainTileMesh, decodeSurfaceTile } = await import('../src/streamer.js');
  const [x, z] = toXZ(38.2010, 128.5930);
  let last;
  for (const fast of [true, false]) {
    const buf = await kr.buildTerrain(Math.floor(x / 1000), Math.floor(z / 1000), undefined, fast);
    const tile = decodeSurfaceTile(buf), before = structuredClone(tile);
    const mesh = await buildTerrainTileMesh(buf, true);
    const heights = tile.heights;
    let reads = 0;
    Object.defineProperty(tile, 'heights', { get() { reads++; return heights; } });
    assert.deepEqual(await buildTerrainTileMesh(buf, true, false, null, tile), mesh);
    assert.ok(reads, 'reused a matching regional surface');
    assert.deepEqual(tile, before);
    if (last) {
      assert.deepEqual(await buildTerrainTileMesh(buf, true, false, null, last), mesh);
    }
    last = tile;
  }
}

// 1. The two shots: the camera cell and the view line match between fast and full
{
  const [x, z] = toXZ(38.2010, 128.5930);
  assert.deepEqual(await at(x, z, true), [3, 0], 'Sokcho channel is sea on the fast tile');
  assert.deepEqual(await at(x, z, false), [3, 0], 'and on the full tile');
  // The Incheon lock cuts the inner basin off from the open sea in
  // WorldCover. Sample inside the basin, away from the reclaimed quays.
  for (const fast of [true, false])
    assert.deepEqual(await at(...toXZ(37.46501, 126.61058), fast), [3, 0], 'Incheon inner harbour');
  const [gx, gz] = toXZ(35.15252, 129.11850), F = [], U = [];
  for (let d = 0; d <= 300; d += 30) { F.push(await at(gx, gz + d, true)); U.push(await at(gx, gz + d, false)); }
  assert.deepEqual(F, U, 'Gwangalli facing south: the fast tile shows the same beach and sea as the full tile');
  assert.ok(F.slice(1).every(([c, h]) => c === 3 && h === 0), JSON.stringify(F));
}
// 2. Eight coastal tiles: water cover and land heights of the fast tile follow the full tile
const SP = [['Sokcho', 38.2010, 128.5930, 5], ['Gwangalli', 35.15252, 129.11850, 1], ['Jagalchi', 35.0966, 129.0306, 8], ['Pohang', 36.05698, 129.37869, 1],
  ['Yeosu', 34.7432, 127.7600, 3], ['Gangneung', 37.7955, 128.9180, 1], ['Incheon', 37.4738, 126.6216, 2], ['Mokpo', 34.7880, 126.3840, 1]];
const rows = [];
for (const [id, la, lo, maxDis] of SP) {
  const [x, z] = toXZ(la, lo), tx = Math.floor(x / 1000), tz = Math.floor(z / 1000);
  assert.ok(kr.inKoreaTile(tx, tz) && kr.hasLandChunk(tx * 2, tz * 2), id);
  const F = await tile(tx, tz, true), U = await tile(tx, tz, false), n = F.n;
  let dis = 0, N = 0, dh = 0, nl = 0, fw = 0;
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const q = j * n + i, a = F.cover[q] === 3, b = U.cover[q] === 3; N++; if (a !== b) dis++; if (a) fw++;
    if (!a && !b) { dh += Math.abs(F.heights[q] - U.heights[q]); nl++; }
  }
  const pd = 100 * dis / N, mdh = dh / Math.max(1, nl);
  rows.push(`${id} ${pd.toFixed(1)}% ${mdh.toFixed(2)} m`);
  assert.ok(fw > 0, `${id}: the fast tile has sea`);
  assert.ok(pd <= maxDis, `${id}: fast and full water differ on ${pd.toFixed(1)}% of cells (max ${maxDis}%)`);
  assert.ok(mdh < 1, `${id}: fast land is ${mdh.toFixed(2)} m off the full land on average`);
}
// 3. The gate: the sea fallback and its no-DEM shore easing run for fast tiles with land, not for open sea tiles
const src = fs.readFileSync(path.join(W, 'public/app-ext/korea-stream.js'), 'utf8');
assert.ok(src.includes('const seaFb = land || fast && hasLandChunk(tx * 2, tz * 2);'));
assert.ok(src.includes('if (!mvts.length && seaFb && (h < 4 ||') && src.includes('if (anyNoDem && !mvts.length && seaFb) {'));
assert.ok(!/[\u00b7\u2013\u2014]/.test(fs.readFileSync(new URL(import.meta.url), 'utf8')));
globalThis.fetch = f0;
console.log(`[PASS] fast terrain sea: fast regional tiles draw the same sea and shore as full tiles (Sokcho channel sea at 0, Gwangalli facing south beach then sea; water cover and land height per tile: ${rows.join(', ')})`);
