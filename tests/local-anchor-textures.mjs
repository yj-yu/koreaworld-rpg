// Fine world-space detail reads the camera anchor local position (scripts/patches/local-anchor-detail.mjs, uR01O in src/streamer.js):
// static shader contract, tile sizes and phases, an exact JS mirror of the anchor phase (Seoul look kept, no jump), float32 precision at
// regional cities, and a GLSL compile of the new helpers when glslangValidator is on PATH (skipped otherwise).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SEOUL_ORIGIN as O0 } from '../src/districts.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const SH = JSON.parse(fs.readFileSync(root + 'public/data/streamer-shaders.json', 'utf8'));
const streamer = fs.readFileSync(root + 'src/streamer.js', 'utf8');
const hook = (sec, k) => SH[sec].find(([n]) => n === k)?.[1] ?? '';
const secText = sec => Array.isArray(SH[sec]) ? SH[sec].map(p => (Array.isArray(p) ? p[1] : p)).join('\n') : '';

// 1. Every sampler that reads a public/textures map (ui.r01 uniform sets, loaded from ui.pbr) is sampled with local coordinates
const samplers = SH.ui.r01.flatMap(s => s.split(',')).filter(k => k[0] === 't');
const UV_DEF = {};
const defOf = (txt, id) => { const m = new RegExp(`(?:^|[^\\w.])${id}=([^;]*)`).exec(txt); return m ? m[1] : null; };
let sampled = 0;
for (const sec of ['wall', 'road', 'plaza', 'shop', 'px', 'terrain', 'ground']) {
  const txt = secText(sec);
  for (const m of txt.matchAll(/(?:texture(?:Grad|Lod)?|surfaceRead)\((tR01\w+),(?:vec3\()?([^,()]+)/g)) {
    const [, smp, uv] = m; assert.ok(samplers.includes(smp), `${smp} is a public/textures sampler`); sampled++;
    const id = uv.trim();
    if (/^(u|m|o\+clamp)/.test(id)) continue; // wall atlas helper parameters, call sites checked below
    const def = defOf(txt, id);
    if (id === 'coord') {
      assert.equal(smp, 'tR01At');
      assert.match(def, /fract\(uv\)/);
      continue;
    }
    if (id === 'probeUV') {
      assert.ok(txt.includes('projected=r03(vR01L.xz,wT.xz,112.)'));
      assert.match(def, /^\(hit\+/);
      continue;
    }
    if (id === 'vMapUv') {
      assert.equal(smp,'tR01Data');
      assert.ok(SH.misc.t45v[1][1].includes('vMapUv.y-=vT45;'));
      continue;
    }
    assert.ok(def, `${sec}: uv ${id} defined`);
    UV_DEF[`${sec}:${smp}:${id}`] = def;
    assert.match(def, /v(R01|Tr)L/, `${sec}: ${smp} uv ${id} built from the local position: ${def}`);
    assert.doesNotMatch(def.replace(/v(R01|Tr)W\.y/g, ''), /v(R01|Tr)W/, `${sec}: ${smp} uv ${id} has no absolute x/z: ${def}`);
  }
}
// Road grain and relief now use the two standard Three.js UVs after project_vertex.
for (const uv of ['vMapUv', 'vRoughnessMapUv']) {
  assert.ok(SH.misc.gl[5].includes(uv + '=vR01L.xz*'), uv + ' is locally anchored');
  sampled++;
}
assert.ok(sampled >= 10, `texture reads found: ${sampled}`);
// wall atlas / brick helpers: defined in the wall common chunk, every call from the other hooks passes wqM or rqM (local)
const wallCommon = hook('wall', 'common');
for (const [k, s] of SH.wall) if (k !== 'common') for (const m of s.matchAll(/r02(?:At|Brk|Pl|Bp)\(([^;]*)/g)) assert.match(m[1].slice(0, 60), /wqM|rqM/, `wall ${k}: atlas helper call uses local coordinates`);
assert.ok(/float r02At\(vec2 u/.test(wallCommon) && /vec3 r02Brk\(vec3 c,vec2 m/.test(wallCommon));

// 2. No raw absolute x/z in fine lookups: noise, derivatives, fwidth. Coarse block hashes (cells >= 4 m), zones, camera and y stay absolute.
const FINE = /(?:trN|trF|trH2|trWv|gdN|fwidth|dFdx|dFdy)\(\s*v(?:R01|Tr|Sh|Gd)W/;
for (const sec of ['wall', 'road', 'plaza', 'shop', 'terrain', 'ground']) assert.doesNotMatch(secText(sec), FINE, `${sec}: no fine lookup on absolute world position`);
const terrain = SH.terrain.join('\n'), road = secText('road'), wall = secText('wall'), shop = secText('shop');
const absXZ = (t, v) => [...t.matchAll(new RegExp(`[^;]{0,24}${v}\\.xz[^;]{0,16}`, 'g'))].map(m => m[0]);
// The Inwangsan zone of woodLow fades over 300 m, so float steps far from Seoul cannot show.
// seaAt and flatAt read cells of 10 m and more (public/nature/sea.js, tidal-flats.js). tLots holds one texel per 125 m (src/lot-grid.js) and is blended between them. tWall holds one per 2 m (src/wall-map.js), 32 bit floats keep about 2 mm at 20 km.
const coarseOk = s => /floor\(v\w+W\.xz(\*\.0[0-9]+|\*\.24|\/\d{3}\.)\)|rd(?:SZ|Yellow)\(|-a\.xy|-uPlazaOrigin|tLots,vTrW\.xz\/4000\.|tWall,vTrW\.xz\/2000\.|length\(vTrW\.xz\+vec2\(1800\.|\(vTrW\.xz-uSea\[0\]\.xy\)|(?:seaAt|flatAt)\(vTrW\.xz\)/.test(s);
for (const [t, v] of [[terrain, 'vTrW'], [road, 'vR01W'], [wall, 'vR01W'], [shop, 'vShW']]) for (const s of absXZ(t, v)) assert.ok(coarseOk(s), `${v} absolute x/z only in coarse or zone lookups: ${s}`);
assert.ok(!/vGdW=\(modelMatrix\*vec4/.test(SH.misc.gl[3]) && /uR01O/.test(SH.misc.gl[3]), 'ground vertex writes the local position');
assert.match(SH.ground[0], /float gdH\(vec2 p\)\{p=fract\(mod\(p,1024\.\)/, 'ground hash is 1024 periodic like trH');
// shared helpers present and guarded once per program (terrain + ground share one fragment and one vertex shader)
for (const sec of ['wall', 'road', 'shop', 'terrain', 'ground']) { const t = secText(sec); assert.ok(t.includes('#ifndef R03U') && t.includes('#ifndef R03F'), `${sec}: guarded r03 helpers`); }
assert.ok(SH.misc.r03u.includes('#ifndef R03U') && SH.misc.gl[2].includes('#ifndef R03U'));
assert.ok(streamer.includes('v${p}L=mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-uR01O);') && streamer.includes('${SH.misc.r03u}'), 'wvV writes v*L');
function preprocess(src) { // #ifndef / #define / #endif only, enough to count effective declarations
  const def = new Set(), out = [], st = [];
  for (const l of src.split('\n')) {
    const t = l.trim(), on = st.every(Boolean);
    if (t.startsWith('#ifndef ')) { st.push(!def.has(t.slice(8).trim())); continue; }
    if (t === '#endif') { st.pop(); continue; }
    if (!on) continue;
    if (t.startsWith('#define ')) def.add(t.slice(8).split(/\s/)[0]);
    out.push(l);
  }
  assert.equal(st.length, 0, 'balanced #ifndef'); return out.join('\n');
}
const terrFrag = preprocess(SH.ground[0] + '\n' + SH.terrain[0] + '\n' + SH.plaza[0]), terrVert = preprocess(SH.misc.gl[2] + '\n' + `varying vec3 vTrW,vTrN,vTrL;${SH.misc.r03u}`);
assert.equal((terrFrag.match(/uniform vec3 uR01O;/g) || []).length, 1, 'terrain + ground fragment declare uR01O once');
assert.equal((terrFrag.match(/vec2 r03\(vec2 l,vec2 f,float P\)/g) || []).length, 1, 'r03 defined once');
assert.equal((terrVert.match(/uniform vec3 uR01O;/g) || []).length, 1, 'terrain + ground vertex declare uR01O once');
for (const sec of ['wall', 'road', 'shop', 'terrain', 'ground', 'plaza']) { const t = secText(sec); let d = 0; for (const c of t) { d += c === '(' ? 1 : c === ')' ? -1 : 0; assert.ok(d >= 0); } assert.equal(d, 0, `${sec}: balanced parentheses`); }

// 3. Tile sizes: plain local scales divide 8192 m; scales that do not (giwa 3 m, granite 2.3 m, rice field 3 x 1.5 m) carry the anchor phase
const r03Calls = [...(wall + road + terrain + secText('plaza') + shop + SH.ground.join('\n')).matchAll(/r03\((\w+(?:\.xz)?(?:\+\w+)?),([^,]+),(1|1024|10240)\.\)/g)].map(m => ({ f: m[2], P: +m[3] }));
assert.ok(r03Calls.length >= 50, `phased lookups: ${r03Calls.length}`);
// horizontal photo tiles carry the exact phase; the wall granite plinth runs along the wall tangent (any angle), so it is local without a
// phase and shifts once when the anchor moves (documented in the patch header)
for (const [k, v] of Object.entries(UV_DEF)) {
  if (k === 'wall:tR01Colour:wlU' || k === 'wall:tR01Data:wlU') { assert.match(v, /^vec2\(dot\(vR01L,wT\),vR01W\.y\)\/1\.80/, k); continue; }
  assert.match(v, /r03\(v(R01|Tr)L\.xz,1\.\/(3\.|2\.3),1\.\)\*vec2\(1\.,-1\.\)/, `${k}: photo tile on the anchor phase`);
}
for (const k of [1.0625, .625, .48828125, .390625]) assert.ok(Number.isInteger(8192 * k), `plain local facade scale ${k} divides 8192 m`);
assert.match(wall, /rqM=vec2\(vR01L\.x,-vR01L\.z\)\*\.390625/);

// 4. Exact mirror: local + phase == absolute (Seoul look kept, any anchor, no jump), float32 precision before / after
const fr = Math.fround, fract = x => x - Math.floor(x), mod = (x, y) => x - y * Math.floor(x / y);
const trH = (x, y) => { let a = fract(mod(x, 1024) * 127.1), b = fract(mod(y, 1024) * 311.7); const d = a * (a + 34.23) + b * (b + 34.23); a += d; b += d; return fract(a * b); };
const trN = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = trH(ix, iy), b = trH(ix + 1, iy), c = trH(ix, iy + 1), d = trH(ix + 1, iy + 1); return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy; };
// r03 as the GLSL does it; q = float32 rounding (identity for the exact check)
const r03 = (l, f, P, A, q = x => x) => { const n = Math.floor(A / 8192 + .5); return q(q(l * f) + mod(q(n * mod(q(8192 * q(f)), P)), P)); };
const R = (x, y) => [.8 * x + .6 * y, -.6 * x + .8 * y];
const trWv = (x, y, t) => { x *= .085; y *= .085; let w = .52 * trN(x + t * .38, y + t * .24); [x, y] = R(x, y); x = x * 2.1 + 17.3; y = y * 2.1 + 17.3;
  w += .27 * trN(x - t * .34, y + t * .24); [x, y] = R(x, y); x = x * 2.1 + 17.3; y = y * 2.1 + 17.3; return w + .14 * trN(x + t * .38, y - t * .28); };
const trWvL = (lx, lz, t, Ax, Az) => { const ax = Math.floor(Ax / 8192 + .5), az = Math.floor(Az / 8192 + .5); let x = lx * .085, y = lz * .085;
  let w = .52 * trN(x + mod(ax * mod(8192 * .085, 1024), 1024) + t * .38, y + mod(az * mod(8192 * .085, 1024), 1024) + t * .24);
  [x, y] = R(x, y); x *= 2.1; y *= 2.1; w += .27 * trN(x + mod((4 * ax + 3 * az) * 292.4544, 1024) + 17.3 - t * .34, y + mod((-3 * ax + 4 * az) * 292.4544, 1024) + 17.3 + t * .24);
  [x, y] = R(x, y); x *= 2.1; y *= 2.1; const [cx, cy] = R(17.3, 17.3); return w + .14 * trN(x + mod((7 * ax + 24 * az) * 122.830848, 1024) + cx * 2.1 + 17.3 + t * .38, y + mod((-24 * ax + 7 * az) * 122.830848, 1024) + cy * 2.1 + 17.3 - t * .28); };
const xz = (lat, lon) => [(lon - O0.lon) * O0.kx, (O0.lat - lat) * O0.kz];
const CITIES = { Seoul: xz(37.5796, 126.9910), Busan: xz(35.1580, 129.0600), Daegu: xz(35.8714, 128.6014), Gwangju: xz(35.1595, 126.8526), Jeju: xz(33.4996, 126.5312) };
let rs = 7; const rnd = () => (rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648;
const anchor = v => Math.round(v / 8192) * 8192;
let maxExact = 0, maxWv = 0;
for (const [, [cx, cz]] of Object.entries(CITIES)) for (let i = 0; i < 400; i++) {
  const Ax = anchor(cx) + 8192 * Math.round((rnd() - .5) * 4), Az = anchor(cz) + 8192 * Math.round((rnd() - .5) * 4); // anchors near and after moves
  const wx = cx + (rnd() - .5) * 9000, wz = cz + (rnd() - .5) * 9000, lx = wx - Ax, lz = wz - Az, t = rnd() * 100;
  for (const f of [.06, .14, .22, .45, .52, 1.3, 1.35, 1.45, 2.6, 3, 4.2, 4.8, 6.5, 7.3, 13.5, 23.1, 1 / 1.4, 1 / 2.6, 1 / 6, 1 / 15]) maxExact = Math.max(maxExact, Math.abs(trN(r03(lx, f, 1024, Ax), r03(lz, f, 1024, Az)) - trN(wx * f, wz * f)));
  for (const k of [1 / 3, 1 / 2.3]) maxExact = Math.max(maxExact, Math.abs(mod(r03(lx, k, 1, Ax) - wx * k + .5, 1) - .5)); // texture phase: whole periods apart
  maxWv = Math.max(maxWv, Math.abs(trWvL(lx, lz, t, Ax, Az) - trWv(wx, wz, t)));
}
// wet night streaks (road emissive): the lights are picked by bearing from the eye, so no world cell index needs the anchor phase.
// Only the ripple and shimmer noise read world position, through r03 on the 1024 phase (1.35, 4.2 and 2.6 are in the list above).
{ const wet = road.slice(road.indexOf('for(int ly=0;ly<2;ly++)'), road.indexOf('nRef+=mix('));
  assert.ok(wet.length > 200 && road.includes('az=atan(vd.y,vd.x)') && wet.includes('trH(vec2(c0,') && !/wP|vR01W|vR01L/.test(wet), 'streak lights hash the bearing only');
  assert.ok(road.includes('trN(r03(wP,1.35,1024.))') && road.includes('trN(r03(wP,4.2,1024.))') && road.includes('trN(r03(wP,2.6,1024.)+11.)'), 'streak noise on the anchor phase'); }
assert.ok(maxExact < 2e-6, `local + phase reproduces the absolute pattern (double): ${maxExact}`);
assert.ok(maxWv < 2e-6, `water octaves with rotated phase reproduce trWv (double): ${maxWv}`);
// float32: position resolution, worst error of a fine noise lookup (road grit 13.5 /m) and the pixel to pixel jitter of the giwa uv
// (3 m tile, spread of the error; a constant offset is invisible) within 200 m of a camera at each city
const ulp = v => { const a = fr(Math.abs(v)); const b = new Float32Array([a]), u = new Uint32Array(b.buffer); u[0]++; return b[0] - a; };
const rows = [];
for (const [name, [cx, cz]] of Object.entries(CITIES)) {
  const Ax = anchor(cx), Az = anchor(cz); let eOld = 0, eNew = 0; const uO = [], uN = [];
  for (let i = 0; i < 600; i++) {
    const wx = cx + (rnd() - .5) * 400, wz = cz + (rnd() - .5) * 400, truth = trN(wx * 13.5, wz * 13.5);
    eOld = Math.max(eOld, Math.abs(trN(fr(fr(wx) * 13.5), fr(fr(wz) * 13.5)) - truth));
    eNew = Math.max(eNew, Math.abs(trN(r03(fr(wx - Ax), 13.5, 1024, Ax, fr), r03(fr(wz - Az), 13.5, 1024, Az, fr)) - truth));
    const g = wz / 3; uO.push((mod(fr(fr(wz) / 3) - g + .5, 1) - .5) * 3); uN.push((mod(r03(fr(wz - Az), 1 / 3, 1, Az, fr) - g + .5, 1) - .5) * 3); // z: the far axis for every regional city
  }
  const far = Math.max(Math.abs(cx), Math.abs(cz)), near = Math.max(Math.abs(cx - Ax), Math.abs(cz - Az)) + 200, spread = a => (Math.max(...a) - Math.min(...a)) * 1000;
  rows.push({ city: name, km: (Math.hypot(cx, cz) / 1000).toFixed(0), posBeforeMm: (ulp(far) * 1000).toFixed(2), posAfterMm: (ulp(near) * 1000).toFixed(2), gritErrBefore: eOld.toFixed(4), gritErrAfter: eNew.toFixed(4), giwaJitterBeforeMm: spread(uO).toFixed(2), giwaJitterAfterMm: spread(uN).toFixed(2) });
  if (name !== 'Seoul') { assert.ok(ulp(far) >= .0156, `${name} absolute float32 step ${ulp(far)} m`); assert.ok(eNew < .02 && eNew * 5 < eOld, `${name}: grit noise error ${eNew} vs ${eOld}`); assert.ok(spread(uN) < 2 && spread(uN) * 5 < spread(uO), `${name}: giwa uv jitter`); }
  assert.ok(ulp(6000) < 1e-3, 'local float32 step under 1 mm within 6 km of the anchor');
}
console.table(rows);

// 5. GLSL: compile the new helpers in a minimal ES 3.0 fragment shader when glslangValidator is installed
const which = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['glslangValidator'], { encoding: 'utf8' });
if (which.status === 0) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r03-')), f = path.join(tmp, 'h.frag');
  const body = preprocess(SH.ground[0] + '\n' + SH.terrain[0]);
  // Supply the built-ins injected by Three for both sets of shader helpers.
  function compile(chunk, expression) {
    fs.writeFileSync(f, `#version 300 es
precision highp float;
uniform vec3 cameraPosition;
uniform mat4 viewMatrix;
#define varying in
${chunk}
out vec4 o;
void main(){${expression}}
`);
    const r = spawnSync(which.stdout.trim().split('\n')[0], [f], { encoding: 'utf8' });
    assert.equal(r.status, 0, `glslangValidator: ${r.stdout}${r.stderr}`);
  }
  compile(body, 'vec2 l=vTrL.xz+vGdW;o=vec4(trFL(l,.18,vec2(31.7)),trH2L(l,.36,vec2(.25,0.)),trWvL(l,uTime),gdN(r03(l,7.,1024.))+trN(r03(l,1./vec2(3.,1.5),1024.)));');
  compile(hook('road', 'common'), 'vec3 ray=normalize(vR01W-cameraPosition);o=vec4(rainSlope(vR01L.xz,uTime,.01),wetBlock(ray,.72,.45,.08),wetShop(ray).x);');
  fs.rmSync(tmp, { recursive:true });
  console.log('glslangValidator: terrain and wet pavement helpers compile (ES 3.0 fragment)');
} else console.log('SKIP glslangValidator not on PATH: GLSL compile of the helper block not run (static checks above still apply)');

console.log(`[PASS] local anchor textures: ${sampled} photo texture reads local, ${r03Calls.length} phased lookups, exact phase error ${maxExact.toExponential(1)}, water ${maxWv.toExponential(1)}`);
