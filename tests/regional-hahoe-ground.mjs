// Hahoe folk village ground, lanes and roofs (gpu-a shots-1215-c 1.3, Andong Hahoe hh0 to hh4 near 36.5390,128.5180):
//  1. folkLanes (src/korea-stream.js): minor and service roads (4, 5) 60 % inside the folk-village exclusions become pedestrian ways (6):
//     no asphalt carriageway with curbs and tactile-paved sidewalks, no car spawns; hanok-lanes still lays its earth slab (grades 4 to 6)
//  2. folkYards: bare cells (12) inside the folk exclusions become packed earth (4); the terrain shader drew 12 mostly as urban paving
//  3. real regional chunks: every road within 60 m of hh0 to hh4 is a pedestrian way; Jeonju hanok village and Andong downtown keep theirs
//  4. folk houses (scripts/blender/gen_palaces.py minga, thatch_roof): ridged thatch (ridge half-length >= 0.42 A, near-straight slopes),
//     thin wall strips of split outlines not built, steps only on the main block and a stair from the ground to the floor; GLB ridge cords
// Run: node tests/regional-hahoe-ground.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE, COVER_COL } from '../src/chunk-format.js';
import { createKoreaStreamer, folkLanes, folkYards, FOLK_GROUND } from '../src/korea-stream.js';
import { RFLAG_BRIDGE, decodeChunk } from '../src/chunk-decode.js';
import { readGlb, colorViews } from '../scripts/darken-hanok-ridges.mjs';

