// The way along the streets to a place chosen on the map (public/nav/street-graph.js): real Seoul roads and small made up ones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { streetGraph, findWay, along } from '../public/nav/street-graph.js';
import { routeRounds } from '../public/nav/street-roundabouts.js';
import { ringLine } from '../public/structs/roundabouts/ring.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url)));
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

// A square block of 100 m sides. The south side is one way to the east.
{
  const roads = [[4, 6, 0, 0, 100, 0], [4, 6, 100, 0, 100, -100], [4, 6, 100, -100, 0, -100], [4, 6, 0, -100, 0, 0]];
  const G = streetGraph([{ roads, ow: '1000' }]);
  near(findWay(G, [10, 0], [90, 0], { mode: 'drive' }).len, 80, 2);
  near(findWay(G, [90, 0], [10, 0], { mode: 'walk' }).len, 80, 2);
  near(findWay(G, [90, 0], [10, 0], { mode: 'drive' }).len, 320, 4);
  const w = findWay(G, [10, 0], [100, -50], { mode: 'drive' }), at = along(w, 60, 3, 1);
  near(at.off, 3, .5); near(at.left, w.len - 50, 2);
}
// Both the raw SKRR record and the streamed Float32 copy reach the worker.
// An unmarked copy would reopen the reverse lane of this block.
{
  const line = (flags, local) => {
    const r = [1, 5.4, 0, 0, 100, 0];
    return Object.assign(local ? Float32Array.from(r) : r, { flags });
  };
  const raw = { roads: [line(50)], regional: true, reach: 25 };
  const nearRoad = { roads: [line(50, true)], regional: true };
  const side = { roads: [[3, 6, 100, 0, 100, -100, 0, -100, 0, 0]] };
  for (const copies of [[raw], [nearRoad], [raw, nearRoad]]) {
    const g = streetGraph(routeRounds([...copies, side], []));
    near(findWay(g, [10, 0], [90, 0]).len, 80, .1);
    near(findWay(g, [90, 0], [10, 0]).len, 320, .1);
    near(findWay(g, [90, 0], [10, 0], { mode: 'walk' }).len, 80, .1);
  }
  const dir = (flags, ow, regional = true) =>
    streetGraph([{ roads: [line(flags)], regional, ow }]).segs[0].way;
  for (const flags of [2, 6, 10, 50, 51, 114, 139, 159, 187]) assert.equal(dir(flags), 1);
  for (const flags of [0, 1, 4, 8, 16, 33, 48, 49, 64, 112, 128, 225]) assert.equal(dir(flags), 0);
  assert.equal(dir(50, '0'), 0);
  assert.equal(dir(50, '2'), -1);
  assert.equal(dir(48, '1'), 1);
  assert.equal(dir(50, undefined, false), 0);

  // Keep the two cuts of a surveyed one-way arm in the original direction.
  const ring = { x: 50, z: 0, inner: 9, outer: 15, start: .5, lanes: 1, c: 2 };
  for (const ow of [undefined, '2']) {
    const untouched = [2, 8, 0, -100, 100, -100];
    const cut = routeRounds([{ roads: [untouched, line(2)], regional: true, ow }], [ring]).at(-1);
    assert.deepEqual(streetGraph([cut]).segs.map(s => s.way), [ow ? -1 : 0, 1, 1]);
  }
}
// Nobody walks along a motorway, and a place without a road has no way.
{
  const G = streetGraph([{ roads: [[0, 20, 0, 0, 1000, 0]] }]);
  assert.ok(findWay(G, [0, 0], [1000, 0], { mode: 'drive' }));
  const w = findWay(G, [0, 0], [1000, 0], { mode: 'walk' });
  assert.ok(!w || w.len < 1, 'on foot along a motorway');
}

// A T on the boundary between r_8_0 chunks (257,2:6 and 257,1:8).
// The live streets have their own widths and get transferred as Float32.
{
  const arm = [4, 8, 128700, 985.6, 128727.8, 1031];
  const main = [4, 8, 128734.4, 970.1, 128660, 1003.6];
  const pack = { regional: true, reach: 25, roads: [main, arm] };
  const copy = r => Float32Array.from([r[0], 3.4, ...r.slice(2)]);
  const live = { regional: true, roads: [copy(arm), copy(main)] };
  const a = [128713.06, 1006.92], b = [128677.20, 995.86];
  for (const sets of [[pack], [live], [pack, live], [live, pack]]) {
    const g = streetGraph(sets);
    for (const [p, q] of [[a, b], [b, a]]) for (const mode of ['drive', 'walk']) {
      const path = findWay(g, p, q, { mode });
      assert.ok(path && path.end < .1, 'the side street reaches the main road');
      near(path.len, 50, .1);
    }
  }
  // A streamed segment can have an extra interior crossing.
  const split = copy([4, 8, 128700, 985.6, 128713.9, 1008.3, 128727.8, 1031]);
  assert.ok(findWay(streetGraph([pack, { ...live, roads: [split] }]), a, b)?.end < .1);
}

