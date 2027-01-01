// Three streets below the same bank. Exercise the real rail builder,
// indexed train poses, pedestrian collision and the shadow caster.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Scene, Raycaster, Vector3 } from 'three';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt, FILES } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { paintChunk } from '../public/traffic-ext/hd-roads.js';
import { createRailways } from '../public/props-ext/railways.js';

const pos = { x: 3500, z: -3000 }, scene = new Scene(), collider = new ChunkCollider(), frames = new Map();
let tick = 0;
Object.assign(globalThis, {
  window: globalThis, document: { baseURI: new URL('../public/', import.meta.url).href },
  __game: { st: { pos }, mobile: {}, streamer: { collider } },
  fetch: async url => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(url)),
    arrayBuffer: async () => Uint8Array.from(fs.readFileSync(url)).buffer }),
  requestAnimationFrame: f => (frames.set(++tick, f), tick), cancelAnimationFrame: k => frames.delete(k),
});
// Hangang-daero 87-gil runs westwards to Cheongpa-ro. Both records
// must agree on the join, including the stripe phase after packing.
const tile = decodeChunk(Uint8Array.from(fs.readFileSync('public/chunks/c_-2_4.bin')).buffer);
const road = (x, z) => tile.roads.find(r => r.flags === 2 && r.c === 4 &&
  Math.hypot(r.pts[0] - x, r.pts[1] - z) < .05);
const east = road(-521.9, 2457.3), west = road(-580.7, 2470.4);
assert.ok(east && west);
assert.deepEqual(east.pts.slice(-2), west.pts.slice(0, 2));
assert.ok(Math.hypot(west.pts.at(-2) + 636.6, west.pts.at(-1) - 2477.7) < .05);
const paint = await paintChunk(tile);
const phases = [east, west].map(r => paint.get(paintKey(r.c, r.w, r.flags, r.pts)));
assert.ok(phases.every(Boolean), 'rebake the paint for both roads');
assert.ok(phases[0][2] && phases[0][2] === phases[1][1], 'bearing at the east portal');

function join(a, b, from, to) {
  assert.deepEqual(a.pts.slice(-2), b.pts.slice(0, 2));
  let d = ((from[0] & 4095) - (to[0] & 4095)) / 512;
  for (let i = 2; i < a.pts.length; i += 2) {
    d += Math.hypot(a.pts[i] - a.pts[i - 2], a.pts[i + 1] - a.pts[i - 1]);
  }
  assert.ok(Math.abs(d - 8 * Math.round(d / 8)) <= .002, 'dash phase mismatch');
}
join(east, west, ...phases);

// The approach to Namyeong runs from the next tile, across a side
// street, through the bridge and into the main Cheongpa-ro junction.
const roadChunk = x => decodeChunk(Uint8Array.from(fs.readFileSync('public/chunks/c_' + x + '_5.bin')).buffer);
const approach = roadChunk(-1), station = roadChunk(-2);
const route = [[approach,-470.4,2716.9], [station,-500,2723], [station,-582.4,2741.3]];
let last, prior;
for (const [chunk, x, z] of route) {
  const way = chunk.roads.find(r => r.c === 2 && Math.hypot(r.pts[0] - x, r.pts[1] - z) < .05);
  const mark = (await paintChunk(chunk)).get(paintKey(way.c, way.w, way.flags, way.pts));
  assert.ok(mark);
  if (last) join(last, way, prior, mark);
  last = way; prior = mark;
}
assert.ok(station.roads.some(r => r.c === 1 && r.pts[0] === last.pts.at(-2) && r.pts[1] === last.pts.at(-1)));
for (const [x, z] of [[-584,2741.6],[-592,2743.3],[-600,2745],[-608,2746.7],[-618,2748.84]]) {
  const p = last.pts;
  assert.ok(Math.abs(p[1] + (x - p[0]) * (p[3] - p[1]) / (p[2] - p[0]) - z) < .07);
}

// Sidewalk props baked against the old axis must not survive in the
// carriageway. Match the one-metre curb tolerance used by bake-props.
const pavement = new Set(['seoul-bollard-fence', 'seoul-tree-grate', 'seoul-crosswalk-shade', 'sedge-planter', 'seoul-signal-box']);
const fixtures = JSON.parse(fs.readFileSync('public/chunks/bake_-1_2.json'));
for (const [slot, x, , z] of fixtures) {
  if (!pavement.has(FILES[slot])) continue;
  const p = last.pts;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
    const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz)));
    assert.ok(Math.hypot(x - p[i] - t * dx, z - p[i + 1] - t * dz) >= last.w / 2 - 1, FILES[slot] + ' at ' + [x, z]);
  }
}

const layer = createRailways({ THREE }, scene, (x, z) => heightAt(x, z));

