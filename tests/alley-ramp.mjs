// Steep alleys (hillside golmok) are concrete stamped with anti-slip rings, flat alleys and every wider road stay asphalt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { alleyNormals } from '../public/structs/pavement.js';
import { build } from '../scripts/shaders.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const dir = 'data/shaders/streamer-shaders/';
const sources = new Map(fs.readdirSync(new URL('../' + dir, import.meta.url)).map(f => [f, read(dir + f)]));
const frag = JSON.parse(build(sources)).road.find(([hook]) => hook === 'color_fragment')[1];

// Alleys (class 5 and below, or under 5 m) are the plain road of the shader: detail code 0, no lane paint (src/chunk-worker.js rCode).
assert.match(read('src/chunk-worker.js'), /const rCode = c <= 4 && w >= 5 \?/, 'alleys still carry detail code 0');
const block = frag.match(/\nif\(abs\(rdDet\)<\.005\)\{\n([\s\S]*?)\n\}\n(?=rdAsp=\.7;)/);
assert.ok(block, 'the ramp has its own block in the plain road branch');
const [, body] = block;
assert.doesNotMatch(body, /\b(texture\w*|surfaceRead|for|while|discard)\b/, 'no texture read, loop or cut');
assert.ok(frag.indexOf(block[0]) > frag.indexOf('diffuseColor.rgb=vColor.rgb*.68;') && frag.indexOf(block[0]) < frag.indexOf('rdSn=(.75+.25*mac)*(rdDet>.005'), 'inside the plain road branch, before its snow');
for (const m of frag.matchAll(/\\\n\/\/[^\n]*/g)) assert.fail('comment after a continued line: ' + m[0].slice(0, 60));

// The same GLSL, run as written (scalar lines).
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const line = re => { const m = body.match(re); assert.ok(m, 'line ' + re); return m[1]; };
const js = code => code.replace(/\b(abs|max|min)\(/g, 'Math.$1(');

// Use the normal actually produced by the worker. Crossfall varies
// independently of longitudinal grade, including opposite slopes at
// the two edges of the same piece of street.
assert.ok(body.includes('vec3 fn=vR01N;'));
const rampSrc = line(/float ramp=([^;]+);/);
const blend = new Function('S', 'length', 'fn', 'vR01W', 'cameraPosition',
  'return ' + js(rampSrc.replace('vR01W-cameraPosition', '[vR01W]')));
function ramp(g, far = 30, crossfall = [0,0,0], turn = false, detail = 0) {
  const road = {pos:[], norm:[], uv:[], detail:[]};
  for (let i=0;i<3;i++) for (const side of [1,-1]) {
    const x=side*2, z=i*4, y=z*g+x*crossfall[i];
    road.pos.push(...(turn ? [z,y,-x] : [x,y,z]));
    road.norm.push(0,1,0);
    road.uv.push(x/5,z/5);
    road.detail.push(detail);
  }
  alleyNormals(road,[0,6,.09]);
  const values = [];
  for (let i=0;i<road.norm.length;i+=3) {
    const [x,y,z] = road.norm.slice(i,i+3);
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<1e-6 && y>0);
    values.push(blend(S, v=>Math.hypot(...v), {xz:[x,z], y}, far, 0));
  }
  assert.ok(values.every(v=>Math.abs(v-values[0])<1e-6), 'consistent finish over both triangles');
  return values[0];
}
for (const turn of [false,true]) {
  const bank = [-.21,.20,.17];
  assert.equal(ramp(.04,30,bank,turn), 0, 'Seoul Station pickup lane');
  assert.equal(ramp(-.18,30,bank,turn), 1, 'downhill alley');
  assert.ok(Math.abs(ramp(.125,30,bank,turn)-.5)<1e-6);
  assert.equal(ramp(.19,30,bank,turn,1), 0, 'sidewalk unaffected');
}
assert.equal(ramp(0), 0, 'a level alley stays asphalt');
assert.equal(ramp(.08), 0, 'an ordinary slope (8 %) stays asphalt');
assert.ok(ramp(.125) > .2 && ramp(.125) < .8, 'changes over between 11 and 14 %');
assert.equal(ramp(.14), 1, 'concrete from 14 %');
assert.equal(ramp(.25), 1, 'and on the steepest lanes');
assert.ok(body.includes('if(ramp>.001){'), 'flat roads skip the pattern');
// Beyond the near tiles (900 m) wider roads are drawn by this branch too: no concrete there.
assert.equal(ramp(.2, 600), 1, 'whole inside 600 m');
assert.equal(ramp(.2, 850), 0, 'gone before the mid tiles');

