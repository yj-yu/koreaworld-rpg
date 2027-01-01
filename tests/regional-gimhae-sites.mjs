// [BLDG-A] V82 Gimhae (gpu-a shots-1214-w): the Suro royal tomb 35.2330,128.8770 had no mound, spirit gate, walls or grove (the OSM mound
// way is tagged building, so the chunks drew an 18 m box), and the city hall 35.2285,128.8890 had no civic front, plaza or flagpoles.
// Harness of tests/regional-gyeongju-heritage.mjs and tests/regional-civic-fronts.mjs (copied): real worker-built regional chunks.
//  1. data: scripts/bake-royal-tombs.mjs and scripts/bake-civic-extra.mjs --check (skipped without raw, as the other OSM bakes);
//     ROYAL_TOMBS gimhae-suro: mound radius 6 to 15 m, height at most 12 m (estimated), the spirit gate 40 m or more out and south of
//     the mound (the side of the shrine buildings), 200 or more grove trees inside the precinct and clear of the mound, 10 or more walls;
//     no text in either data file; CIVIC_EXTRA has the Gimhae city hall within 40 m of the OSM townhall node 35.2285673,128.8893172,
//     inside a chunk building; the bake's word list is civic-sites WORDS
//  2. the chunk box on the mound: there without the world-static heroLandmarks entry 'gimhae-suro-tomb' (kr, est, exclusionPoly), gone
//     with it, and only that building goes
//  3. royal-tombs.js on the 3 x 3 chunks (with the hero entry): one grass mound dome over the OSM ring, the gate's two red posts 7 m apart
//     8 m or taller, walls, stones, 200 or more trees; no item centre inside a chunk building or on a road; deterministic; every THREE
//     member it uses is in the bundle's L.THREE; it is loaded through the bundle (civicProps chain)
//  4. civic-sites.js at the city hall chunk: an OSM office site on the city hall building with a front, three flagpoles and a sign
// Run: node tests/regional-gimhae-sites.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ROYAL_TOMBS } from '../public/props/royal-tombs-data.js';
import { CIVIC_EXTRA } from '../public/props/civic-extra-data.js';
import { GATE_W, GATE_H } from '../public/props/royal-tombs.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };

