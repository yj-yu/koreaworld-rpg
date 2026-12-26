// Loose shop things keep off subway stairs and guide strips (public/app-ext/keep-clear.js, used by the A-boards of
// public/props/shop-alley-dress.js and by public/props-ext/street-clutter.js). Run: node tests/keep-clear.mjs
import assert from 'node:assert/strict';
import { inStairs, onPaint, onStrip, onTiles, keepClear, STRIP } from '../public/app-ext/keep-clear.js';

const exit = { x: 100, z: 50, yaw: 1.633 }, at = (across, along) => [exit.x + Math.cos(exit.yaw) * across + Math.sin(exit.yaw) * along, exit.z - Math.sin(exit.yaw) * across + Math.cos(exit.yaw) * along];
assert.ok(inStairs([exit], ...at(0, 0)) && inStairs([exit], ...at(1.2, -2.6)) && inStairs([exit], ...at(0, -4)), 'on the stairs and before the mouth');
assert.ok(!inStairs([exit], ...at(3, 0)) && !inStairs([exit], ...at(0, 5)) && !inStairs([exit], ...at(0, -6)), 'beside the canopy');

// a carriageway at z < 0 whichever way it turns, the pavement behind it
for (const turn of [0, .1, .4, 1, 2.5]) {
  const n = [Math.sin(turn), Math.cos(turn)], road = (x, z) => x * n[0] + z * n[1] < 0, on = d => onStrip(road, n[0] * d, n[1] * d, .3);
  assert.ok(on(2.35) && on(2.1) && on(2.6), 'on the strip ' + turn);
  assert.ok(!on(1.2) && !on(3.2) && !on(8), 'off the strip ' + turn);
}
// a paved shopping street: no carriageway anywhere, the paving itself knows how far its edge is
const edge = (x, z) => z < 0 || z > 11 ? null : z;
assert.ok(onPaint(edge, 0, 2.35) && onPaint(edge, 0, 2.1) && !onPaint(edge, 0, 1.6) && !onPaint(edge, 0, 3.2) && !onPaint(edge, 0, -3));
const mall = keepClear({ userData: {} }, { kindAt: () => 2, walkEdge: edge });
assert.ok(mall.tactile(0, 2.35) && !mall.tactile(0, 5) && mall.back(0, 2.4, 0, -1) > 0);
const pad = [10, 0, 10, 0, 4, 2, .3];
assert.ok(onTiles([pad], 10.5, 10.1) && !onTiles([pad], 10.5, 11) && !onTiles([[...pad.slice(0, 4), 1, 2, .3]], 10, 10));

// a board on the strip steps back toward its shop, one with no room is left out, one on the stairs too; the answer follows late data
const scene = { userData: {} }, road = { kindAt: (x, z) => z < 0 ? 1 : 2 }, clear = keepClear(scene, road);
assert.equal(clear.back(0, 5, 0, -1), 0);
const d = clear.back(0, STRIP[1], 0, -1);
assert.ok(d > 0 && d <= .5 && !clear.tactile(0, STRIP[1] + d), 'steps back ' + d);
assert.equal(clear.back(0, 2.1, 0, -1, .3, .25), null, 'no room');
const v = clear.version;
assert.equal(clear.back(100, 50, 0, -1), 0);
scene.userData.mxSeoul = (() => { const all = [exit]; return () => all; })();
assert.notEqual(clear.version, v);
assert.equal(clear.back(100, 50, 0, -1), null, 'on the stairs');
let asked = 0;
const cold = keepClear({ userData: {} }, { kindAt: () => { asked++; return 1; }, warmAt: () => false });
assert.equal(cold.back(0, 2.3, 0, -1), 0); assert.equal(asked, 0, 'never builds a cold road grid');

