// node tests/shader-build-size.mjs
// On Windows the graphics driver copies the body of a function to every place that calls it before it translates a shader, and the time grows
// with nearly the square of the length. The ground, the roads, the walls and the cars took 10 to 35 s each on a first visit. This test counts
// how long the shaders are once every call is written out, and proves that the shorter forms give the same numbers as the ones they replaced.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));
const S = load('streamer-shaders'), V = load('traffic-meta');

// 1. The words of a shader with every call written out. Both sides of an #if count.
function size(text) {
  const words = text.replace(/\/\*[^]*?\*\/|\/\/.*$/gm, ' ').replace(/^\s*#.*$/gm, ' ').match(/[A-Za-z_]\w*|[\d.]+(?:e[-+]?\d+)?|[^\s\w]/g) || [];
  const bodies = new Map(), main = [];
  let depth = 0, own = null, last = '', name = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!depth && w === '(' && /^\w+$/.test(last)) name = last;
    if (w === '{' && !depth++ && words[i - 1] === ')') { own = []; bodies.set(name, [...bodies.get(name) || [], own]); }
    (own || main).push(w);
    if (w === '}' && !--depth) own = null;
    last = w;
  }
  const done = new Map(), count = list => list.reduce((n, w, i) => n + (list[i + 1] === '(' && bodies.has(w) ? whole(w) : 1), 0);
  const whole = f => { if (!done.has(f)) { done.set(f, 0); done.set(f, Math.max(...bodies.get(f).map(count))); } return done.get(f); };
  return { main: count(main), of: whole, has: f => bodies.has(f) };
}
{
  const t = size('float a(float x){return x;}float b(float x){return a(x)+a(x);}/* a(1) */ v=b(1.)+a(2.);');
  assert.equal(t.of('a'), 5); assert.equal(t.of('b'), 1 + 1 + 2 * (5 + 3) + 1 + 1 + 1);
  assert.ok(t.has('b') && !t.has('v'));
}
const noise = [['ground', S.terrain[0], 'trN'], ['squares', S.ground[0], 'gdN'], ['roads', S.road[0][1], 'trN'], ['walls', S.wall[0][1], 'trN']];
for (const [what, text, f] of noise) assert.ok(size(text).of(f) <= 160, `${what}: ${f} is ${size(text).of(f)} words, and it is written out up to fifty times`);
const sea = size(S.terrain[0]); assert.ok(sea.of('seaN') <= 230, `the sea: ${sea.of('seaN')} words`);
const paint = size(S.wall[0][1]); assert.ok(paint.of('aptInk') <= 25, `the paint of apartment blocks: ${paint.of('aptInk')} words`);
// The people in a car: looking for them, and one more place for the direction and the shade of what was hit.
const cabin = V.veh[3]; assert.equal(cabin.match(/\bcarMan\(/g).length, 2, 'the sitters are in the program twice, not once for each look');

// The window parts of the walls look into hardware shops and laundries. What several surfaces show is painted at one place.
const { HARDWARE } = await import('../public/props-ext/hardware-shops.js'), shops = readFileSync(new URL('../public/props-ext/workshop-fronts.js', import.meta.url), 'utf8'), wash = readFileSync(new URL('../public/props-ext/laundries.js', import.meta.url), 'utf8');
const calls = (text, name) => text.split(name + '(').length - 1;
assert.equal(calls(HARDWARE, 'hwShelf'), 1, 'the shelf itself'); assert.equal(calls(shops, 'hwShelf'), 1, 'back wall, side wall, stand and counter share one'); assert.equal(calls(wash, 'laDoors'), 2, 'the machines and their one use');
assert.ok(size(HARDWARE).of('hwTone') <= 70, `the colours of the goods: ${size(HARDWARE).of('hwTone')} words, written out for every kind`);
// The table of colours gives what the chain of questions gave.
const tones = HARDWARE.match(/HW_TONE\[8\]=vec3\[8\]\((.*?)\);/)[1].match(/vec3\([^)]*\)/g), steps = HARDWARE.match(/vec3 hwTone\(float k\).*/)[0].match(/vec[34]\((\.[\d.,]+)\)/g).flatMap(v => v.match(/\.\d+/g).map(Number));
assert.equal(tones.length, 8); assert.deepEqual(steps, [.17, .32, .46, .60, .70, .82, .91]);
const was = k => k < .17 ? 0 : k < .32 ? 1 : k < .46 ? 2 : k < .60 ? 3 : k < .70 ? 4 : k < .82 ? 5 : k < .91 ? 6 : 7;
for (let k = 0; k < 1; k += .001) assert.equal(steps.filter(s => k >= s).length, was(k));