// A duplicate ordinary tip must not open a shortcut onto another level or one-way road.
{
  const tip = [3, 8, 0, .2, 0, 80], axis = [1, 8, -120, 0, 120, 0];
  const cuts = (main, p = tip, q = p) => streetGraph([
    { regional: true, reach: 25, roads: [main, p] },
    { regional: true, roads: [Object.assign(Float32Array.from(q), { flags: q.flags })] },
  ]).segs[0].cut;
  assert.ok(cuts(axis));
  for (const flags of [1, 2, 32, 50, 64, 128]) {
    assert.ok(!cuts(Object.assign([...axis], { flags })));
    assert.ok(!cuts(axis, Object.assign([...tip], { flags })));
  }
  assert.ok(!cuts([0, ...axis.slice(1)]), 'no motorway junction');
  assert.ok(!cuts(axis, [3, 8, 0, .2, 50, .2]), 'no parallel link');
  assert.ok(!cuts(axis, tip, [3, 8, .2, .2, 0, 80]), 'snapped but distinct tips');
  assert.ok(!cuts(axis, [3, 8, 0, 2, 0, 80]), 'no wider reach for repeated ends');
  const collision = streetGraph([
    { regional: true, reach: 25, roads: [axis, tip, Object.assign([1, 8, -80, .4, 80, .4], { flags: 1 })] },
    { regional: true, roads: [Float32Array.from(tip)] },
  ]);
  assert.ok(!collision.segs[0].cut?.some(([, n]) => n === collision.segs[1].a), 'do not infer a T at overlapping levels');
}

// The local chunk has the ring, the raw pack and the long-distance atlas still cross its island.
{
  const r = { x: 3999, z: 5000, inner: 9, outer: 15, start: .7, lanes: 1, c: 2 };
  const raw = [2, 8, 3959, 5000, 4039, 5000], atlas = Float32Array.from(raw);
  const ring = Float32Array.from([r.c, 6, ...ringLine(r)]);
  const base = [{ roads: [atlas], reach: 600, regional: true }, { roads: [raw], reach: 25, regional: true }];
  assert.equal(routeRounds(base, []), base, 'missing survey keeps the old inputs');
  const regional = { roads: [ring, ring], regional: true };
  const combined = routeRounds([...base, regional], [r]);
  assert.equal(combined[0].roads.length, 1);
  assert.equal(combined[0].roads[0], ring, 'reuse the streamed polygon');
  assert.equal(combined[0].ow, '1');
  assert.deepEqual(Array.from(atlas), raw, 'atlas is unchanged');
  for (const sets of [combined, routeRounds(base, [r])]) {
    const g = streetGraph(sets);
    for (const [a, b] of [[3959, 4039], [4039, 3959]]) {
      const q = findWay(g, [a, 5000], [b, 5000], { mode: 'drive' });
      assert.ok(q && q.end < .1 && q.len > 88);
      const arc = q.pts.filter(([x,z]) => Math.hypot(x-r.x, z-r.z) < 13);
      assert.ok(arc.length > 3);
      for (let j = 1; j < arc.length; j++) {
        const [x,z] = arc[j-1], [u,v] = arc[j];
        assert.ok((x-r.x)*(v-r.z) < (z-r.z)*(u-r.x), 'anticlockwise');
        assert.ok(Math.hypot((x+u)/2-r.x, (z+v)/2-r.z) > r.inner, 'outside the island');
      }
    }
  }
  for (const flags of [1, 64, 50]) {
    const held = { roads: [Object.assign([...raw], { flags })], regional: true };
    assert.deepEqual(routeRounds([held], [r]), [held], 'other levels keep their lines');
  }
}

