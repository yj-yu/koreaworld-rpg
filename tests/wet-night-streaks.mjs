// Rain at night: lights mirrored on the wet road are streaks that run toward the
// viewer (a column on screen under each light), not round patches fixed to the
// asphalt, and wet asphalt is as dark under the lamps as it is by day.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = read('data/shaders/streamer-shaders/road.4.1.glsl'), color = read('data/shaders/streamer-shaders/road.1.1.glsl');
const num = (re, text = src) => { const m = text.match(re); assert.ok(m, 'missing ' + re); return m.slice(1).map(Number); };

// 1. The lights sit at bearings from the eye, so a streak follows the viewer like a real reflection.
assert.match(src, /az=atan\(vd\.y,vd\.x\)\*\.159155/, 'bearing of the view ray');
assert.match(src, /el=clamp\(-rdV\.y\/rdL,0\.,1\.\)/, 'depression of the view ray');
const loop = src.slice(src.indexOf('for(int ly=0;ly<2;ly++)'), src.indexOf('nRef+=mix('));
assert.ok(loop.length > 200 && !/floor\(gv\)|r03\(wP\+off/.test(loop), 'no world grid of lights');
assert.ok(!/trH\([^)]*wP/.test(loop), 'which light is seen depends on the bearing only');
assert.ok((loop.match(/for\(/g) || []).length === 1 && !/texture/.test(loop), 'two passes, no texture fetch');

// 2. Shape on screen. A light at elevation b (sine) is spread sd up and down and sd*b sideways.
const [sdFilm, sdPool] = num(/sd=mix\((\.\d+),(\.\d+),rdPud\)/);
const [b0, bk, b1] = num(/b=ly==0\?(\.\d+)\/\(1\.-(\.\d+)\*h3\):(\.\d+)\/\(1\./);
const [src0, src1] = num(/w=sd\*b\+\(ly==0\?(\.\d+):(\.\d+)\)/);
const [n0, n1] = num(/nc=ly==0\?(\d+)\.:(\d+)\./);
assert.ok(sdPool < sdFilm && sdPool >= .05 && sdFilm <= .25, 'a puddle mirrors more sharply than a thin film');
for (const [base, own, cells] of [[b0, src0, n0], [b1, src1, n1]]) for (const sd of [sdFilm, sdPool]) for (let h = 0; h < 1; h += .05) {
  const b = base / (1 - bk * h), w = sd * b + own;
  if (b < .1) assert.ok(sd / w > 3, `far light ${b.toFixed(3)}: streak at least 3 times taller than wide`);
  assert.ok(sd / w > 1, 'never wider than tall');
  if (base === b1) assert.ok(b - sd < 0 && b + sd > .1, 'a low far light streaks from the horizon to within 16 m of a 1.6 m eye');
  if (h < .8) assert.ok(w < .25 * 2 * Math.PI / cells, 'fits its bearing cell');
}
// Width on screen stays above two pixels of a 720 px, 60 degree view, so the streak does not shimmer.
assert.ok(Math.min(src0, src1) * 2 > 2 * (Math.PI / 3 / 720), 'no sub-pixel streak');

// 3. Wet asphalt keeps its day darkness at night (same surface, same albedo).
const [film, pool, ease] = num(/mix\(1\.,mix\((\.\d+),(\.\d+),rdPud\),rdWet\*rdAsp\*\(1\.-(\.\d+)\*uNight\)\)/, color);
const [kFilm, kPool] = num(/diffuseColor\.rgb\*=1\.-uNight\*uWet\*rdAsp\*\(1\.-rdSn\)\*mix\((\.\d+),(\.\d+),rdPud\)/);
for (const [day, k] of [[film, kFilm], [pool, kPool]]) {
  const night = (1 - (1 - day) * (1 - ease)) * (1 - k);
  assert.ok(Math.abs(night - day) < .012, `night wet ${night.toFixed(3)} matches day ${day}`);
}
assert.ok(src.indexOf('diffuseColor.rgb*=1.-uNight*uWet') < src.indexOf('if(uNight>.3)'), 'darkened before the lamp wash reads the colour');

// 4. Paving blocks darken in rain too: wet porous concrete is about two thirds of dry, and never darker than wet asphalt's own ratio allows.
const [wFilm, wPool] = num(/if\(isWalk>\.5\)diffuseColor\.rgb\*=1\.-uWet\*\(1\.-rdSn\)\*mix\((\.\d+),(\.\d+),rdPud\)/);
const [walkAsp] = num(/rdRough=\.84-\.11\*walkSeal;\s*rdAsp=(\.\d+);/, color);
for (const [day, k] of [[film, wFilm], [pool, wPool]]) {
  const wet = (1 - (1 - day) * walkAsp) * (1 - k);
  assert.ok(wet > .5 && wet < .72, `wet paving block ${wet.toFixed(2)} of dry`);
}
assert.ok(wPool > wFilm, 'pooled water darkens more than a film');

// 5. The built shader carries the same block.
const built = new URL('../public/data/streamer-shaders.json', import.meta.url);
if (fs.existsSync(built)) assert.ok(JSON.stringify(JSON.parse(fs.readFileSync(built, 'utf8')).road).includes('az=atan(vd.y,vd.x)'), 'run node scripts/shaders.mjs');
for (const c of ['\u2014', '\u2013', '\u00b7']) assert.ok(!src.includes(c));
console.log('[PASS] wet night reflections are streaks toward the viewer, wet asphalt as dark at night as by day, wet paving darker than dry');