const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const manifest = JSON.parse(rd('public/chunks/manifest.json'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

// 1. folkLanes on a square folk polygon (0..100) and a palace exclusion of the same shape
{
  const sq = [0, 0, 100, 0, 100, 100, 0, 100], exs = [{ id: 'palace-kr-hanok-hahoe-9', x: 50, z: 50, r: 80, poly: sq }, { id: 'palace-gyeongbokgung', x: 250, z: 50, r: 80, poly: sq.map((v, i) => (i % 2 ? v : v + 200)) }];
  const seg = (c, x0, x1, flags = 0) => ({ c, w: 5.2, flags, pts: [x0, 50, (x0 + x1) / 2, 50, x1, 50] });
  const R = [seg(4, 10, 90), seg(5, 10, 90), seg(3, 10, 90), seg(4, 10, 90, RFLAG_BRIDGE), seg(4, 40, 160), seg(4, 210, 290), seg(6, 10, 90), seg(4, 30, 130)];
  const orig = R.slice(), keep = R.map(r => ({ ...r }));
  assert.equal(folkLanes(R, exs), 2);
  assert.deepEqual(R.map(r => r.c), [6, 6, 3, 4, 4, 4, 6, 4], 'inside lanes 4, 5 become 6; tertiary, bridge, half outside (50 %), palace kept');
  assert.notEqual(R[0], orig[0], 'changed records are copies (road slots are cached)'); assert.deepEqual(orig[0], keep[0]);
  assert.equal(folkLanes(R.map(r => ({ ...r })), exs.slice(1)), 0, 'no folk polygon, no change'); assert.equal(folkLanes([], null), 0);
  assert.ok(FOLK_GROUND.test('palace-kr-hanok-hahoe-3') && !FOLK_GROUND.test('palace-kr-hanok-jeonju-3'));
}
console.log('[PASS] 1. folkLanes: minor and service lanes inside the folk village become pedestrian ways; others kept');

// 2. folkYards on a 20 x 20 grid (cell 10): 12 inside the folk polygon becomes 4; 12 outside, other covers and palace cells kept
{
  const n = 20, cell = 10, cover = new Uint8Array(n * n).fill(12); for (let q = 0; q < n * n; q += 7) cover[q] = q % 2 ? 2 : 0;
  const exs = [{ id: 'palace-kr-hanok-hahoe-1', x: 50, z: 50, r: 60, poly: [0, 0, 95, 0, 95, 95, 0, 95] }, { id: 'palace-x', x: 150, z: 150, r: 60, poly: [105, 105, 190, 105, 190, 190, 105, 190] }];
  const before = cover.slice(), k = folkYards(n, cell, 0, 0, cover, exs);
  let ch = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, x = i * cell, z = j * cell, inF = x > 0 && x < 95 && z > 0 && z < 95;
    if (inF && before[q] === 12) { assert.equal(cover[q], 4, `${x},${z}`); ch++; } else if (!(x === 0 || z === 0 || x === 95 || z === 95)) assert.equal(cover[q], before[q], `${x},${z} kept`);
  }
  assert.ok(ch > 50 && k >= ch, `${k} ${ch}`);
  // the terrain shader's earth weight (streamer-shaders terrain tFd): cover 4 reads as earth, 12 mostly as urban paving
  const sh = JSON.stringify(JSON.parse(rd('public/data/streamer-shaders.json')).terrain);
  assert.ok(sh.includes('tFd=max(clamp((vColor.r-vColor.b-.12)*7.,0.,1.),tFld)'), 'terrain shader earth weight');
  const tFd = c => Math.min(1, Math.max(0, (c[0] - c[2] - 0.12) * 7));
  // tFld marks farmland alone (tests/farmland-soil.mjs): it starts at green 1.82 times blue, which neither of these two covers reaches
  for (const k of [4, 12]) assert.ok(COVER_COL[k][1] / COVER_COL[k][2] < 1.82, `cover ${k} is not farmland`);
  assert.ok(tFd(COVER_COL[4]) > 0.9 && tFd(COVER_COL[12]) < 0.2, `${tFd(COVER_COL[4])} ${tFd(COVER_COL[12])}`);
  const ks = rd('public/app-ext/korea-stream.js');
  assert.ok(/folkGround\(n, cell, x0, z0, cover, folkEx\(\)\);\n(?:    await brk\(\);\n)?    folkYards\(n, cell, x0, z0, cover, folkEx\(\)\);/.test(ks), 'folkYards right after folkGround');
}
console.log('[PASS] 2. folkYards: bare cells inside the folk village become packed earth (the shader draws 12 as paving, 4 as earth)');

// 3. real chunks (korea tiles, worker near build)
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const SP = [['hh0', 36.5390, 128.5180], ['hh1', 36.5398, 128.5172], ['hh2', 36.5383, 128.5188], ['hh3', 36.5395, 128.5192], ['hh4', 36.5385, 128.5168]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z }; });
const CTRL = [['Jeonju hanok village', 35.8150, 127.1530], ['Andong downtown', 36.5665, 128.7290]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z }; });
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(rd('public/data/korea-atlas.json')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const DS = await import('../src/districts.js');
DS.setSeoulHeroLandmarks(JSON.parse(rd('public/data/world-static.json')).heroLandmarks);
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const s of [...SP, ...CTRL]) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const tx = Math.floor(s.x / CHUNK_SIZE) + dx, tz = Math.floor(s.z / CHUNK_SIZE) + dz, k = `${tx},${tz}`;
    if (!raws.has(k)) { assert.ok(!manifest.chunks[k]); raws.set(k, (await kr.buildChunk(tx, tz)).raw); }
  }
} finally { globalThis.fetch = origFetch; }
// Test the bytes returned to the caller, before worker-side processing can
// mask a missing lane conversion. The regional encoder can also attach
// recovery metadata without changing the roads in the encoded chunk.
const encoded = [];
for (const buf of raws.values()) {
  for (const { c, w, pts } of decodeChunk(buf, true).roads) {
    const pairs = [];
    for (let i = 0; i < pts.length; i += 2) pairs.push([pts[i], pts[i + 1]]);
    encoded.push({ c, w, pts: pairs });
  }
}
checkLanes('encoded', encoded);
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const segs = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [, buf] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built'); segs.push(...(last.roadSegs || [])); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
function checkLanes(stage, segs) {
  const near = (s, r) => segs.filter(g => g.pts.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < r));
  let lanes = 0;
  for (const s of SP) {
    const N = near(s, 60); lanes += N.length;
    assert.ok(N.every(g => g.c >= 6), `${stage} ${s.id}: ${N.map(g => g.c + '/' + g.w.toFixed(1)).join(' ')}`);
  }
  assert.ok(lanes >= 10, `${stage} Hahoe lanes near the shot spots: ${lanes}`);
  const ctrl = CTRL.map(s => near(s, 200).filter(g => g.c === 4 || g.c === 5).length);
  assert.ok(ctrl.every(c => c >= 1) && ctrl.reduce((a, b) => a + b) >= 8, `${stage} control lanes kept: ${ctrl}`);
  console.log(`[PASS] 3. ${stage}: ${lanes} lanes within 60 m of hh0 to hh4 are pedestrian ways; Jeonju hanok and Andong downtown keep ${ctrl.join(' and ')} minor roads`);
}
checkLanes('near worker', segs);