// Two arm points both snap onto a small ring. The atlas also has a loose end nearby.
{
  const r = { x: 0, z: 0, inner: 5, outer: 11, start: 5.42, lanes: 1, c: 3 };
  const arms = [[3, 8, 0, 0, -64, -48], [3, 8, 54, -72, -6.5, -6.5, -7, -4.5, 0, 0]];
  const atlas = { roads: [[3, 8, 22, 0, 900, 0]], reach: 600, regional: true };
  const a = [-20, -15], b = [10, -24];
  for (const extra of [[], [atlas]]) {
    const g = streetGraph(routeRounds([...extra, { roads: arms, reach: 25, regional: true }], [r]));
    const q = findWay(g, a, b);
    assert.ok(q && q.end < 2 && q.pts.length > 6, 'no reverse shortcut along a snapped arm');
    assert.ok(q.pts.slice(1, -1).every(([x, z]) => Math.hypot(x, z) < r.outer), 'loose end stays off the ring');
    assert.ok(findWay(g, b, a).len < q.len && findWay(g, a, b, { mode: 'walk' }).len < q.len);
    if (extra.length) assert.ok(findWay(g, a, [51, 0]).end < 1, 'the branch is still reachable');
  }
}

// Pack 12_10, the junction between 395,331 and 395,332. The end of
// ground slip 18 snaps 3.77 m to a side street beside elevated road 24.
{
  const raw = (flags, cls, ...points) => Object.assign([cls, 8, ...points], { flags });
  const farm = raw(0, 4, 197813.2,165795.5, 197822.8,165828.2, 197828.8,165901.5, 197838.1,165899.9, 197898.1,165905.4);
  const deck = raw(51, 0, 197944.5,166015.3, 197856.6,165965.5, 197786.2,165925.2, 197754.9,165907.9);
  const exit = raw(50, 1, 197825.6,165903.5, 197819.4,165843.6, 197806.1,165808.1);
  const ramp = raw(50, 1, 197845,166136.5, 197841.4,166101, 197825.6,165903.5);
  const pack = { roads: [farm, deck, exit, ramp], regional: true, reach: 25 };
  const local = { roads: pack.roads.map((r, i) => {
    const line = Float32Array.from(r);
    line[1] = [4.6, 11.2, 5.4, 5.4][i];
    return Object.assign(line, { flags: r.flags });
  }), regional: true };
  const A = [197837.45,166051.625], B = [197829.55,165952.875];
  for (const rows of [[pack], [local], [pack, local]]) {
    const g = streetGraph(rows);
    const forward = findWay(g, A, B), reverse = findWay(g, B, A);
    assert.ok(forward && forward.end < .01);
    near(forward.len, 99.0655, .02);
    assert.ok(!reverse || reverse.len > 100);
    const off = findWay(g, A, [B[0] - .3, B[1]]);
    assert.ok(!off || off.end > .2, 'do not invent a shortcut to a different pin');
  }
  // Neither a cut inside the chord nor an explicit reverse road allows this shortcut.
  const side = raw(0, 4, 197924,166015, 197835.5,166001);
  for (const set of [{ ...pack, roads: [...pack.roads, side] }, { ...pack, ow: '0112' }]) {
    const w = findWay(streetGraph([set]), A, B);
    assert.ok(!w || w.len > 100 || w.end > .2);
  }
}

// Use the full requested pin radius, including the partial last search ring.
{
  const g = streetGraph([{ roads: [[4, 6, -100, 0, 100, 0]] }]);
  for (const far of [0, 35, 199, 200, 201, 650, 700, 701, 2450, 2499, 2500]) {
    for (const mode of ['drive', 'walk']) {
      const p = [-80, -far], q = [60, far];
      const w = findWay(g, p, q, { mode, far });
      assert.ok(w, mode + ' at ' + far);
      near(w.len, 140, .01);
      near(w.end, far, .01);
      assert.equal(findWay(g, p, [60, far + .01], { mode, far }), null);
      assert.equal(findWay(g, [-80, -far - .01], q, { mode, far }), null);
    }
  }
}
// A vehicle facing east has a matching lane just outside the first search ring.
{
  const roads = [[4, 6, -100, 199, 100, 199], [4, 6, -100, 206, 100, 206]];
  const g = streetGraph([{ roads, ow: '21', reach: 0 }]);
  const w = findWay(g, [-50, 0], [50, 206], { yaw: -Math.PI / 2 });
  assert.deepEqual(w.pts, [[-50, 206], [50, 206]]);
}
// Progress after a position update skips several vertices. The continuity
// preference determines which leg wins, but is not part of the GPS offset.
{
  const pts = Array.from({ length: 31 }, (_, i) => [i * 20, 0]);
  const way = { pts };
  assert.deepEqual(along(way, 510, 3, 1), { i: 26, off: 3, left: 90 });
  assert.deepEqual(along(way, 600, 0), { i: 30, off: 0, left: 0 });
  assert.deepEqual(along({ pts: [[4, 7]] }, 1, 3), { i: 0, off: 5, left: 0 });
  pts.push([600, 8], [0, 8]);
  assert.deepEqual(along(way, 10, 7, 1), { i: 1, off: 7, left: 1198 });
  const back = along(way, 10, 7, 32);
  assert.equal(back.i, 32);
  near(back.off, 1, .001);
  near(back.left, 10, .001);
  assert.deepEqual(along({ pts: [[0, 0], [0, 0], [3, 4]] }, 0, 0), { i: 2, off: 0, left: 5 });
}

