// Night shoreline (scripts/patches/night-shore.mjs applied to public/data/streamer-shaders.json): the terrain water branch draws a foam
// line at the sand to sea waterline with swash bands, and at night a faint foam glow plus a fresnel night water sheen (wFo, added to the
// emissive after misc.gl[1] scales terrain emissive down over water); water roughness 0.45 by day, 0.18 at night (moon glitter path).
// Checks: the edits are in place once; wFo is declared before the water branch (zero on land) and added after the water emissive cut;
// the foam and sheen formulas, evaluated here from the shader's own text (a small GLSL subset), give no foam on dry sand (wM 0) or open sea
// (wM 1), foam in the waterline band, nothing extra by day (uNight 0), a faint night glow (well below a lamp pool), and the sheen growing
// toward grazing angles. A browser compile and the look are checked by the gpu-a A/B (not here).
// Run: node tests/night-shore.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const J = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
const T = J.terrain, gl = J.misc.gl;
const once = (s, a) => s.split(a).length - 1 === 1;
assert.ok(once(T[1], 'vec3 wFo=vec3(0.);float wX=0.,wZ=0.,wD=0.,wM=S(.06,.72,tW),'), 'wFo declared once, before the water branch');
assert.ok(T[1].indexOf('vec3 wFo') < T[1].indexOf('if(wM>.001&&seaK<1.){'), 'declared outside the branch: zero on land');
assert.equal(gl[1].split('/* shop spill */')[0].trim(), 'totalEmissiveRadiance*=1.-wM*.94;totalEmissiveRadiance+=wFo;', 'night glow added after the water emissive cut');
assert.ok(once(gl[1], 'wFo'), 'the shoreline glow is applied only once');
assert.ok(once(T[2], ',mix(.45,.18,uNight),wM);'), 'water roughness 0.45 by day, 0.18 at night');
// the foam and sheen statements, between the water colour mix and the end of the branch
const a = T[1].indexOf('float fN='), b = T[1].indexOf('}/* sea */');
assert.ok(a > 0 && b > a && T[1].indexOf('if(wM>.001&&seaK<1.){') < a, 'foam inside the water branch');
const src = T[1].slice(a, b);
for (const s of ['fB=S(.02,.3,wM)*(1.-S(.45,.9,wM))', 'tL=mix(tL,vec3(.62,.64,.62),fo*.8)', 'wFo=uNight*(']) assert.ok(src.includes(s), s);