// Rings: 9 cm across in a 12.5 cm cell, a groove about 1.2 cm wide, every other row shifted by half.
const cells = +line(/vec2 rp=vec2\(vRdUv\.x\*5\.,mod\(vRdUv\.y\*5\.,4096\.\)\)\*([\d.]+);/), radius = +line(/rd=abs\(length\(fract\(rp\)-\.5\)-([\d.]+)\)/);
assert.ok(Math.abs(1 / cells - .125) < 1e-9 && Math.abs(2 * radius / cells - .09) < 1e-9, 'ring 9 cm, pitch 12.5 cm');
assert.ok(body.includes('rp.x+=.5*mod(floor(rp.y),2.);'), 'rows offset by half a ring');
const ringSrc = line(/float ring=([^;]+);/);
const ring = (rd, rf) => new Function('S', 'mix', 'rd', 'rf', `return ${js(ringSrc)};`)(S, mix, rd, rf);
assert.ok(ring(0, .01) > .99 && ring(.1, .01) < .01, 'a sharp groove up close');
const half = [...Array(200)].map((_, i) => i / 2000).find(d => ring(d, .001) < .5);
assert.ok(Math.abs(2 * half / cells - .0125) < .002, 'groove about 1.2 cm wide');
// Far away the pattern must not flicker or change the tone: the flat share equals the mean of the sharp rings over one cell.
let sum = 0; const N = 400;
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) sum += ring(Math.abs(Math.hypot((i + .5) / N - .5, (j + .5) / N - .5) - radius), .001);
const mean = sum / N / N, far = ring(.2, 1);
assert.ok(Math.abs(far - ring(0, 1)) < 1e-9, 'beyond a pixel per ring every point has the same shade');
assert.ok(Math.abs(mean - far) < .03, `far shade ${far} equals the mean ring cover ${mean.toFixed(3)}`);

// Concrete is paler than the asphalt it replaces and within the sourced reflectance of aged concrete, darker than line paint.
const tone = body.match(/vec3 conc=vec3\(([\d.]+),([\d.]+),([\d.]+)\)/).slice(1).map(Number);
assert.ok(tone.every(c => c >= .2 && c <= .33), 'aged concrete reflects .20 to .30 (a little more where wheels polish it)');
assert.ok(tone[0] >= tone[1] && tone[1] >= tone[2], 'warm grey, not blue');
assert.ok(body.includes('diffuseColor.rgb=mix(diffuseColor.rgb,conc,ramp);') && body.includes('stRoad*=1.-ramp;'), 'asphalt grain and oil leave with the asphalt');
assert.match(frag, /Estimates \(추정\)[^\n]*no survey of alley surfacing/, 'flagged as an estimate');

// The shader cache key moved with the shader.
const key = read('src/seoul-boot.js').match(/streamer-shaders\.json'\) \+ '\?paint=(\d+)'/)[1];
assert.ok(read('tests/regress-seoul-data.mjs').includes(`streamer-shaders.json?paint=${key}`) && +key >= 20, 'cache key bumped in both places');
console.log(`[PASS] alley ramp: concrete with 9 cm rings from an 11 to 14 % grade on alleys, mean ring shade ${mean.toFixed(3)} kept far away`);