async function visit(x, z, low) {
  pos.x = x; pos.z = z; __game.mobile.lowSpecActive = low;
  layer.update(x, z);
  for (let n = 0; n < 2500; n++) {
    await new Promise(f => setImmediate(f));
    if (!frames.size && !layer.busy) return;
    for (const [id, cb] of [...frames]) { frames.delete(id); cb(); }
  }
  throw Error('rail build did not settle');
}

const caster = () => scene.getObjectByName('galwol-bank-shadow');
const street = [
  [2385.378, .15238, 5.95, [-612.5,-608.5,-604.3,-603,-600.4,-588.9,-584.6]],
  [2472.24, .09545, 2.90, [-612.1,-608,-603.5,-599.3,-592.2,-586.3]],
  [2745, .212, 7.5, [-612.3,-607.9,-603.5,-599.1,-595.1,-584.8]],
];
let previous, checks = 0;
try {
  // First approach cancelled in the same turn, before either the
  // local module or the Seoul track tile resolves.
  await visit(3500, -3000, false);
  assert.ok(!caster());
  layer.update(-600, 2420);
  assert.ok(layer.busy);
  await visit(3500, -3000, false);
  assert.ok(!caster());
  assert.equal(collider.extra.length, 0);
  for (const low of [false, true]) {
    const words = new Set(), noop = () => {};
    document.createElement = () => ({ getContext: () => ({
      beginPath: noop, arc: noop, fill: noop, stroke: noop, fillRect: noop,
      measureText: s => ({ width: s.length * 24 }), fillText: s => words.add(s),
    }) });
    await visit(-600, 2420, low);
    const mesh = scene.getObjectByName('railways'), ray = new Raycaster();
    assert.ok(caster()?.castShadow && !(caster().layers.mask & 1));
    assert.ok(caster().geometry.attributes.position.count <= 180);
    assert.ok(collider.extra.length);
    const levels = [];
    for (const [z0, slope, half, tracks] of street) {
      const centre = x => z0 - (x + 600) * slope;
      assert.deepEqual(layer.piersNear(-600, z0, 19), []);
      for (const x of tracks) {
        for (let dz = -12; dz <= 12; dz += 2) {
          const z = centre(x) + dz;
          const p = layer.trainPose({ x, z, yaw: -Math.PI / 2, kind: 2 });
          assert.ok(p && Math.abs(p.x - x) < 1.05 && Math.abs(p.z - z) < .15, 'rail gap at ' + [x, z]);
          assert.ok(p.y - heightAt(p.x, p.z) > 5 && Math.abs(p.pitch) < .055);
          levels.push(p.y);
        }
      }
      for (let x = -613; x <= -586; x += 1.5) for (const offset of [-half, 0, half]) {
        const at = { x, z: centre(x) + offset }, y = heightAt(at.x, at.z);
        assert.ok(collider.roofAt(x, at.z, Infinity) > y + 4);
        assert.equal(collider.roofAt(x, at.z, Infinity, .6, y + 2), -Infinity);
        const p = { ...at };
        collider.push(p, .36, y + 1);
        assert.deepEqual(p, at, 'closed lane ' + [x, at.z]);
        checks++;
      }
      for (const x of [-613,-603,-586]) for (const dz of [-half, 0, half]) {
        const z = centre(x) + dz, y = heightAt(x, z);
        ray.set(new Vector3(x, y + .2, z), new Vector3(0, 1, 0));
        const first = ray.intersectObject(mesh, false)[0];
        assert.ok(first && first.distance > (half > 4 ? 4.45 : 3.6), 'low roof ' + [x, z, first?.distance]);
      }
    }
    // Same height for both tracks alongside the full island platform.
    for (const z of [2768, 2820, 2870, 2920, 2970, 3000]) {
      const slab = layer.slabAt(-589, z);
      assert.ok(slab?.[1] > slab?.[0] + 3.5);
      assert.equal(collider.roofAt(-589, z, Infinity), slab[0]);
      for (const x of [-595, -583]) {
        const p = layer.trainPose({ x, z, yaw: -Math.PI / 2, kind: 2 });
        assert.ok(p && Math.abs(p.x - x) < 2 && Math.abs(p.y - slab[0] + .16) < .03);
      }
    }
    if (previous) levels.forEach((v, i) => assert.ok(Math.abs(v - previous[i]) < .08, 'LOD level ' + i));
    previous = levels;
    // The concourse entrance and both faces of the hanging signs
    // share the same local texture. Some estimated mast feet
    // used to stand in the passenger space.
    await visit(-589, 2840, low);
    delete document.createElement;
    const masts = scene.getObjectByName('railway-masts');
    const transforms = masts.instanceMatrix.array;
    let outside = 0;
    for (let i = 0; i < masts.count; i++) {
      const x = transforms[16 * i + 12], z = transforms[16 * i + 14];
      if (z < 2765 || z > 3004 || Math.abs(x + 589) >= 30) continue;
      assert.ok(!layer.slabAt(x, z), 'mast inside platform at ' + [x, z]);
      outside++;
    }
    assert.ok(outside > 4);
    const sign = scene.getObjectByName('station-house-names-glow');
    assert.ok(sign && words.has('134') && words.has('남영역') && words.has('Namyeong'));
    const attr = sign.geometry.attributes, faces = [0, 0];
    for (let i = 0; i < attr.position.count; i += 4) {
      const z = attr.position.getZ(i);
      if (z < 2765 || z > 3004 || Math.abs(attr.normal.getZ(i)) < .95) continue;
      assert.ok(attr.position.getY(i) >= 30.4 && attr.position.getY(i + 2) < 31.55);
      assert.ok(attr.uv.getX(i) < .01 && attr.uv.getX(i + 1) > .99);
      faces[+(attr.normal.getZ(i) > 0)]++;
    }
    assert.ok(faces[0] >= 4 && faces[0] === faces[1]);
    let retired = 0, dropped = 0;
    sign.material.map.addEventListener('dispose', () => dropped++);
    caster().geometry.addEventListener('dispose', () => retired++);
    await visit(3500, -3000, low);
    assert.equal(retired, 1);
    assert.equal(dropped, 1);
    assert.ok(!caster());
    assert.equal(collider.extra.length, 0);
    assert.equal(layer.trackNear(-600, 2385, 6), null);
  }
  // The first sample and the passage can be in the same 250 m
  // rebuild cell. Reach the bank from its ends on the smallest LOD.
  for (const [x, z, at] of [[-376, 2624, 2385], [-376, 2874, 2668]]) {
    await visit(x, z, true);
    assert.ok(caster() && collider.extra.length, 'approach ' + [x, z]);
    await visit(-600, at, true);
    assert.equal(Math.round(x / 250), Math.round(pos.x / 250));
    assert.equal(Math.round(z / 250), Math.round(pos.z / 250));
    assert.ok(caster() && collider.extra.length);
    if (at === 2385) assert.ok(collider.roofAt(-600, at, Infinity) > 29);
  }
  await visit(-600, 2420, false);
  assert.ok(caster() && collider.extra.length);
} finally { layer.dispose(); }
assert.equal(collider.extra.length + scene.children.length + frames.size, 0);
// Looking down the tunnels used to show street trees cut in half at
// the ceiling. Check the published data with the game's tree placer.
const { origin } = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const treeClear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json')).circles
  .filter(q => q[3]?.startsWith('갈월동 철도 하부 '))
  .map(([lat, lon, r]) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz, r]);