const m = read('chunks/manifest.json'), l = read('data/road-links.json'), s = read('data/side-roads.json'), t = read('data/tunnel-roads.json'), a = read('data/korea-atlas.json');
const G = streetGraph([{ roads: m.mapRoads, ow: m.mapOW }, { roads: t }, l.roads && { roads: l.roads, ow: l.ow }, { roads: s.roads, ow: s.ow }, { roads: a.roads, reach: 600 }].filter(Boolean));
const at = (lat, lon) => [(lon - m.origin.lon) * m.origin.kx, -(lat - m.origin.lat) * m.origin.kz];
const spots = { snu: at(37.4812, 126.9527), gangnam: at(37.4979, 127.0276), hongdae: at(37.5563, 126.9236), city: at(37.5665, 126.978), busan: at(35.1577, 129.0592) };
for (const [from, to, most] of [['snu', 'gangnam', 1.7], ['snu', 'hongdae', 1.7], ['hongdae', 'city', 1.8], ['snu', 'busan', 1.6]]) for (const mode of ['drive', 'walk']) {
  if (to === 'busan' && mode === 'walk') continue;
  const p = spots[from], q = spots[to], w = findWay(G, p, q, { mode }), straight = Math.hypot(p[0] - q[0], p[1] - q[1]);
  assert.ok(w, `${from} to ${to} (${mode})`);
  assert.ok(w.len > straight * .95 && w.len < straight * most, `${from} to ${to} (${mode}): ${Math.round(w.len)} m, straight ${Math.round(straight)} m`);
  assert.ok(w.end < 1500, 'the line ends at the place');
}

// Compare accelerated progress to an exhaustive projection. Exercise both
// sides of block boundaries and routes where distant segments overlap.
{
  function reference(pts, x, z, from) {
    let best = Infinity, rest = 0, match;
    for (let i = pts.length - 1; i > 0; --i) {
      const [a, b] = pts[i - 1], [c, d] = pts[i];
      const dx = c - a, dz = d - b, size = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (size || 1)));
      const off = Math.hypot(a + dx * t - x, b + dz * t - z);
      const rank = off + (Math.abs(i - from) > 12 ? 15 : 0);
      if (rank < best) {
        best = rank;
        match = { i, off, left: rest + Math.sqrt(size) * (1 - t) };
      }
      rest += Math.sqrt(size);
    }
    return match;
  }
  for (const count of [2, 128, 129, 130, 257, 4098]) {
    const pts = Array.from({ length: count }, (_, i) =>
      [192000 + (i % 97) * 5, 160000 + Math.round(85 * Math.sin(i / 13))]);
    if (count > 32) pts[32] = pts[31];
    for (let j = 0; j < 96; ++j) {
      const [a, b] = pts[j * 73 % count];
      const x = a + j % 9, z = b - j % 5, from = j * 31 % count;
      const actual = along({ pts }, x, z, from);
      const expected = reference(pts, x, z, from);
      assert.equal(actual.i, expected.i);
      near(actual.off, expected.off, 1e-8);
      near(actual.left, expected.left, 1e-8);
    }
  }
  const pts = Array.from({ length: 201 }, (_, i) => [10 * i, 0]);
  assert.deepEqual(along({ pts }, 1555, 24, 1), { i: 156, off: 24, left: 445 });
  assert.deepEqual(along({ pts: [[0, 0]] }, 3, 4), { i: 0, off: 5, left: 0 });
}
console.log('street route ok');
