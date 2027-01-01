// Grass patch edge (scripts/patches/grass-edge.mjs applied to public/data/streamer-shaders.json terrain[1]): built-up lawn cells fade
// out over a whole 10 m terrain cell, and near the camera the shader sharpens that fade at tG 0.5 moved by noise. With noise amplitude
// 0.4 a lone lawn cell broke into ragged blobs and detached islands of dark grass on paving ("oily stains"). Later amplitude 0.18, and now 0.04
// so the kerb runs clean, with a 0.2 m grey granite planter kerb on the paving side.
// Checks: the edits are in place once; a lone grass vertex thresholded with the shader's own noise (trH, trN from terrain[0], the
// frequencies and weights read from terrain[1]) has no detached islands at 0.04 (and had some at 0.4); the kerb formula, evaluated
// from the shader text, draws a 0.2 m band on the paving side only, on paved ground only, and fades out far away.
// The browser compile and the look are checked by the gpu-a A/B (not here).
// Run: node tests/grass-edge.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const J = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
const T0 = J.terrain[0], T1 = J.terrain[1];
const once = (s, a, m) => assert.equal(s.split(a).length - 1, 1, m + ': ' + a);
const NQ = 'tGq=tG+(trN(r03(vTrL.xz,.6,1024.))*.7+trN(r03(vTrL.xz,2.3,1024.)+5.1)*.3-.5)*mix(.006,.04,S(.1,.15,vColor.r-vColor.b))-.5,';
once(T1, NQ, 'edge noise amplitude 0.04 against bare soil, 0.006 against paving, where a straight row of edging stones runs');
once(T1, 'tGx=(tG=mix(tG,clamp(tGq/tGw+.5,0.,1.),tGs*step(.02,tG)*step(tG,.98)))', 'threshold and distance fade unchanged');
const PAVING = 'tB=mix(tB,vec3(.6,.6,.56),pL);', KERB = '{float kP=length(fwidth(vTrL.xz)),kD=tGq/tGw*kP,';
once(T1, PAVING, 'paving pattern');
once(T1, KERB, 'kerb');
assert.ok(T1.indexOf(PAVING) < T1.indexOf(KERB), 'kerb after the paving pattern');
// terrain[0] noise is the one the test ports
once(T0, 'float trH(vec2 p){p=fract(mod(p,1024.)*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}', 'trH');
once(T0, 'float trN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4 c=fract(fract(vec4(i,i+1.)/1024.)*vec4(130150.4,319180.8,130150.4,319180.8)),a=c.xzxz,b=c.yyww,d=a*(a+34.23)+b*(b+34.23);a=fract((a+d)*(b+d));vec2 m=mix(a.xz,a.yw,f.x);return mix(m.x,m.y,f.y);}', 'trN');

const fract = x => x - Math.floor(x), mod = (a, m) => ((a % m) + m) % m;
const trH = (x, y) => { x = fract(mod(x, 1024) * 127.1); y = fract(mod(y, 1024) * 311.7); const d = x * (x + 34.23) + y * (y + 34.23); x += d; y += d; return fract(x * y); };
const trN = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = trH(ix, iy), b = trH(ix + 1, iy), c = trH(ix, iy + 1), d = trH(ix + 1, iy + 1); return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy; };
const noise = (x, z) => trN(x * .6, z * .6) * .7 + trN(x * 2.3 + 5.1, z * 2.3 + 5.1) * .3 - .5;
const tG = (x, z) => Math.max(0, 1 - (Math.abs(x) + Math.abs(z)) / 10); // lone grass vertex, neighbours paved 10 m away
function patch(amp, ox, oz, h = .05, R = 12) {
  const N = Math.round(2 * R / h), g = new Uint8Array(N * N); let reach = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -R + i * h, z = -R + j * h, v = tG(x, z); if (v <= .02) continue;
    if (v + noise(x + ox, z + oz) * amp - .5 > 0) { g[j * N + i] = 1; reach = Math.max(reach, Math.abs(x) + Math.abs(z)); }
  }
  const seen = new Uint8Array(N * N); let comps = 0;
  for (let s = 0; s < N * N; s++) {
    if (!g[s] || seen[s]) continue; comps++; const st = [s]; seen[s] = 1;
    while (st.length) { const q = st.pop(), i = q % N, j = (q / N) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const k = v * N + u; if (g[k] && !seen[k]) { seen[k] = 1; st.push(k); } } }
  }
  return { islands: comps - 1, reach };
}
const spots = [[0, 0], [137, 51], [311, 777], [903, 222], [55, 640], [480, 480], [21, 9], [700, 33]];
const now = spots.map(([x, z]) => patch(.04, x, z)), before = spots.map(([x, z]) => patch(.4, x, z));
const sum = a => a.reduce((s, p) => s + p.islands, 0);
assert.equal(sum(now), 0, 'no detached grass islands: ' + now.map(p => p.islands));
assert.ok(sum(before) >= 4, 'the old amplitude made islands (the stains): ' + before.map(p => p.islands));
assert.ok(Math.max(...now.map(p => p.reach)) < 6.2 && Math.max(...before.map(p => p.reach)) > 6.4, 'reach onto paving shorter');

// kerb: kD metres from the edge (negative on the paving side), kP metres per pixel
const ks = T1.slice(T1.indexOf('{float kP='), T1.indexOf(';// Edging stones'));
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kerb = (dM, kP, tGs = 1, tU = 1) => new Function('S', 'tGq', 'tGw', 'tGs', 'tU', 'fwidth', 'length', 'vTrL', ks.slice(1).replace(/\bfloat\s+/, 'let ').replace(/(\d)\.(?!\d)/g, '$1.0') + ';return kB;')(
  S, dM, kP, tGs, tU, () => kP, x => x, { xz: 0 }); // tGq/tGw*kP = dM when tGw = kP (1 unit of tGq per metre)
assert.ok(kerb(-.15, .01) > .95, 'kerb on the paving side ' + kerb(-.15, .01));
assert.ok(kerb(-.45, .01) === 0 && kerb(.1, .01) === 0 && kerb(0, .01) === 0, 'only a 0.2 m band, not over the grass');
assert.ok(kerb(-.15, .01, 1, 0) === 0, 'paved ground only (not next to forest, fields or water)');
assert.ok(kerb(-.15, .2) === 0 && kerb(-.15, .01, 0) === 0, 'fades out far away and where the edge is not sharpened');
assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../scripts/patches/grass-edge.mjs', import.meta.url), 'utf8')));

console.log(`[PASS] grass edge: lone lawn cell on paving thresholded with the shader noise: detached islands ${sum(before)} -> ${sum(now)} over ${spots.length} spots, reach ${Math.max(...before.map(p => p.reach)).toFixed(2)} -> ${Math.max(...now.map(p => p.reach)).toFixed(2)} m; granite planter kerb 0.2 m on the paving side, paved ground only, fades with distance`);
process.exit(0);