const { sections, build } = await import('../public/props-ext/galwol.js');
const { placeBoulevardTrees } = await import('../src/props/sidewalk-props-placement.js');
const { underGalwol } = await import('../public/props/street-poles.js');
const mouths = [];
for (const [i, [a, l, r, skew, gap]] of sections.entries()) {
  if (!gap) continue;
  const [b, l1, r1] = sections[i + 1];
  const z = (x, h) => h - (x + 600) * skew;
  for (const [u, v] of [[l, l1], [r, r1]]) mouths.push([u, z(u, a), v, z(v, b)]);
  for (let x = l; x <= r; x++) for (let h = a; h <= b; h++) {
    assert.ok(underGalwol(x, z(x, h)));
    assert.ok(treeClear.some(([tx, tz, rad]) => Math.hypot(x - tx, z(x, h) - tz) < rad));
  }
  if (gap === 2) continue; // alley without planted sidewalks
  const mid = x => [x, z(x, (a + b) / 2)];
  const road = { c: 2, w: gap === 1 ? 11.9 : 15, pts: [mid(-682), mid(-532)] };
  const plant = clear => placeBoulevardTrees({ roads: [road], blds: [], cx: -600, cz: a, R: 100,
    heightAt: () => 23, coverAt: () => 0, treeClear: clear });
  const tunnel = q => q.x > l && q.x < r;
  assert.ok(plant([]).some(tunnel));
  const trees = plant(treeClear);
  assert.ok(!trees.some(tunnel) && trees.some(q => q.x < l - 15) && trees.some(q => q.x > r + 15));
}
assert.equal(mouths.length, 6);
assert.ok(!underGalwol(-633, 2476) && !underGalwol(-570, 2468));
// A slanted lintel must not hide the black and yellow stripe.
const bars = new Uint16Array(mouths.length);
build({ px: -600, pz: 2550, low: true, conc: () => [0, 9], quad(a, b, c, d, color) {
  if (color[0] !== .93) return;
  for (const p of [a,b,c,d]) {
    const face = mouths.findIndex(([x, z, u, v]) => {
      const t = (p[2] - z) / (v - z);
      const offset = (p[0] - x - t * (u - x)) * (x < -600 ? -1 : 1);
      return t >= -.001 && t <= 1.001 && offset > .01 && offset < .04;
    });
    assert.ok(face >= 0, 'warning stripe behind concrete at ' + p);
    bars[face]++;
  }
} });
assert.ok(bars.every(n => n >= 24));

console.log('[PASS] Galwol rail, station and three streets', { checks, poses: previous.length });
