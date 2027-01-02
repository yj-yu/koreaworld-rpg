// Snow weather view (scripts/patches/snow-view.mjs applied to public/data/streamer-shaders.json, gpu-a shots-1214-g):
// 1. skyFrag: under strong overcast by day the sky luminance is lifted to at least the overcast grey, so cloud gaps no longer show a
//    dark navy clear sky (the "ink stain"); light overcast and night unchanged.
// 2. road[1][1] snow masks: gutter gap at the kerb, lane paint mostly clear, tyre tracks on local roads, kerb stones and tactile strip
//    swept on the pavement, kerb top half covered.
// The new statements are scalar GLSL, evaluated here as JS from the shader's own text (float -> let, abs -> Math.abs, S = smoothstep).
// A browser compile and the look are checked by the gpu-a A/B (not here).
// Run: node tests/snow-view.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const J = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
const sky = J.skyFrag, road = J.road[1][1];
const once = (s, a, m) => assert.equal(s.split(a).length - 1, 1, m + ': ' + a);
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, l, h) => Math.min(h, Math.max(l, x)), abs = Math.abs, max = Math.max, min = Math.min, smoothstep = S;
// run a statement list from the shader with the given inputs; returns the named outputs
const run = (code, env, outs) => {
  const js = code.replace(/\bfloat\s+/g, 'let ').replace(/(\d)\.(?!\d)/g, '$1.0');
  const keys = Object.keys(env);
  return new Function('S', 'clamp', 'abs', 'max', 'min', 'smoothstep', ...keys, `${js};return {${outs.join(',')}};`)(S, clamp, abs, max, min, smoothstep, ...keys.map(k => env[k]));
};
const stmt = (s, start, end) => { const a = s.indexOf(start); assert.ok(a >= 0, 'found ' + start); const b = s.indexOf(end, a); assert.ok(b > a); return s.slice(a, b); };

// 1. sky
const oLs = stmt(sky, 'float oL=', ';gl_FragColor');
once(sky, 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(oL)*vec3(.97,1.,1.04),uOvc*.85);}', 'sky mix uses oL');
const lum = (l, ovc, sunY) => run(oLs.replace('dot(gl_FragColor.rgb,vec3(.3,.59,.11))', 'L'), { L: l, uOvc: ovc, vSunDirection: { y: sunY } }, ['oL']).oL;
const gap = .042, cloud = 1.3; // linear luminance of a clear-sky gap and of cloud under snow, noon 29 degree sun (JS port of three Sky.js)
assert.ok(lum(gap, .95, .485) > .9, 'snow, day: gap lifted to overcast grey ' + lum(gap, .95, .485));
assert.equal(lum(cloud, .95, .485), cloud, 'brighter cloud kept');
assert.equal(lum(gap, .2, .485), gap, 'light overcast unchanged');
assert.equal(lum(gap, .95, -.14), gap, 'night (sun below) unchanged');
assert.equal(lum(gap, 0, .485), gap, 'clear weather unchanged');

// 2. road snow masks (uSnow 1; rdSn is how much snow the traffic leaves, before the noise breaks its rim)
const car = stmt(road, 'float edge=S(hw-1.35,hw-.55,absA)', 'rdRough=mix(rdRough,.77');
const carText = car.slice(0, car.indexOf('rdGrime=')).replace('if(uSnow>.001){', '').replace(/\\\n/g, '\n');
const cv = (absA, o = {}) => run(carText, { hw: 5, absA, uSnowAge: o.age ?? 0, al: 100, isRbt: 0, jDist: o.jDist ?? 18, vR01L: { xz: 0 }, laidOver: () => .5, wt: o.wt ?? 0, rdAx: .02, boxW: 0, laneU: o.laneU ?? .5, rdSn: 0,
  vec2: x => x, trN: () => o.noise ?? .5, mod: (a, b) => a - b * Math.floor(a / b), mix: (a, b, t) => a + (b - a) * t }, ['rdSn']).rdSn;
