// Trees keep off the surveyed toll plazas and rest areas (public/app-ext/plaza-ground.js), and stay everywhere else.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createPlazaGround, onPlaza, onRest } from '../public/app-ext/plaza-ground.js';
import { decodeGates } from '../public/traffic-ext/toll-gates/codec.js';
import { decodeRests } from '../public/props/rest-survey/codec.js';
import { baysOf, middleOf } from '../public/props/rest-survey/frame.js';

const gates = decodeGates(fs.readFileSync('public/data/toll-gates.bin')), D = 'public/props/rest-survey/tiles/', sites = fs.readdirSync(D).filter(f => f.endsWith('.bin')).flatMap(f => decodeRests(fs.readFileSync(D + f)));
const rests = Object.assign((tx, tz) => sites.filter(s => Math.hypot(s.x - tx * 500, s.z - tz * 500) < 1500), { ready: async () => {} });
const trees = P => { const a = new Float32Array(P.length * 16); P.forEach(([x, z], i) => { a[i * 16 + 12] = x; a[i * 16 + 14] = z; }); return a; }, chunk = (x, z) => ({ tx: Math.floor(x / 500), tz: Math.floor(z / 500) });
const G = createPlazaGround({ gates: async () => gates, rests }); let lanes = 0, bays = 0;
for (const g of gates.filter(g => !g.own)) for (const l of g.body().lanes) { lanes++; assert.ok(onPlaza(g, g.x - Math.cos(g.angle) * l.o, g.z + Math.sin(g.angle) * l.o), 'no tree in a toll lane'); }
for (const s of sites) for (const b of baysOf(s).filter((_, i) => i % 9 === 0)) { bays++; if (!onRest(s, b.x, b.z)) assert.ok(s.kind === 1, 'no tree in a bay of a rest stop'); }
{
  const g = gates.find(g => !g.own), built = { ...chunk(g.x, g.z), trees0Mats: trees([[g.x - Math.cos(g.angle) * g.body().lanes[0].o, g.z + Math.sin(g.angle) * g.body().lanes[0].o], [g.x + 3, g.z + 400]]), trees1Mats: null };
  G.clearTrees(built); assert.equal(built.trees0Mats.length, 32, 'nothing happens before the pack is there');
  await G.ready(built.tx, built.tz); G.clearTrees(built); assert.equal(built.trees0Mats.length, 16); assert.ok(G.at(g.x - Math.cos(g.angle) * g.body().lanes[0].o, g.z + Math.sin(g.angle) * g.body().lanes[0].o) && !G.at(g.x + 3, g.z + 400), 'street trees ask the same'); assert.equal(built.trees0Mats[14], Math.fround(g.z + 400), 'the other tree stays');
}
{
  const s = sites.find(s => s.runs.length), b = baysOf(s)[0], m = middleOf(s), built = { ...chunk(b.x, b.z), trees1Mats: trees([[b.x, b.z]]) }; assert.ok(m); G.clearTrees(built); assert.equal(built.trees1Mats, null);
}
{
  const F = createPlazaGround({ gates: async () => null, rests: Object.assign(() => null, { ready: async () => { throw Error('offline'); } }) }), built = { tx: 0, tz: 0, trees0Mats: trees([[1, 1]]) };
  await F.ready(0, 0); F.clearTrees(built); assert.equal(built.trees0Mats.length, 16, 'without the data the trees stay');
}
console.log('plaza ground checked', { lanes, bays });
