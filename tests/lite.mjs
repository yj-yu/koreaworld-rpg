// The lowest preset (public/lib/lite.js): pixel cap, shader text, which chips open on it, and the way in and out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ratio, slim, oldName, reopen, begin, PIXELS, LEAST } from '../public/lib/lite.js';
import { weakName } from '../public/lib/weak-chip.js';
import { frameGuard } from '../public/lib/frame-guard.js';

for (const [w, h, d] of [[1366, 768, 1], [1920, 1080, 1], [3840, 2160, 2]]) {
  const r = ratio(w, h, d), px = w * r * h * r;
  assert.ok(px <= PIXELS * 1.001 && px > PIXELS * .98, `${w} x ${h}: ${px | 0} pixels`);
}
assert.equal(ratio(640, 360, 1), .85, 'a small window is no sharper than Low');
assert.ok(LEAST < PIXELS / 2);

const road = ['road.0.1', 'road.1.1', 'terrain.0', 'terrain.1'].map(n => fs.readFileSync(new URL(`../data/shaders/streamer-shaders/${n}.glsl`, import.meta.url), 'utf8')).join('\n');
const out = slim(road);
assert.match(road, /float trN\(vec2 p\)\{/, 'the smooth noise is still written the way slim knows it');
assert.match(out, /float trN\(vec2 p\)\{return \.5;/);
assert.doesNotMatch(out, /float trH\([^)]*\)\{return \.5/, 'the plain hash stays');
assert.doesNotMatch(out, /uniform[^;]*\b(uTrace|uStreetWear|uSnowAge)\b/);
assert.match(out, /const float uStreetWear=0\.;/);
assert.match(out, /uniform float uRoadAge;/, 'aged asphalt keeps its paler tone');
assert.match(out, /RoadAge roadAge\([^)]*\)\{return RoadAge\(1\./);
assert.match(out, /float paintLoss\([^)]*\)\{return 0\.;/);
// Every wall rule still finds its place exactly once: a renamed variable would quietly bring the cost back.
const glsl = n => fs.readFileSync(new URL(`../data/shaders/streamer-shaders/${n}.glsl`, import.meta.url), 'utf8');
const wall = glsl('wall.0.1') + '\n' + glsl('wall.1.1'), thin = slim(wall), count = (t, w) => t.split(w).length - 1;
for (const mark of ['vec3 N){return N;', 'vec4 cov){vec2 lk=', 'if(false){', 'stRelief=0.;if(wD>.5)diffuseColor.rgb=', 'for(int q=0;q<0;q++){'])
  assert.deepEqual([count(wall, mark), count(thin, mark)], [0, 1], mark);
assert.match(thin, /const float uExterior=0\.;/);
// Flat noise is always at its mean, where cracks are drawn: none of them may be left on.
for (const t of [out, thin]) assert.doesNotMatch(t, /abs\(trN\(/);
assert.equal(slim('x=abs(trN(f(a,b)+c(1.))-.5)+abs(trN(p)-.3);'), 'x=.5+abs(trN(p)-.3);');
const mixed = slim('uniform float uNight,uTrace,uWet;\nuniform highp float uTurf;\nuniform vec2 uTraceSize;');
assert.equal(mixed, 'uniform float uNight,uWet;const float uTrace=0.;\nconst float uTurf=0.;\nuniform vec2 uTraceSize;');
const other = 'uniform float opacity;void main(){}';
assert.equal(slim(other), other);

const name = n => `ANGLE (Intel, Intel(R) ${n} (0x0166) Direct3D11 vs_5_0 ps_5_0, D3D11)`;
for (const n of ['HD Graphics', 'HD Graphics 3000', 'HD Graphics 4000', 'HD Graphics 4600', 'HD Graphics 5500', 'HD Graphics 500', 'HD Graphics Family']) assert.ok(oldName(name(n)), n);
for (const n of ['HD Graphics 520', 'HD Graphics 630', 'UHD Graphics', 'UHD Graphics 770', 'Iris(R) Xe Graphics', 'Arc(TM) A770']) assert.ok(!oldName(name(n)), n);
assert.ok(weakName(name('UHD Graphics 770')) && !oldName('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060)'));

for (const n of ['HD Graphics, or similar', 'HD Graphics 400, or similar']) assert.ok(!oldName(`Intel(R) ${n}`), 'Firefox hides newer chips behind this name');

// In: the preset is kept, the place too, and the trial renderer's choice is put aside. Out: it comes back.
const store = o => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });
const W = { localStorage: store({ 'seoulworld.ui.v1': '{"q":"high","sens":2}', 'seoulworld-rpg.graphics.v1': '"new"' }), sessionStorage: store({}), __koopRenderer: {},
  __game: { worldFrames: 9, st: { pos: { x: 5, z: -7 }, yaw: 1, camYaw: 2, camPitch: 3 } }, location: { search: '?tier=low&lang=en', hash: '', pathname: '/webgpu.html', assign(u) { this.to = u; } } };
assert.ok(reopen('lite', W));
let ui = JSON.parse(W.localStorage.getItem('seoulworld.ui.v1'));
assert.deepEqual([ui.q, ui.sens, W.localStorage.getItem('seoulworld-rpg.graphics.v1'), W.location.to], ['lite', 2, '"old"', './?lang=en']);
assert.deepEqual([JSON.parse(W.sessionStorage.getItem('seoulworld-rpg.back.v1')).x, JSON.parse(W.sessionStorage.getItem('seoulworld-rpg.back.v1')).why], [5, 'lite']);
W.__koopRenderer = undefined; W.location.pathname = '/'; W.location.search = '?lite=1';
assert.ok(reopen('', W)); ui = JSON.parse(W.localStorage.getItem('seoulworld.ui.v1'));
assert.deepEqual([ui.q, 'wish' in ui, W.localStorage.getItem('seoulworld-rpg.graphics.v1'), W.location.to], ['', false, '"new"', '/']);
// Before play there is no place yet: the one this page was opened with goes on. An older wish is not overwritten.
Object.assign(W, { __game: undefined, __koopResume: { lat: 37.5, lon: 127 }, __koopBack: { x: 1, z: 2, why: 'new' }, sessionStorage: store({}) });
W.localStorage.setItem('seoulworld.ui.v1', '{"q":"","wish":"\\"new\\""}'); W.localStorage.setItem('seoulworld-rpg.graphics.v1', '"old"');
assert.ok(reopen('lite', W)); ui = JSON.parse(W.localStorage.getItem('seoulworld.ui.v1'));
assert.deepEqual([ui.wish, ui.lited, JSON.parse(W.sessionStorage.getItem('koop.resume')).lat, JSON.parse(W.sessionStorage.getItem('seoulworld-rpg.back.v1')).why], ['"new"', 1, 37.5, 'lite']);
W.localStorage.setItem = () => { throw Error('full'); };
assert.equal(reopen('lite', W), false, 'a browser that keeps nothing does not open the page again and again');

// An old chip opens in it once by itself, not when its owner chose something, not again, and not in tests.
const chip = n => ({ isWebGLRenderer: true, r: 1, getPixelRatio() { return this.r; }, setPixelRatio(v) { this.r = v; }, getContext: () => ({ getExtension: () => null, getParameter: () => name(n), shaderSource() {} }) });
const visit = (saved, n = 'HD Graphics 4000', nav = {}) => { const w = { localStorage: store({ 'seoulworld.ui.v1': saved }), sessionStorage: store({}), navigator: nav, location: { search: '', hash: '', pathname: '/', assign(u) { this.to = u; } } }; begin(chip(n), w); return w.location.to; };
assert.deepEqual([visit('{}'), visit('{"q":"low"}'), visit('{"lited":2,"q":""}'), visit('{}', 'UHD Graphics 770'), visit('{}', undefined, { webdriver: true })], ['/', undefined, undefined, undefined, undefined]);
// A software renderer is a reason to choose the lowest preset only in the installed game.
{
  const key = 'seoulworld.ui.v1', page = { __koopApp: 'desktop', localStorage: store({}), sessionStorage: store({}), navigator: {},
    location: { search: '?lang=ko', hash: '', pathname: '/', assign(url) { this.to = url; } } };
  const soft = { gpuName: 'ANGLE (Google, SwiftShader Device)', getContext() { throw Error('chip already known'); } };
  assert.equal(begin(soft, { ...page, __koopApp: undefined }), undefined);
  assert.equal(begin({ gpuName: 'ANGLE (NVIDIA, GeForce RTX 4060)' }, page), undefined);
  assert.equal(begin(soft, { ...page, location: { search: '?lite=0' } }), undefined);
  for (const q of ['low', 'high', 'cinematic']) {
    page.localStorage.setItem(key, JSON.stringify({ q }));
    assert.equal(begin(soft, page), undefined);
  }
  page.localStorage.setItem(key, '{"sens":2}');
  begin(soft, page);
  assert.equal(page.location.to, '/?lang=ko');
  const { q, lited, sens } = JSON.parse(page.localStorage.getItem(key));
  assert.deepEqual([q, lited, sens], ['lite', 1, 2]);
  assert.equal(begin(soft, page), undefined, 'no second restart');
  page.localStorage.setItem(key, '{"q":"","lited":2}');
  assert.equal(begin(soft, page), undefined, 'a player can switch back to automatic');
}
const small = chip('HD Graphics'), V = { __koopLite: 1, innerWidth: 1366, innerHeight: 768, devicePixelRatio: 1 };
begin(small, V); const full = small.r; small.r *= .8; V.innerWidth = 683; V.__koopLite.refit();
assert.ok(full === ratio(1366, 768, 1) && Math.abs(small.r - ratio(683, 768, 1) * .8) < 1e-9, 'a new window size keeps the lowered resolution');

// The guard may go on to the sixth resolution step although play is not far behind.
let steps = 0; const g = frameGuard({ aim: 28, deep: true, actions: { dpr: () => { steps++; return () => {}; } } });
for (let i = 0; i < 60; i++) g.sample(20, 5);
assert.equal(steps, 6);
console.log('lite: ok');