// 4. folk house source and GLBs
const gen = rd('scripts/blender/gen_palaces.py');
const thatch = gen.slice(gen.indexOf('def thatch_roof('), gen.indexOf('def minga('));
assert.ok(thatch.includes('Lr = min(max(0.0, A - B, 0.42 * A), A - 0.6)') && thatch.includes('ye + H * (1 - s ** 1.2)') && /box\(F, -Lr - 0\.12, Lr \+ 0\.12/.test(thatch), 'ridged thatch');
const minga = gen.slice(gen.indexOf('def minga('), gen.indexOf('def xg_of('));
assert.ok(minga.includes("main = max(b['rects'], key=lambda q: q['w'] * q['d']) is r") && minga.includes('if not main and min(W, D) < 3.2:'), 'thin strips skipped');
assert.ok(/    if main:\n        box\(F, -0\.55, 0\.55, sv - 0\.2/.test(minga) && minga.includes('ns = math.ceil(rise / 0.3)') && !minga.includes('sv2'), 'steps on the main block, stair from the ground');
assert.ok(/H = min\(2\.6, max\(1\.5, 0\.62 \* B\)\)/.test(minga), 'thatch pitch');
const Cg = n => parseInt(gen.match(new RegExp(`^${n} = 0x([0-9a-f]{6})`, 'm'))[1], 16);
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).map(v => Math.round(v * 255));
const RC = lin(Cg('C_THATCH_R')), TH = lin(Cg('C_THATCH'));
let ridge = 0, th = 0;
for (let i = 1; i <= 6; i++) {
  const g = readGlb(fs.readFileSync(new URL(`../public/models/heroes/palace-kr-hanok-hahoe-${i}.glb`, import.meta.url)));
  for (const [, d, a] of await colorViews(g)) for (let k = 0; k < a.count; k++) {
    const o = (a.byteOffset || 0) + k * 4;
    if (Math.abs(d[o] - RC[0]) <= 2 && Math.abs(d[o + 1] - RC[1]) <= 2 && Math.abs(d[o + 2] - RC[2]) <= 2) ridge++;
    const t = d[o] / TH[0]; if (t > 0.8 && t < 1.1 && Math.abs(d[o + 1] - TH[1] * t) <= 3 && Math.abs(d[o + 2] - TH[2] * t) <= 3) th++;
  }
}
// old GLBs: 3660 ridge-cord against 27534 thatch vertices (0.13, one short cord on a domed loaf); now cord and two end caps per roof
assert.ok(th > 20000 && ridge / th > 0.25, `ridge ${ridge} thatch ${th}`);
for (const s of [gen, rd('public/app-ext/korea-stream.js'), rd('tests/regional-hahoe-ground.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
console.log(`[PASS] 4. folk houses: ridged thatch (${ridge} ridge-cord, ${th} thatch vertices), thin strips skipped, stair on the main block`);
console.log('=== REGIONAL HAHOE GROUND TESTS PASSED ===');
process.exit(0);