// 1) data
for (const b of ['scripts/bake-royal-tombs.mjs', 'scripts/bake-civic-extra.mjs']) execFileSync(process.execPath, [b, '--check'], { stdio: 'pipe' });
for (const f of ['public/props/royal-tombs-data.js', 'public/props/civic-extra-data.js']) { const t = fs.readFileSync(f, 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), `no text in ${f}`); }
const T = ROYAL_TOMBS.find(t => t[0] === 'gimhae-suro');
assert.ok(T, 'the Suro tomb');
const [, [MX, MZ, MR, MH], PR, WALLS, [GX, GZ], TREES] = T;
assert.ok(MR >= 6 && MR <= 15 && MH >= 1.2 && MH <= 12, `mound r ${MR} h ${MH}`);
const gd = Math.hypot(GX - MX, GZ - MZ);
assert.ok(gd >= 40 && GZ - MZ > 0.8 * gd && pipF(GX, GZ, PR), `gate ${gd.toFixed(0)} m out, south of the mound, inside the precinct`);
assert.ok(TREES.length / 3 >= 200 && WALLS.length >= 10, `grove ${TREES.length / 3}, walls ${WALLS.length}`);
for (let i = 0; i < TREES.length; i += 3) assert.ok(pipF(TREES[i], TREES[i + 1], PR) && Math.hypot(TREES[i] - MX, TREES[i + 1] - MZ) > MR + 10, 'trees in the precinct, clear of the mound');
const [HX, HZ] = toXZ(35.2285673, 128.8893172), CE = CIVIC_EXTRA.find(([x, z]) => Math.hypot(x - HX, z - HZ) < 40);
assert.ok(CE && CE[2] === 1, 'Gimhae city hall in CIVIC_EXTRA');
const { WORDS } = await import('../public/props/civic-sites.js');
const bw = /const WORDS = (\[[^\]]*\]);/.exec(fs.readFileSync('scripts/bake-civic-extra.mjs', 'utf8'))?.[1];
assert.deepEqual(JSON.parse(bw.replace(/'/g, '"')), WORDS, 'the civic-extra bake word list is civic-sites WORDS');
assert.equal(WORDS[CE[3]], '시청', 'city hall word');
console.log(`[info] Suro: mound r ${MR} m h ${MH} m (est), gate ${gd.toFixed(0)} m out, ${TREES.length / 3} trees, ${WALLS.length} walls; city hall point ${CE[0]},${CE[1]}`);
console.log('[PASS] 1. data');

// 2) worker chunks, without and with the hero entry
const keysAround = (x, z) => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${Math.floor(x / 500) + a},${Math.floor(z / 500) + b}`); return o; };
const keys = [...new Set([...keysAround(MX, MZ), ...keysAround(CE[0], CE[1])])].sort();
const kFetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const origFetch = globalThis.fetch;
const D = await import('../src/districts.js');
const buildAll = async heroes => {
  D.setSeoulHeroLandmarks(heroes);
  const raws = [];
  globalThis.fetch = kFetch;
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
    for (const k of keys) { const [tx, tz] = k.split(',').map(Number); assert.ok(!manifest.chunks[k]); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
  } finally { globalThis.fetch = origFetch; }
  return raws;
};
const rawsNo = await buildAll(ws.heroLandmarks.filter(h => h.id !== 'gimhae-suro-tomb')), rawsHero = await buildAll(ws.heroLandmarks);
D.setSeoulHeroLandmarks([]);
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const buildW = raws => raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { ...r, coll: last.coll, roadSegs: last.roadSegs }; });
let builtNo, built;
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  builtNo = buildW(rawsNo); built = buildW(rawsHero);
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const bl = c => c.coll.filter(o => o.pts && !o.bx && !o.ledge && !o.tank);
const mk = `${Math.floor(MX / 500)},${Math.floor(MZ / 500)}`, c0 = builtNo.find(c => `${c.tx},${c.tz}` === mk), c1 = built.find(c => `${c.tx},${c.tz}` === mk);
assert.ok(bl(c0).some(o => sp.pip(MX, MZ, o.pts)), 'the chunk box on the mound without the hero entry');
assert.equal(bl(c1).filter(o => sp.pip(MX, MZ, o.pts)).length, 0, 'gone with the hero entry');
assert.equal(bl(c0).length - bl(c1).length, 1, 'only that building goes');
console.log(`[PASS] 2. the mound box is excluded (${bl(c0).length} -> ${bl(c1).length} buildings in its chunk)`);

// 3) royal-tombs.js
const bundleSrc = fs.readFileSync('src/street-props-bundle.js', 'utf8');
const LT = /const L = \{ THREE: \{ ([^}]*) \}/.exec(bundleSrc)?.[1].split(',').map(s => s.trim());
assert.ok(LT?.length >= 10, 'the bundle L.THREE list');
const used = [...new Set([...fs.readFileSync('public/props/royal-tombs.js', 'utf8').matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
assert.deepEqual(used.filter(u => !LT.includes(u)), [], `THREE members in the bundle L.THREE (${used.join(', ')})`);
assert.ok(/ext\(o, 'royal-tombs\.js'\)/.test(bundleSrc), 'loaded through the bundle');
const L = { THREE: Object.fromEntries(LT.map(k => [k, THREE[k]])), createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const RT = (await import('../public/props/royal-tombs.js')).make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz) + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.04);
  return { tx: c.tx, tz: c.tz, bAt, rd, H, blds };
};
const boxes = [], domes = [], S = { mounds: 0, walls: 0, gates: 0, stones: 0, trees: 0, skipped: 0 };
for (const k of keysAround(MX, MZ)) {
  const c = byKey.get(k), ctx = ctxOf(c), out = RT.tomb(ctx), st = RT.tombSteps.last;
  assert.deepEqual(RT.tomb(ctx), out, 'deterministic');
  for (const it of [...out.boxes, ...out.domes]) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
  for (const it of [...out.boxes, ...out.domes]) assert.ok(Math.floor(it.x / 500) === c.tx || Math.abs(it.x - (c.tx * 500 + 250)) < 300, 'items near their chunk');
  // no centre inside a chunk building or on a road (walls by their middle; crowns stand on trunks)
  for (const it of out.boxes) assert.ok(!ctx.bAt(it.x, it.z).some(o => sp.isBldg(o) && o.pts && sp.pip(it.x, it.z, o.pts)) && !ctx.rd(it.x, it.z, 0.3, 6), 'off buildings and roads');
  boxes.push(...out.boxes); domes.push(...out.domes); for (const q in S) S[q] += st[q];
}
assert.equal(S.mounds, 1, 'one mound');
const mound = domes.find(d => Math.hypot(d.x - MX, d.z - MZ) < 0.5 && d.s[0] === MR);
assert.ok(mound && mound.s[1] >= MH, `the grass mound dome (height ${mound?.s[1].toFixed(2)})`);
const posts = boxes.filter(b => b.s[1] >= GATE_H && Math.hypot(b.x - GX, b.z - GZ) < GATE_W);
assert.ok(S.gates === 1 && posts.length === 2 && Math.abs(Math.hypot(posts[0].x - posts[1].x, posts[0].z - posts[1].z) - GATE_W) < 0.01, 'two gate posts 7 m apart, 8.4 m tall');
// the gate spans across the mound axis
const ax = [(GX - MX) / gd, (GZ - MZ) / gd], pv = [(posts[1].x - posts[0].x) / GATE_W, (posts[1].z - posts[0].z) / GATE_W];
assert.ok(Math.abs(ax[0] * pv[0] + ax[1] * pv[1]) < 0.01, 'the gate spans across the axis');
assert.ok(S.walls >= 20 && S.stones >= 4 && S.trees >= 200, `walls ${S.walls}, stones ${S.stones}, trees ${S.trees}`);
console.log(`[info] royal tomb items ${JSON.stringify(S)}: ${boxes.length} boxes, ${domes.length} domes`);
console.log('[PASS] 3. royal-tombs: mound, gate, walls, stones and grove on the real chunks');

// 4) civic-sites at the city hall
const CS = (await import('../public/props/civic-sites.js')).make(L);
const ck = `${Math.floor(CE[0] / 500)},${Math.floor(CE[1] / 500)}`, cc = byKey.get(ck);
const roads3 = c => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(...(byKey.get(`${c.tx + a},${c.tz + b}`)?.roadSegs || [])); return o; };
const osm = CS.osmOf(cc.tx, cc.tz);
assert.ok(osm.some(e => e[0] === CE[0] && e[1] === CE[1]), 'osmOf has the city hall');
const ox = cc.tx * 500, oz = cc.tz * 500, H = (x, z) => 0.002 * (x - ox) - 0.0015 * (z - oz);
const out = CS.placeSites({ coll: cc.coll, rd: sp.run(sp.roadIndex(roads3(cc), 9, undefined, 0.3)), H, signs: [], osm }), sites = CS.placeSites.sites;
const site = sites.find(s => s.osm && sp.pip(CE[0], CE[1], s.b.pts));
assert.ok(site && site.office && site.w === CE[3] && site.front, 'an OSM office site with a front on the city hall building');
const poles = out.filter(it => it.s[1] >= 9 && it.s[0] <= 0.4 && Math.hypot(it.x - site.front.mx, it.z - site.front.mz) < 40);
assert.equal(poles.length, 3, `three flagpoles (${poles.length})`);
console.log(`[info] city hall: front ${site.front.l?.toFixed?.(0) ?? '?'} m edge, forecourt ${site.F?.toFixed?.(1)} m, ${out.length} items, ${poles.length} flagpoles`);
console.log('[PASS] 4. civic-sites dresses the Gimhae city hall');
console.log('=== REGIONAL GIMHAE SITES TESTS PASSED ===');
process.exit(0);
