// Citizens over footbridges: the ways are read from the real file, start and end at the ground, join the pavement and are walked at a stair's pace.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, ways, addBridges, onBridge, goesUp, through, stairPace, SHARE } from '../public/npc/bridge-walks.js';
import { decodeRoadStructures } from '../public/lib/road-structures.js';

const { hypot, abs } = Math, file = fs.readFileSync(new URL('../public/data/road-structures.bin', import.meta.url));
const items = read(decodeRoadStructures(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))), all = ways(items), decks = items.filter(o => !o.t).length;
assert.ok(all.length > decks * .9, `${all.length} ways over ${decks} footbridges`);
for (const w of all) for (let i = 1; i < w.P.length; i++) assert.ok(hypot(w.P[i][0] - w.P[i - 1][0], w.P[i][1] - w.P[i - 1][1]) > .04 && w.P[i].every(Number.isFinite), 'no two points of a way lie on each other');
const steep = all.flatMap(w => w.P.slice(1).map((p, i) => abs(p[2] - w.P[i][2]) / hypot(p[0] - w.P[i][0], p[1] - w.P[i][1])));
assert.ok(steep.filter(s => s > 1).length === 0, 'no way goes up like a ladder');

// ---- a street of 60 m with a pavement on either side and a bridge over it, 5 m high
const pavement = z => ({ tx: 0, tz: 0, p: [100, z, 130, z, 160, z], u: [0, 30, 60], l: 60, x: 130, z, c: 1, w: 3, v: .5, zn: 'office', y0: 0, y1: 0, n0: [], n1: [] });
const item = (t, w, P) => ({ t, w, P }), bridge = [item(0, 3, [[130, 100, 5], [130, 130, 5]]), item(1, 2, [[130, 100, 5], [121, 100, 0]]), item(1, 2, [[139, 130, 0], [130, 130, 5]])];
const [way] = ways(bridge); assert.equal(ways(bridge).length, 1); assert.equal(way.P[0][2], 0); assert.equal(way.P.at(-1)[2], 0); assert.equal(Math.max(...way.P.map(p => p[2])), 5);
const flat = () => 0, build = (chs, ground = flat, free) => { for (const _ of addBridges(chs, ways(bridge), 0, 0, 500, flat, ground, free)); return chs; };
const ends = c => [[c.p[0], c.p[1]], [c.p.at(-2), c.p.at(-1)]], link = chs => { for (const a of chs) for (const b of chs) if (a !== b) for (const i of [0, 1]) for (const j of [0, 1]) if (hypot(ends(a)[i][0] - ends(b)[j][0], ends(a)[i][1] - ends(b)[j][1]) < 3) (i ? a.n1 : a.n0).push([b, j, false]); return chs; };
{
  const chs = link(build([pavement(98), pavement(132)])), over = chs.filter(c => c.bridge && c.l > 20), side = chs.filter(c => !c.bridge); assert.equal(over.length, 1); assert.equal(side.length, 4, 'the pavement opens at both feet');
  assert.ok(abs(side.reduce((s, c) => s + c.l, 0) - 120) < 1e-6, 'no pavement is lost'); const c = over[0]; assert.equal(c.wy.length, c.p.length / 2); assert.equal(c.u.length, c.wy.length); assert.equal(c.zn, 'office');
  const paths = chs.filter(c => c.bridge && c.l < 3); assert.equal(paths.length, 2, 'a few steps lead from the foot to the pavement'); assert.ok(through(c) && paths.every(through));
  assert.ok(onBridge(c, 130, 115) && onBridge(c, 130.3, 115) && !onBridge(c, 132, 115) && !onBridge(c, 130, 97), 'nobody steps through the rail');
  // somebody who goes over it: slower up, a little less slow down, as usual on the deck
  const at = (vi, d) => stairPace({ ch: c, pts: c.p, vi, d }), n = c.wy.length; assert.ok(at(1, 1) < at(n - 1, 1) && at(n - 1, 1) < 1); assert.equal(at(3, 1), 1); assert.ok(at(0, -1) === at(n - 1, 1) && at(n - 2, -1) === at(1, 1)); assert.equal(at(0, 1), 1);
}
{ const one = link(build([pavement(90)])).filter(c => c.bridge && c.l > 20); assert.ok(one.length === 1 && !through(one[0]), 'nobody goes up where nothing leads on'); assert.ok(![...Array(64).keys()].some(i => goesUp({ hs0: i, _st: 1, ch: pavement(98) }, one[0]))); }
{ const far = link(build([pavement(80), pavement(150)])).filter(c => c.bridge); assert.equal(far.length, 3, 'a path over 20 m of open ground'); assert.ok(far.every(through)); }
{ const post = link(build([pavement(80), pavement(150)], flat, (x, z) => hypot(x - 121, z - 90) < .3 ? [121.4, z] : true)).filter(c => c.bridge); assert.ok(post.length === 3 && post.every(through), 'a way round a post'); }
{ const wall = link(build([pavement(80), pavement(150)], flat, (x, z) => abs(z - 90) > .6 || [x, z + .5])).filter(c => c.bridge); assert.ok(wall.length === 2 && !wall.some(through), 'no path through a wall'); }
assert.equal(build([pavement(98), pavement(132)], () => 3).filter(c => c.bridge).length, 0, 'no way from a foot in the air');
{ const chs = build([{ ...pavement(98), p: [121, 98, 160, 98], u: [0, 39], l: 39, x: 140 }, pavement(132)]); assert.equal(chs.filter(c => !c.bridge).length, 3, 'a pavement that ends there already stays whole'); }
{ // who goes up
  const over = link(build([pavement(98), pavement(132)])).find(c => c.bridge && c.l > 20); let up = 0;
  for (let i = 0; i < 8000; i++) if (goesUp({ hs0: Math.imul(i, 0x9e3779b1) >>> 0, _st: 0 }, over)) up++; assert.ok(abs(up / 8000 - 1 / SHARE) < .03, `${up} of 8000 go up`);
  for (let i = 0; i < 64; i++) { assert.ok(!goesUp({ hs0: i, _st: 1, strl: true }, over) && !goesUp({ hs0: i, _st: 1, trl: true }, over), 'nobody carries a pram or a trolley up'); assert.ok(goesUp({ hs0: i, _st: 1, ch: over }, over), 'who is on the way goes on'); }
}
// who walks up there is not called to a bus, a taxi or a chat on the street below
for (const [name, n] of [['npc/regional-crowd', 2], ['carjack/street-traffic', 1], ['npc/npc-sim', 1]]) assert.equal(fs.readFileSync(new URL(`../public/${name}.js`, import.meta.url), 'utf8').split('ch?.wy').length - 1, n, name);
console.log(`bridge walks: ${all.length} ways over ${decks} footbridges`);
