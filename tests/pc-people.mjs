// The realistic people of the browser as the PC version gets them (tools/pc/world/person.mjs). A change of the packs, of a
// garment or of the recorded motion that the conversion cannot follow shows up here, without a compiler or Unreal.
import assert from 'node:assert/strict';
import { fitPerson, checkPerson, DETAIL } from '../tools/pc/world/person.mjs';
import { encodePerson } from '../tools/pc/world/wear.mjs';
import { surfaces } from '../tools/pc/world/palette.mjs';
import { lookFrom } from '../public/people/wardrobe.js';
import { collection } from '../public/avatar/collection.js';
import { dresser } from '../tools/pc/world/dresser.mjs';
import { citizenRigs } from '../tools/pc/world/models.mjs';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const who = (i, more) => { const { label, ...p } = collection[i]; return lookFrom(p, { id: 'pc-test-' + i, ...more }); };
const people = [[1, { age: 27, season: 'm' }, 'full'], [0, { age: 72, season: 'w' }, 'full'], [2, { age: 9, season: 's' }, 'mini']];
const ROWS = 48, POINT = 24, HEAD = 48;

for (const [i, more, level] of people) {
  const look = who(i, more), person = await fitPerson(look, level), { out, finish, expression } = encodePerson(person, 7, 3, level); person.dispose();
  const [body, bi, head, hi] = [12, 16, 20, 24].map(o => out.readUInt32LE(o)), size = HEAD + body * POINT, poses = out.length - ROWS * size, at = (row, v) => { const o = poses + row * size + HEAD + v * POINT; return [0, 4, 8].map(k => out.readFloatLE(o + k)); };
  assert(body <= 48000 && head <= 950000 && out.length < 96 * 1024 ** 2); assert.equal(expression?.length > 0, level !== 'mini');
  const hair = finish.subarray(32 + body * 4).reduce((n, x, k) => n + (k % 4 === 3 && x === surfaces.hair), 0); assert(hair > 5000 && hair < DETAIL[level].hair * 1.1, `hair ${hair}`);
  for (const kind of ['skin', 'lips', 'eyes', 'hair', 'brows', 'fabric', ...(level === 'full' ? ['waterline'] : [])]) assert(finish.subarray(32).some((x, k) => k % 4 === 3 && x === surfaces[kind]), kind);
  // stands on the ground, in centimetres, looking along -x, the eyes in front of the joint of the head
  const low = Math.min(...Array.from({ length: body }, (_, v) => at(16, v)[2])), top = out.readFloatLE(poses + 16 * size + 44); assert(Math.abs(low) < 4, `sole ${low}`); assert(top > (more.age < 13 ? 85 : 130) && top < 175, `head ${top}`);
  const first = 32 + 4 * (body + bi + head + hi), eyes = []; for (let v = 0; v < head; v++) if (finish[32 + (body + v) * 4 + 3] === surfaces.eyes) eyes.push(out.readFloatLE(first + v * POINT)); assert(eyes.every(x => x < -4 && x > -16));
  // the same foot leads at the first step as in the generated crowd (left, y > 0, is ahead at rows 0 and 32, in a walk and in a run)
  const feet = row => { const s = [[0, 0], [0, 0]]; for (let v = 0; v < body; v++) { const p = at(16, v); if (p[2] > 8) continue; const f = s[p[1] > 0 ? 0 : 1]; f[0] += at(row, v)[0]; f[1]++; } return s[0][0] / s[0][1] - s[1][0] / s[1][1]; };
  assert(feet(0) < -20, `walk ${feet(0)}`); assert(feet(8) > 20); assert(feet(32) < -20, `run ${feet(32)}`); assert(feet(40) > 20); assert(Math.abs(feet(16) - feet(24)) < 2, 'nobody walks while standing');
}
// a look from the page names packs, never files, and an unknown garment is refused instead of half dressed
const look = who(1, { season: 'm' }); assert.equal(checkPerson(look), look);
for (const bad of [null, {}, { ...look, sex: 'x' }, { ...look, wear: [{ name: '../secret' }] }, { ...look, hair: { style: 'a/b' } }, { ...look, more: Array(700).fill(1) }, { ...look, iris: [NaN] }]) assert.throws(() => checkPerson(bad), /Unsupported/);
await assert.rejects(fitPerson({ ...look, wear: [{ name: 'no-such-shirt' }] }));
// the wider street: a crowd on 20 joints and in 48 rows. standing: how tall each kind is, metres (public/models/citizens/manifest.json)
const table = async () => {
  const out = []; for await (const { body, bones, poses, index, prim, person } of citizenRigs()) {
    const [p, u] = ['POSITION', 'TEXCOORD_0'].map(k => prim.getAttribute(k).getArray()), n = p.length / 3, first = index * 48 * bones.bones * 12;
    const rows = Array.from({ length: 48 }, (_, row) => {
      const idle = row >= 16 && row < 20, hands = [], trousers = [];
      let low = 9, top = -9, hip = 0, hips = 0; const foot = { 16: [0, 0], 19: [0, 0] };
      for (let i = 0; i < n; i++) {
        const a = Math.round(u[i * 2]) >> 8, b = Math.round(u[i * 2]) & 255, w = u[i * 2 + 1], at = k => [0, 1, 2, 3].reduce((s, c) => s + (c < 3 ? p[i * 3 + c] : 1) * (w * poses.readInt16LE((first + (row * 20 + a) * 12 + k * 4 + c) * 2) + (1 - w) * poses.readInt16LE((first + (row * 20 + b) * 12 + k * 4 + c) * 2)) / 2048, 0);
        const y = at(1); low = Math.min(low, y); top = Math.max(top, y); if (a === 0) { hip += y; hips++; } if (foot[a]) { foot[a][0] += at(2); foot[a][1]++; }
        if (idle && person.classes[i] === 4) trousers.push([at(0), y, at(2)]);
        if (idle && (a === 9 || a === 13) && w > .8) hands.push([at(0), y, at(2)]);
      }
      // On either side of the body, a resting hand should stay outside
      // the trouser leg, including when the weight shifts to one foot.
      if (idle) for (const sign of [-1, 1]) {
        const side = hands.filter(([x]) => x * sign > 0);
        assert(side.length > 3, body.id + ' missing hand');
        for (const [x, y, z] of side) for (const [u, v, w] of trousers)
          if (Math.abs(y - v) < .035 && Math.abs(z - w) < .035)
            assert((x - u) * sign > 0, body.id + ' hand inside trousers at ' + row);
      }
      return { low, top, hip: hip / hips, step: foot[16][0] / foot[16][1] - foot[19][0] / foot[19][1] };
    }); out.push({ id: body.id, n, triangles: prim.getIndices().getCount() / 3, rows, person });
  } return out;
};
const crowd = await table();
const SITS = [1.33, 1.19, 1.31, 1.18, 1.31, 1.06, .99, 1.27, 1.12]; // top of the head on a bench of the game, in the order of the manifest
const kinds = JSON.parse(readFileSync(new URL('../public/models/citizens/manifest.json', import.meta.url))).archetypes; assert.deepEqual(crowd.map(c => c.id), kinds.map(k => k.id));
crowd.forEach((c, i) => {
  assert(c.triangles > 2000 && c.triangles < 4000 && c.n < 3500, `${c.id} ${c.triangles} ${c.n}`);
  assert([1, 2, 3, 4].every(k => c.person.classes.includes(k)), c.id + ' cannot be dyed'); assert([7, 8].every(k => c.person.things.points.some(x => x.kind === k)));
  for (const row of [...Array(20).keys(), 20, 28]) assert(Math.abs(c.rows[row].low) < .05, `${c.id} ${row} stands at ${c.rows[row].low}`); assert(c.rows.every(r => r.low > -.06));
  assert(Math.abs(c.rows[16].top - kinds[i].heightM) < .16, `${c.id} ${c.rows[16].top} is ${kinds[i].heightM}`); assert(Math.abs(c.rows[24].top - SITS[i]) < .16, `${c.id} sits ${c.rows[24].top}`);
  for (const [row, side] of [[0, 1], [8, -1], [32, 1], [40, -1]]) assert(c.rows[row].step * side > .05, `${c.id} ${row} other foot first ${c.rows[row].step}`); assert(c.rows[28].top > c.rows[16].top + .05, c.id + ' does not wave');
});
// there is one kind of people: an edited face stays theirs, and a garment that cannot be built gives way to the saved clothes
const dir = mkdtempSync(join(tmpdir(), 'koop-people-')), d = dresser(dir, 5, 'full'), { label, ...base } = collection[1], warn = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
try {
  const body = async (...a) => { d.set(base, ...a); await d.idle(); return readFileSync(join(dir, 'Outfit.kwo')); }, size = b => b.readUInt32LE(12), rest = b => b.subarray(12);
  const now = await body({}), edited = await body({ jaw: .5 }), broken = await body({}, { ...look, wear: [{ name: 'no-such-shirt' }] });
  assert(size(now) > 15000, `realistic ${size(now)}`); assert.equal(edited.length, now.length); assert(!rest(edited).equals(rest(now)), 'the edit is lost'); assert(rest(broken).equals(rest(now))); assert.equal(said.filter(x => /plain wardrobe/.test(x)).length, 1);
} finally { console.warn = warn; await d.close(); rmSync(dir, { recursive: true, force: true }); }
console.log('[PASS] Realistic people for the PC version: sizes, surfaces, stance, steps in time with the crowd');