// the goods, tables and motorbikes in front of the shops (public/props/shop-fronts.js) ask too: what stands on the strip is not drawn
const THREE = await import('three'), { make } = await import('../public/props/shop-fronts.js');
let rebuild = null;
const front = make({
  THREE, pip: () => false, hash: () => 0, run: () => {}, warm: () => {}, isBldg: () => true, groundIndex: function* () { return () => 0; }, facesFromShop: () => [], placeBoardsSteps: function* () { return []; }, lin: c => c,
  mergeParts: () => new THREE.BoxGeometry(1, 1, 1),
  createStreetProps: o => { rebuild = o.onRebuild; const mesh = new THREE.InstancedMesh(o.geometry, o.material, 10); mesh.setColorAt(0, new THREE.Color()); o.scene.add(mesh); return { mesh, update() {}, dispose() {} }; },
});
globalThis.__game = { st: { pos: { x: 0, z: 0 } } };
const api = front.create({ scene: new THREE.Scene(), streamer: { mats: { shop: { emissiveIntensity: .04 } } }, coll: road, manifest: { chunks: {} }, shopFrontsPed: null });
const bike = (x, z) => ({ t: 3, ph: 0, x, y: 0, z, yaw: Math.PI / 2, col: [1, 1, 1], r: 200 });
rebuild([bike(0, STRIP[0]), bike(4, 6), bike(8, 1)]);
assert.equal(api.meshes[3].count, 3, 'before the pavement was asked');
api.update(.3, { x: 0, z: 0 });
assert.equal(api.meshes[3].count, 2, 'the motorbike on the guide strip is gone');
{ // the posts of traffic signals keep off the strip too: src/traffic/index.js uses the same middle, wide enough for the .3 m foot
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'), m = src.match(/walkEdge\?\.\(mx, mz\) \?\? 9\) - ([\d.]+)\) < ([\d.]+)/);
  const { STRIP } = await import('../public/app-ext/keep-clear.js');
  // shades, hydrants, cabinets, bins and exit signs (offRoad in public/app-ext/rooftops.js) step off it by at least half their width
  const o = readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8').match(/walkEdge\?\.\(X, Z\) \?\? 9\) - ([\d.]+)\) < ([\d.]+) \+ R/);
  if (!o || Math.abs(+o[1] - (STRIP[0] + STRIP[1]) / 2) > .001 || +o[2] < (STRIP[1] - STRIP[0]) / 2 - .001) throw new Error('kerbside props may stand on the guide strip');
  { // bike stations and toilets found on a carriageway go onto paving that holds the whole of them: the search itself, on a street along x
    const roof = readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8'), from = roof.indexOf('  const WIDE = {'), to = roof.indexOf('  // Fences in runs along the kerb');
    if (from < 0 || to < from) throw new Error('ontoPaving is gone');
    // road for |z| < 10, 6 m of pavement on both sides, a tree at (0, 13)
    const coll = { kindAt: (x, z) => Math.abs(z) < 10 ? 1 : Math.abs(z) < 16 ? 2 : 0, walkEdge: (x, z) => Math.abs(z) - 10, hits: (p, r) => Math.hypot(p.x, p.z - 13) < r + .2 };
    const line = { crossing: (x, z) => Math.abs(x) < 4 && z > 0 && z < 11 }, make = c => new Function('line', 'coll', 'meta', 'guidesOf', 'Mcos', 'Msin', 'Mabs', 'd2', roof.slice(from, to) + '\nreturn ontoPaving;')(line, c, { files: ['ddareungi-station'] }, () => [], Math.cos, Math.sin, Math.abs, (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2);
    const at = make(coll)(0, 0, 0, 2, 0);
    if (!at || [-.95, 0, .95].some(b => { const e = Math.abs(at[1] + b) - 10; return e < 0 || e > 6 || Math.abs(e - 2.35) < .15 || line.crossing(Math.max(0, Math.abs(at[0]) - 2.7), at[1] + b); }) || Math.hypot(at[0], at[1] - 13) < 1) throw new Error('station at ' + at);
    if (String(make(coll)(0, 40, 0, 12, 0)) !== '40,12') throw new Error('a station on paving stays');
    if (make({ ...coll, kindAt: () => 1 })(0, 0, 0, 0, 0) !== null) throw new Error('no paving, no station');
  }
  if (!/coll\?\.kindAt\?\.\(mx, mz\) === 1\) return false/.test(src)) throw new Error('signal posts may stand on asphalt');
  if (!m || +m[1] - +m[2] > STRIP[0] - .15 || +m[1] + +m[2] < STRIP[1] + .15) throw new Error('signal posts may stand on the guide strip');
}
console.log('PASS keep-clear');
process.exit(0);
