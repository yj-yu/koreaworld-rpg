// Neighbouring shops with no known trade must not show the same room, and awnings use canvas colours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sample } from '../public/props-ext/facade-relief.js';
import { canvasAt } from '../public/props/shop-alley-dress.js';

const shader = readFileSync(new URL('../data/shaders/streamer-shaders/shop.1.1.glsl', import.meta.url), 'utf8');
const patch = readFileSync(new URL('../scripts/patches/shop-rooms.mjs', import.meta.url), 'utf8');
const pick = shader.match(/float hR=fract\(t45Sample\(shCl\.x,(-?\d+),(\d+)\)\+float\(shCl\.y\)\*([.\d]+)\);/);
assert.ok(pick, 'room choice changed');
for (const line of [pick[0], 'if(left>.5)local.x=1.-local.x;']) assert.ok(shader.includes(line) && patch.includes(line), 'the patch script and its shader differ: ' + line);
const steps = [...shader.match(/hR<\.17.*?;/)[0].matchAll(/hR<([.\d]+)\?(\d+)\./g)].map(m => [+m[1], +m[2]]);
assert.ok(steps.length >= 10);
const room = (seed, bay) => { const h = (sample(seed, +pick[1], +pick[2]) + bay * +pick[3]) % 1; return (steps.find(([to]) => h < to) || [1, 14])[1]; };

const share = new Map();
let n = 0;
for (let seed = 0; seed < 300; seed++) for (let bay = 0; bay < 30; bay++) {
  const a = room(seed, bay);
  assert.notEqual(a, room(seed, bay + 1), 'same room next door');
  assert.notEqual(a, room(seed, bay + 2), 'same room two doors away');
  share.set(a, (share.get(a) || 0) + 1); n++;
}
let from = 0;
for (const [to, id] of steps) { assert.ok(Math.abs(share.get(id) / n - (to - from)) < .02, 'the street mix moved: ' + id); from = to; }

const colours = new Set();
for (let i = 0; i < 400; i++) { const c = canvasAt(i * 4.5, i * 1.7); assert.equal(c, canvasAt(i * 4.5, i * 1.7)); assert.ok(c.every(v => v > 0 && v < .7)); colours.add(c); }
assert.equal(colours.size, 8);
console.log(`shop variety: ${share.size} kinds of rooms, none repeated within two doors, ${colours.size} awning colours`);