assert.ok(cv(4.9) < .15, 'gutter 0.1 m from the kerb runs with melt water ' + cv(4.9));
assert.ok(cv(4.4) > .9, 'snow band 0.6 m from the kerb ' + cv(4.4));
assert.ok(cv(1, { wt: 1 }) < .35, 'tyre track pressed away ' + cv(1, { wt: 1 }));
for (const noise of [0, .5, 1]) assert.ok(cv(1, { laneU: 0, noise }) > cv(1, { wt: 1, noise }) + .05, 'more snow on the lane line than in the track');
assert.ok(cv(1, { laneU: 0 }) > cv(1, { laneU: .5 }), 'snow holds longest on the lane line');
for (const absA of [4.9, 4.4, 1]) assert.equal(cv(absA, { age: 1 }), 0, 'old snow is cleared from the whole carriageway');
// where wheels turn on the junction, asphalt and paint share one cover (laidOver)
for (const wt of [0, 1]) assert.ok(Math.abs(cv(1, { wt, jDist: 2 }) - .5) < 1e-9, 'junction asphalt follows laidOver');
assert.match(road, /if\(paint\)rdSn=max\(rdSn,[^;]*laidOver\(vR01L\.xz\)\)\*\(1\.-uSnowAge\)\);/);
const gone = (rdSn, grit = 0, crumb = .5, near = 1, rdClear = 0) => { const m = /if\(paint&&(.+)\)discard;/.exec(road); return !!new Function('rdClear', 'rdSn', 'grit', 'crumb', 'near', 'mix', 'return ' + m[1])(rdClear, rdSn, grit, crumb, near, (a, b, t) => a + (b - a) * t); };
assert.ok(gone(.3, 0, .5, 0) && !gone(.3) && !gone(0, 0, .5, 0), 'far away, paint gives way sooner, so no hard scraps of it lie on the snow');
assert.ok(!gone(0, .45, .9, 0, 1), 'paint shows through on cleared asphalt');
assert.ok(gone(1) && !gone(0), 'covered paint gives way to the snow on the asphalt, bare paint stays');
assert.ok(gone(1, -.25, .1), 'deep snow covers paint, coarse grain or not');
assert.notEqual(gone(.45, .1), gone(.45, -.1), 'the rim of paint breaks into grains');
const jn = stmt(road, 'rdSn=S(hw-1.35,hw-.55,abs(ac))', ';}');
const jv = ac => run(jn, { hw: 5, ac, rdSn: 0 }, ['rdSn']).rdSn;
assert.ok(jv(4.9) < .01 && jv(4.4) > .9 && jv(2) === 0, 'junction marks: gutter gap, band, centre clear');
// Snow has no colour of its own at night: the lamps give it theirs, on the road and on the ground beside it.
for (const [name, text] of [['road', road], ['terrain', J.terrain.flat().find(s => String(s).includes('#define WSN')) || '']]) {
  const all = [...(name === 'road' ? JSON.stringify(J.road) : text).matchAll(/mix\(vec3\(1\.\),vec3\(([.\d]+),([.\d]+),([.\d]+)\),uNight\)/g)].map(m => m.slice(1).map(Number));
  assert.ok(all.length, name + ' dims snow at night');
  for (const c of all) assert.ok(Math.max(...c) - Math.min(...c) < .03 && c[0] >= .55, name + ': grey and bright enough ' + c);
}
// A road dries in patches, but fully wet and fully dry ground stay as they were.
for (const [name, part, noise] of [['road', road, 'mac'], ['terrain', J.terrain.flat().find(s => String(s).includes('float wetHere=')) || '', 'tCn']]) {
  const text = /float wetHere=(.+?);/.exec(part)?.[1]; assert.ok(text, name + ' dries in patches');
  const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const at = (uWet, n, rdWt = 0) => new Function('S', 'clamp', 'uWet', noise, 'rdWt', 'return ' + text)(S, (x, a, b) => Math.min(b, Math.max(a, x)), uWet, n, rdWt);
  for (const n of [0, .5, 1]) { assert.equal(at(0, n, 1), 0, name + ': dry stays dry'); assert.ok(at(1, n, 1) > .999, name + ': rain wets everything'); }
  assert.ok(at(.5, .7) > .9 && at(.5, .3) < .1, name + ': halfway, some is wet and some is dry');
}
// Nighttime junction and median paint uses the same local ambient light as
// the carriageway. Water weakens the return.
const night = Object.fromEntries(J.road).emissivemap_fragment;
const fill = stmt(night, 'float rdFill=', 'rdSpill+=');
assert.match(night, /if\(uNight>\.3\)\{[^}]*float rdFill=[^}]*rdSpill\+=[^;]*\*rdFill;/);
const paintFill = (rdDet, rdWet, rdSn) => run(fill, {
  rdDet, rdWet, rdSn, mix: (a,b,t) => a+(b-a)*t,
}, ['rdFill']).rdFill;
for (const det of [2,3,4,5]) {
  const dry = paintFill(det,0,0), wet = paintFill(det,1,0);
  assert.ok(wet > 0 && wet < dry && dry < 1);
  // snow over the paint takes the same lamp light as the snow beside it
  assert.ok(paintFill(det,1,1) > .5 * wet && paintFill(det,1,1) < wet);
}
for (const det of [-2,-1,0,1,6]) assert.equal(paintFill(det,0,0), 0);
assert.equal(paintFill(16,1,0), 1);
const loc = stmt(road, 'float rdCx=', ';float sz=');
const lv = (d, det = 0, mac = .5) => run(loc, { vRdUv: { x: d * .2 }, mac, rdDet: det, rdSn: 0, rdFy: 0, rdFz: 0, rdGrime: 0 }, ['rdSn']).rdSn;
assert.ok(lv(.85) < .15, 'local road tyre track ' + lv(.85));
assert.ok(lv(0) > .35 && lv(0) < .6, 'trodden centre between the tracks ' + lv(0));
assert.ok(lv(3) > .74, 'white towards the edge ' + lv(3));
assert.ok(lv(.85, .02) >= .75, 'paths (det above 0.005) keep full cover');
// the rims of those tracks wander (rdFy) and grey slush lies beside them, on such lanes and in snow only
const gr = (d, det = 0, fy = 0) => run(loc, { vRdUv: { x: d * .2 }, mac: .5, rdDet: det, rdSn: 0, rdFy: fy, rdFz: 0, rdGrime: 0 }, ['rdGrime']).rdGrime;
assert.ok(gr(.85) > .75 && gr(1.3) > .3 && gr(1.3) < .7 && gr(1.9) === 0 && gr(.85, .02) === 0, 'slush beside a track ' + gr(1.3));
const wide = (d, fy, fz = 0) => run(loc, { vRdUv: { x: d * .2 }, mac: .5, rdDet: 0, rdSn: 0, rdFy: fy, rdFz: fz, rdGrime: 0 }, ['rdSn']).rdSn;
assert.ok(wide(.85, .15) === lv(.85) && wide(.85, -.15, -.13) === lv(.85) && wide(1.05, -.15, -.13) > lv(1.05) + .1, 'the middle of a track stays bare, its rims close in where it is narrow');
assert.ok(wide(1.2, .15) < lv(1.2) - .1 && wide(.5, .15) < lv(.5) - .1, 'a track swells to both sides, its middle stays where the wheels run');
assert.ok(road.includes('float rdFy=0.,rdFz=0.;\nif(uSnow>.001&&rdDet<=.005){rdFy='), 'nothing is looked up without snow or on marked roads');
const pav = stmt(road, 'rdSn=(.75+.25*mac)*(1.-.6*isEdge)', ';');
const pv = (isEdge, isTac) => run(pav, { mac: 1, isEdge, isTac, rdSn: 0 }, ['rdSn']).rdSn;
assert.ok(pv(1, 0) <= .4 + 1e-9 && pv(0, 1) <= .55 + 1e-9 && pv(0, 0) === 1, 'pavement: kerb stones and tactile strip swept, rest white');
const kb = stmt(road, 'rdSn=step(rdDet,-.875)*S(.55,.9,ny)*.5', ';}');
const ledge = rdDet => run(kb, { step:(a,b)=>Number(b>=a), rdDet, ny: 1, rdSn: 0 }, ['rdSn']).rdSn;
assert.equal(ledge(-1), .5, 'kerb top half covered');
assert.equal(ledge(-.75), 0, 'tunnel floor and lane paint stay bare');
// the slush darkening still follows the cleared part
once(road, 'float rdSl=uSnow*max(1.-abs(uSnowAge),0.)*rdAsp*(rdWt*.85+.25)*(1.-rdSn)', 'slush on the cleared part');
assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../scripts/patches/snow-view.mjs', import.meta.url), 'utf8')));

console.log(`[PASS] snow view: sky gap luminance ${gap} -> ${lum(gap, .95, .485).toFixed(2)} under snow by day (cloud ${cloud} kept, light overcast and night unchanged); road snow: kerb gutter clear (${cv(4.9, 0).toFixed(2)}), band ${cv(4.4, 0).toFixed(2)}, tyre track ${cv(1, { wt: 1 }).toFixed(2)}; local road tracks ${lv(.85).toFixed(2)}, centre ${lv(0).toFixed(2)}, edge ${lv(3).toFixed(2)}; pavement kerb stones ${pv(1, 0).toFixed(2)}; kerb top 0.5`);
process.exit(0);