// 2. The noise: four numbers at once are the four that trH gives one by one, with 32 bits as on the graphics card.
const f = Math.fround, part = v => f(v - Math.floor(v)), mod = v => ((v % 1024) + 1024) % 1024;
const last = (a, b) => { const d = f(f(a * f(a + f(34.23))) + f(b * f(b + f(34.23)))); return part(f(f(a + d) * f(b + d))); };
const one = (x, y) => last(part(f(mod(x) * f(127.1))), part(f(mod(y) * f(311.7))));
const four = (x, y) => { const c = [x, y, x + 1, y + 1].map((v, i) => part(f(part(f(v / 1024)) * f(i % 2 ? 319180.8 : 130150.4)))); return [last(c[0], c[1]), last(c[2], c[1]), last(c[0], c[3]), last(c[2], c[3])]; };
for (const [, text] of noise) assert.ok(text.replace(/[\s\\]/g, '').includes('vec4c=fract(fract(vec4(i,i+1.)/1024.)*vec4(130150.4,319180.8,130150.4,319180.8)),a=c.xzxz,b=c.yyww,d=a*(a+34.23)+b*(b+34.23);'));
const edge = [-1025, -1024, -1023, -1, 0, 1, 1022, 1023, 1024, 2047];
for (let k = 0; k < 20000; k++) {
  const x = k < 100 ? edge[k % 10] : k * 7919 % 9001 - 4500, y = k < 100 ? edge[k / 10 | 0] : k * 104729 % 8999 - 4500;
  assert.deepEqual(four(x, y), [one(x, y), one(x + 1, y), one(x, y + 1), one(x + 1, y + 1)], `${x}, ${y}`);
}

// 3. The sitters: four looks at the corners of a tetrahedron and one along the direction found, in this order.
const loop = cabin.replace(/\\\n/g, '').match(/for\(int j=int\(min\(uCab\[3\],0\.\)\);j<5;j\+\+\)\{[^]*?u\.xxx;\s*\}/)?.[0];
assert.ok(loop, 'the loop over the looks');
const looks = [], corners = { xyy: [1, -1, -1], yyx: [-1, -1, 1], yxy: [-1, 1, -1], xxx: [1, 1, 1] };
let nx = 'xyy'; const next = [...loop.matchAll(/u\.([xy]{3})/g)].map(m => m[1]);
for (let j = 0; j < 4; j++) { looks.push(nx); nx = next[Math.min(j, 2)]; }
assert.deepEqual(looks, Object.keys(corners));
// The first number is the kind of vehicle, never below 0, so the loop always starts at 0 and the driver cannot write it out.
const { cabinBox } = await import('../public/traffic-ext/car-cabin.js');
for (const n of ['traffic-bus-Bus', 'traffic-villageBus', 'traffic-coach', 'traffic-doublecoach']) assert.ok(cabinBox(null, n)[3] >= 0);
const m = new Array(3).fill(0), g = [.4, .1, .3, .2]; looks.forEach((k, i) => corners[k].forEach((v, a) => { m[a] += v * g[i]; }));
assert.ok(m.every((v, a) => Math.abs(v - Object.values(corners).reduce((n, c, i) => n + c[a] * g[i], 0)) < 1e-12));

console.log(`shader build size: noise ${noise.map(([w, t, f]) => w + ' ' + size(t).of(f)).join(', ')}, sea ${sea.of('seaN')}, paint ${paint.of('aptInk')} words`);
