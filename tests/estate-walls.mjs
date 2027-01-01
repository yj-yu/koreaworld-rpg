// Walls and roofs of new apartment estates (data/new-estate-walls.json): the registry is up to date, the worker data, the wall
// shader and facade-relief.js agree on columns and colours, and the roof parts stand inside the outline.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { estateTone, FRAME, LINTEL, openWidth, SILL, wallClass } from '../public/props-ext/facade-relief.js';
import { roofGear } from '../public/structs/roof-gear.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
execFileSync(process.execPath, ['scripts/add-estate-walls.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const { estates } = JSON.parse(read('public/data/building-colors.json')), worker = read('src/worker-init-data.js');
const plans = Object.fromEntries([...worker.match(/const wm = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], +m[2]]));
const darks = { charcoal: 6000, bronze: 7000, navy: 8000 }, seen = new Set();
for (const { n, wall, dark, windows, at } of estates) {
  assert.ok(/^#[0-9a-f]{6}$/.test(wall) && darks[dark] && plans[windows] > 8 && at.length && at.length % 2 === 0, n);
  for (let i = 0; i < at.length; i += 2) { const key = at[i] + ',' + at[i + 1]; assert.ok(!seen.has(key), n + ' ' + key); seen.add(key); }
}
assert.ok(estates.length >= 70 && seen.size > 1200);

// The numbers of the shader, read from its text.
const glsl = read('data/shaders/streamer-shaders/wall.0.1.glsl'), wall = read('data/shaders/streamer-shaders/wall.1.1.glsl');
const tones = [...glsl.match(/vec3 dark=([^;]*);/)[1].matchAll(/vec3\(([^)]*)\)/g)].map(m => m[1].split(',').map(Number));
const foot = glsl.match(/row<3\)return mix\(c,vec3\(([^)]*)\),\.8\)/)[1].split(',').map(Number), pale = [.5, .49, .48];
const near = (a, b, what) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, what));
Object.values(darks).forEach((cladding, i) => {
  for (const plan of [9, 10, 11]) {
    const code = Math.fround(cladding + plan * 10);
    assert.equal(wallClass(.5, .5, .5, code, 1, 0, 0, 0)[0], 8);
    near(estateTone(pale, code, 0, 1), pale.map((v, c) => v * .2 + foot[c] * .8), 'stone foot');
    near(estateTone(pale, code, 0, 9), plan === 10 ? tones[i].map(v => v * 1.35) : pale, 'living rooms');
    near(estateTone(pale, code, 1, 9), plan === 9 ? pale.map(v => v * .6) : plan === 10 ? pale : tones[i], 'bedrooms');
  }
});
assert.ok(glsl.includes('q==0||q==3?c:c*.6;') && glsl.includes('dark*1.35'));
assert.deepEqual([-4, -1, 0, 1, 2, 3].map(bay => openWidth(8, bay)), [.10, .10, .10, .27, .27, .10]);
assert.ok(wall.includes('mix(.27,.10,estateWide(wCl.y))') && wall.includes('wA==8?.26') && wall.includes('wA==8?.82'));
assert.deepEqual([FRAME[8], SILL[8], LINTEL[8]], [.10, .26, .82]);

// Roof of a 40 by 14 m tower, turned: everything stays over the outline.
const turn = Math.PI / 5, ux = Math.cos(turn), uz = Math.sin(turn);
const P = [[-20, -7], [20, -7], [20, 7], [-20, 7]].flatMap(([a, b]) => [a * ux - b * uz, a * uz + b * ux]), boxes = [], solids = [];
const local = (x, z) => [x * ux + z * uz, z * ux - x * uz];
const inP = (x, z, m = 0) => { const [a, b] = local(x, z); return Math.abs(a) < 20 - m && Math.abs(b) < 7 - m; };
roofGear([], { est: true, P, n: 4, cx: 0, cz: 0, side: 30, top: 100, wall: pale, inP, inOther: () => false,
  rect4: (x, z, a, b, ax, az) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t]) => [x + s * a * ax - t * b * az, z + s * a * az + t * b * ax]),
  eachPt: (A, f) => A.every((x, i) => i & 1 || f(x, A[i + 1])), box: (x, y, z, w, h, d) => boxes.push([x, y, z, w, h, d]), solid: (...a) => solids.push(a) });
assert.ok(boxes.length > 8 && boxes.length < 24, boxes.length + ' boxes');
assert.ok(boxes.every(([x, y, z]) => inP(x, z) && y >= 100 && y < 107) && solids.length >= 1);
console.log(estates.length + ' estates, ' + seen.size + ' towers, ' + boxes.length + ' roof boxes on a sample tower');
