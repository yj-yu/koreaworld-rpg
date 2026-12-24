// Rain on the pavement: paving blocks carry a film of water (darker faces, darker joints, a sheen), a lit shop front is
// mirrored in the wet paving before it at night without a second loop, and standing water at night shows the dark street,
// not the sky glow.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const dir = 'data/shaders/streamer-shaders/';
const common = read(dir + 'road.0.1.glsl'), color = read(dir + 'road.1.1.glsl'), emit = read(dir + 'road.4.1.glsl'), film = read(dir + 'road.5.1.glsl');
const terrain = read(dir + 'terrain.0.glsl'), patch = read('scripts/patches/shop-spill.mjs');
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// 1. Water on the blocks: a film over the face, more in pooled spots and in the joints, never more than full cover.
const w = color.match(/if\(isWalk>\.5\)rdWater=max\(rdWater,wetHere\*\(1\.-rdSn\)\*\((\.\d+)\+(\.\d+)\*rdPud\+(\.\d+)\*clamp\(-(\d+)\.\*walkHeight,0\.,1\.\)\)\*\(1\.-S\(\.14,\.65,rdFw\)\)\);/);
assert.ok(w, 'paving water line');
const [face, pooled, joint, gain] = w.slice(1).map(Number);
assert.ok(face >= .3 && face <= .55, `film on the face ${face}`);
assert.ok(joint >= .15 && face + pooled + joint <= 1.0001, 'joints hold more, cover stays within one');
assert.ok(color.indexOf(w[0]) > color.indexOf('rdWater=wetHere*rdAsp') && color.indexOf(w[0]) < color.indexOf('rainSlope('), 'set before the rain rings and the darkening read it');
assert.ok(!/texture|for\(/.test(w[0]), 'no texture fetch, no loop');
const jointDepth = +color.match(/walkHeight=-(\.\d+)\*slab\.y;/)[1];
assert.ok(gain * jointDepth > .9, 'a full joint counts as a full joint');

// 2. Wet block against dry by day: clearly darker (a little under half of dry on the face), joints darker still, never black.
const [aFilm] = color.match(/mix\(1\.,mix\((\.\d+),(\.\d+),rdPud\),rdWet\*rdAsp/).slice(1).map(Number);
const walkAsp = +color.match(/rdRough=\.84-\.11\*walkSeal;\s*rdAsp=(\.\d+);/)[1];
const walkFilm = +emit.match(/if\(isWalk>\.5\)diffuseColor\.rgb\*=1\.-uWet\*\(1\.-rdSn\)\*mix\((\.\d+),/)[1];
const under = +color.match(/diffuseColor\.rgb\*=1\.-(\.\d+)\*rdWater;/)[1];
const jd = emit.match(/if\(isWalk>\.5\)diffuseColor\.rgb\*=\(1\.-wetHere\*\(1\.-rdSn\)\*\((\.\d+)\+(\.\d+)\*\(mac-\.5\)\)\)\*\(1\.-(\.\d+)\*wetHere\*\(1\.-rdSn\)\*clamp\(-(\d+)\.\*walkHeight,0\.,1\.\)\);/);
assert.ok(jd && +jd[4] === gain, 'soaked block and joint darkening, same joint mask as the water');
const [soak, spread, jointDark] = jd.slice(1, 4).map(Number);
const base = (1 - (1 - aFilm) * walkAsp) * (1 - walkFilm);
const wetFace = base * (1 - under * face) * (1 - soak);
const wetJoint = base * (1 - under * (face + joint)) * (1 - soak) * (1 - jointDark);
assert.ok(wetFace > .38 && wetFace < .55, `wet block face ${wetFace.toFixed(2)} of dry`);
assert.ok(wetJoint < wetFace * .86 && wetJoint > .25, `wet joint ${wetJoint.toFixed(2)} of dry`);
assert.ok(spread > 0 && soak - spread / 2 > .05 && base * (1 - under * face) * (1 - soak - spread / 2) > .33, 'blocks differ, none dry, none black');

// 3. Standing water at night: a low reflected ray shows the dark street, a steep one the sky; by day nothing changes.
const n = film.match(/vec3 ref=sky\*mix\(\.16,1\.,facade\)\*\(\.93\+\.19\*stGrain\)\*\(1\.-(\.\d+)\*uNight\*\(1\.-S\((\.\d+),(\.\d+),ray\.y\)\)\);/);
assert.ok(n, 'night sky probe is dimmed toward the horizon');
const sky = (night, y) => 1 - +n[1] * night * (1 - S(+n[2], +n[3], y));
assert.equal(sky(0, .035), 1, 'day unchanged');
assert.ok(sky(1, .035) <= .4 && sky(1, .035) >= .2, `night horizon keeps ${sky(1, .035).toFixed(2)} of the probe`);
assert.equal(sky(1, .9), 1, 'looking straight down still mirrors the sky');
// The 8 step ray loop stays on the carriageway; paving uses the term inside shopContact.
assert.match(film, /if\(uNight>\.2&&rdWater>\.15&&isWalk<\.5&&uShopEdge\[0\]\.w>0\.\)\{/, 'no wetShop loop over paving');

// 4. The mirrored shop front: same text on road, ground and in the generator, one loop, no texture.
const body = t => { const i = t.indexOf('void shopContact('); return t.slice(i, t.indexOf('/* /shop spill */', i)); };
const road = body(common);
assert.equal(road, body(terrain), 'road and ground share the function');
const strip = t => t.replace(/^ +/gm, '');
for (const line of ['float t=d/max(.04,-dot(eye.xz,b.xy)),sh=dy-eye.y*t,sx=s+dot(eye.xz,vec2(-b.y,b.x))*t;', 'if(abs(sx)<a.w&&sh<4.8){', '*smoothstep(0.,1.+.3*abs(sx-s),a.w-abs(sx));', 'if(reach>.1&&d>.02&&d<1.+reach){'])
  for (const t of [road, strip(patch)]) assert.ok(t.includes(line), line);
assert.equal((road.match(/for\(/g) || []).length, 1, 'no second loop');
assert.ok(!/texture/.test(road), 'no texture fetch');
// A lit bay beside a dark one: the smear fades toward the bay edge instead of ending in a ruled line.
const pn = road.match(/float pane=\((\.\d+)\+(\.\d+)\*\(1\.-smoothstep\((\.\d+),\.5,abs\(fract\(bay\)-\.5\)\)\)\)/);
assert.ok(pn && +pn[1] <= .2 && Math.abs(+pn[1] + +pn[2] - 1) < 1e-9 && +pn[3] <= .2, 'soft column per bay');
assert.match(road, /reach=uNight>\.24\?(\d+)\.\*uWet:0\./, 'only at night and only when wet');
// Geometry against an independent mirror: camera mirrored below the ground, straight line through the ground point to the front.
// Front plane x = 0 facing +x, ground y = 0, tangent +z.
const mirror = (cam, p) => {
  const eye = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], d = p[0], s = p[2], dy = 0;
  const t = d / Math.max(.04, -eye[0]), sh = dy - eye[1] * t, sx = s + eye[2] * t;      // the shader line
  const m = [cam[0], -cam[1], cam[2]], k = (0 - m[0]) / (p[0] - m[0]);                  // image camera to the plane
  return { sh, sx, y: m[1] + (p[1] - m[1]) * k, z: m[2] + (p[2] - m[2]) * k };
};
for (const [cam, p] of [[[3, 1.6, -10], [1, 0, 0]], [[6, 1.6, 2], [2.5, 0, -1]], [[9, 1.7, -30], [4, 0, -12]]]) {
  const r = mirror(cam, p);
  assert.ok(Math.abs(r.sh - r.y) < 1e-9 && Math.abs(r.sx - r.z) < 1e-9, 'height and place on the front match the mirror image');
}
// Seen along the pavement the smear lies between the viewer and the front and ends where the ray passes over the shop.
assert.ok(mirror([3, 1.6, -10], [1, 0, 0]).sh < 2.3 && mirror([3, 1.6, -10], [2.6, 0, 0]).sh > 4.8, 'near the front: window; far out: above the shop');
// Strength grows toward grazing (Schlick): weak underfoot, strong ten metres ahead.
const g = road.match(/glow\+=wet\*\(weight\*uWet\*smoothstep\(\.24,\.88,uNight\)\*\((\.\d+)\+(\.\d+)\*graze\*graze\*graze\*graze\*graze\)\);/);
assert.ok(g, 'mirror term is added apart from the diffuse spill, scaled by wetness and night');
const fres = (dist, eyeH = 1.6) => +g[1] + +g[2] * (1 - eyeH / Math.hypot(dist, eyeH)) ** 5;
assert.ok(fres(10) > 4 * fres(2) && fres(10) < .45, `mirror weight ${fres(2).toFixed(3)} at 2 m, ${fres(10).toFixed(3)} at 10 m`);
assert.ok(road.includes('glow=glow*shade+spill*(weight*smoothstep(.24,.88,uNight))*(.098+min(base*.96,vec3(.21)));'), 'dry spill untouched');

// 5. The built shader carries it.
const built = new URL('../public/data/streamer-shaders.json', import.meta.url);
if (fs.existsSync(built)) {
  const j = fs.readFileSync(built, 'utf8');
  assert.ok(j.includes('sx=s+dot(eye.xz,vec2(-b.y,b.x))*t') && j.includes('if(isWalk>.5)rdWater=max(rdWater,'), 'run node scripts/shaders.mjs');
}
for (const c of ['\u2014', '\u2013', '\u00b7']) for (const t of [common, color, emit, film, terrain, patch]) assert.ok(!t.includes(c));
console.log(`[PASS] wet paving block ${wetFace.toFixed(2)} of dry, joints ${wetJoint.toFixed(2)}; shop front mirrored in wet paving (weight ${fres(2).toFixed(3)} at 2 m, ${fres(10).toFixed(3)} at 10 m), one loop; night water keeps ${sky(1, .035).toFixed(2)} of the sky probe at the horizon`);