// a tiny evaluator for this GLSL subset (float and vec3 math, S, clamp, mix, min, fract), with trN and r03 stubbed by the caller
const V = x => (Array.isArray(x) ? x : [x, x, x]);
const op = f => (p, q) => (Array.isArray(p) || Array.isArray(q) ? V(p).map((v, i) => f(v, V(q)[i])) : f(p, q));
const fn = {
  S: (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); },
  clamp: (x, l, h) => Math.min(h, Math.max(l, x)), min: (x, y) => op(Math.min)(x, y), fract: x => x - Math.floor(x),
  mix: (x, y, k) => op((p, q) => p + (q - p) * k)(x, y), vec3: (...c) => (c.length === 1 ? [c[0], c[0], c[0]] : c), vec2: (...c) => c,
};
function evalGlsl(code, env) {
  // statements: [type] name=expr, name=expr; ... ; the vec3/float declarations and plain assignments
  // split on ';' and on top-level ',' (commas inside calls stay)
  const top = (str, sep) => { const out = []; let d = 0, k = 0; for (let j = 0; j < str.length; j++) { const c = str[j]; if (c === '(') d++; else if (c === ')') d--; else if (c === sep && d === 0) { out.push(str.slice(k, j)); k = j + 1; } } out.push(str.slice(k)); return out.filter(x => x.trim()); };
  const js = top(code.replace(/\bfloat\s+|\bvec3\s+/g, ''), ';').map(st => top(st, ',')).flat();
  for (const st of js) {
    const k = st.indexOf('='), name = st.slice(0, k).trim(), ex = st.slice(k + 1);
    // rewrite operators into calls so vec3 math works: a*b -> M(a,b) etc. by a small Pratt parser
    env[name] = parse(ex, env);
  }
  return env;
}
function parse(s, env) {
  let i = 0;
  const peek = () => s[i], eat = c => { if (s[i] === c) { i++; return true; } return false; };
  const num = () => { const m = /^(\d*\.\d*|\d+)/.exec(s.slice(i)); i += m[0].length; return +m[0]; };
  const id = () => { const m = /^[A-Za-z_]\w*(\.\w+)?/.exec(s.slice(i)); i += m[0].length; return m[0]; };
  function prim() {
    if (eat('(')) { const v = add(); eat(')'); return v; }
    if (eat('-')) { const v = prim(); return op((p) => -p)(v, v); }
    if (/[\d.]/.test(peek())) return num();
    const n = id();
    if (eat('(')) { const args = []; if (!eat(')')) { do args.push(add()); while (eat(',')); eat(')'); } const f = fn[n] || env[n]; assert.ok(f, 'unknown fn ' + n); return f(...args); }
    assert.ok(n in env, 'unknown name ' + n); return env[n];
  }
  function mul() { let v = prim(); for (;;) { if (eat('*')) v = op((p, q) => p * q)(v, prim()); else if (eat('/')) v = op((p, q) => p / q)(v, prim()); else return v; } }
  function add() { let v = mul(); for (;;) { if (eat('+')) v = op((p, q) => p + q)(v, mul()); else if (s[i] === '-') { i++; v = op((p, q) => p - q)(v, mul()); } else return v; } }
  return add();
}
const sky = { night: [0x16, 0x29, 0x48].map(c => (c / 255) ** 2.2), noon: [0x7b, 0xb2, 0xe2].map(c => (c / 255) ** 2.2) };
const run = (wM, { night = 1, wF = .3, n = .5, t = 0, y = 0 } = {}) => evalGlsl(src, {
  wM, wA: 1, wF, uNight: night, uTime: t, uSkyTint: night ? sky.night : sky.noon, tL: [.1, .1, .1], vTrL: { xz: [0, 0] },
  trN: () => n, r03: () => [0, 0], 'vTrL.xz': [0, 0], 'vTrW.y': y,
});
// no foam on dry sand or open sea, foam in the band (somewhere over the swash phase)
for (const n of [0, .5, 1]) for (const t of [0, 3, 7]) { assert.equal(run(0, { n, t }).fo, 0, 'dry sand'); assert.equal(run(1, { n, t }).fo, 0, 'open sea'); }
let peak = 0; for (let w = .05; w < .9; w += .05) for (const t of [0, 2, 4, 6, 8, 10]) peak = Math.max(peak, run(w, { n: .6, t }).fo);
assert.ok(peak > .5, 'a foam line at the waterline ' + peak);
// the still Han (water at 3.55 m, bed 2.2 to 3.6 m) has no surf line on its banks
for (let w = .05; w < .9; w += .05) for (const y of [2.4, 3.2, 3.55]) assert.equal(run(w, { n: .6, y }).fo, 0, 'surf on the Han');
// by day nothing is added to the emissive; at night the foam glows faintly and the sea has a sheen
const day = run(.2, { night: 0, n: .6 }); assert.deepEqual(day.wFo.map(v => +v.toFixed(9)), [0, 0, 0]);
const ft = run(.2, { n: .9 }), fg = Math.max(...ft.wFo);
assert.ok(ft.fo > .4 && fg > .02 && fg < .08, 'faint foam glow at night ' + fg);
const lo = Math.max(...run(1, { wF: .05 }).wFo), hi = Math.max(...run(1, { wF: .8 }).wFo);
assert.ok(hi > lo * 5 && hi > .05 && hi < .15, `night sea sheen grows toward grazing (${lo.toFixed(4)} -> ${hi.toFixed(4)})`);
assert.ok(Math.max(...run(1, { wF: .9 }).wFo) === Math.max(...run(1, { wF: 1 }).wFo), 'capped at fresnel 0.85');
assert.equal(Math.max(...run(0, { wF: .8, n: 0 }).wFo), 0, 'no sheen on land');
// the day colour: foam whitens the waterline, the sea keeps its colour
assert.ok(run(.2, { night: 0, n: .9 }).tL[0] > .4 && run(1, { night: 0 }).tL[0] === .1);
assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../scripts/patches/night-shore.mjs', import.meta.url), 'utf8')));

console.log(`[PASS] night shore: foam line in the waterline band (peak ${peak.toFixed(2)}), none on dry sand or open sea; by day no emissive added; at night foam glow ${fg.toFixed(3)} and a fresnel sea sheen ${lo.toFixed(3)} -> ${hi.toFixed(3)} (capped), added after the water emissive cut; water roughness 0.18 at night for the moon glitter path`);
process.exit(0);
