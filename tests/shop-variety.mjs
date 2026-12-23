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

// A sign shows a room of its own trade: roomKind in src/signs.js, then the turns in the shader (even bay, odd bay).
const signs = readFileSync(new URL('../src/signs.js', import.meta.url), 'utf8');
const roomKind = Function(signs.match(/const ALL_NIGHT = .*/)[0] + ';' + signs.match(/function roomKind\(cat, name\) \{[\s\S]*?\n\}/)[0] + ';return roomKind')();
const turns = {};
for (const [, test, odd, even] of shader.matchAll(/if\(((?:kind==\d+|signed15==1|\|\|)+)\)id=turn==1\?(\d+)\.:(\d+)\.;/g)) for (const t of test.split('||')) turns[t === 'signed15==1' ? 15 : +t.slice(6)] = [+even, +odd];
assert.deepEqual(Object.keys(turns), ['8', '9', '11', '15']);
for (const [even, odd] of Object.values(turns)) assert.notEqual(even, odd, 'two of one trade side by side');
const NAMES = ['cafe', 'grill', 'grocery', 'books', 'hair', 'flowers', 'clothes', 'front desk', 'dining', 'pharmacy and goods', 'work tables', 'bakery', 'bar', 'waiting room', 'lobby'];
for (const [name, cat, ...want] of [
  ['신선설농탕', 0, 8, 1], ['순대국', 0, 8, 1], ['사랑채', 0, 8, 1], ['추억커피숍', 0, 0], ['홍익빈티지HONGIK', 1, 6], ['여성의류', 1, 6],
  ['꽃배달', 1, 5], ['동남약국', 2, 9], ['헤어살롱', 4, 4], ['세무사김승효사무소', 5, 7, 10], ['인쇄', 5, 7, 10], ['늘푸른비뇨기과', 2, 7, 13],
  ['엔드컴퍼니', 1, 7, 13], ['에스쁘아홍대펍점', 1, 7, 13], ['지원솔라주', 5, 7, 13], ['필코인', 5, 7, 13],
]) {
  const kind = roomKind(cat, name) || 15, got = turns[kind] || [kind - 1];
  console.log(`${name}: ${got.map(id => NAMES[id]).join(' or ')}`);
  assert.deepEqual(got, want, name);
}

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
