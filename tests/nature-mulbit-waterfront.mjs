// Run: node tests/nature-mulbit-waterfront.mjs
// The deck, three short flights on the Mapo bank and the 13 river treads use the same pool and moving floor registry as the park.
import assert from 'node:assert/strict';
import { heightAt } from '../scripts/bake-props.mjs';
import * as THREE from '../src/three-ns.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { strip } from '../public/nature/index.js';
import { sculpt, naturePool, CAP, LOW } from '../public/nature/kit.js';
import { at, local, load, sites, build, level, BASE, RIM, FL, BUSK, FALL } from '../public/nature/mulbit.js';

const data = await load();
assert.equal(sites(data, 0, 0, 400).length, 0);
assert.ok(level(heightAt), 'metre grid must actually enable the plaza');
const scene = new THREE.Scene(), pool = naturePool(THREE, scene);
for (const [wet, sun, low, real] of [[0, 0, false], [1, 1, false], [0, 1, false], [0, 0, true], [1, 1, true], [0, 0, false, true], [1, 1, true, true], [1, 1, false, true]]) {
  const env = { H: real ? heightAt : () => BASE, low };
  const reg = createSolids(), ways = [], solids = [], draw = [];
  const floor = (s, v) => reg.top(...at(s, v), 100);
  const check = (s, v, y) => assert.ok(Math.abs(floor(s, v) - y) < .001, `floor (${s},${v}) wanted ${y}, got ${floor(s, v)}`);
  const path = (x, z, y, yaw, P, hw, rail, skew) => {
    const dx = Math.cos(yaw), dz = -Math.sin(yaw);
    for (const { t, parts } of strip(P, hw, rail, skew)) {
      const b = reg.add(parts);
      reg.move(b, x + dx * t, y, z + dz * t, dx, dz);
      ways.push(b);
    }
  };
  for (const site of data) {
    const far = sculpt(), near = sculpt();
    const out = { far, near, path, solid: (...q) => solids.push(q), text() {} };
    for (const _ of build({ ...site, wet, sun, show: 0 }, env, out));
    for (const [part, m] of [['far', far], ['near', near]]) {
      const g = m.done(site.x, site.z);
      assert.ok(g.p.every(Number.isFinite), site.k);
      draw.push({ id: site.k + part, g });
    }
  }
  // Even the closed stage with all the tents fits. Drawing and dropping the sites adds no private mesh.
  const total = draw.reduce((n, p) => n + p.g.n, 0);
  assert.ok(total < CAP);
  if (low) assert.ok(total / 3 <= 8186, 'preserve the old low-setting budget');
  assert.equal(pool.show(draw), total);
  assert.deepEqual(new Set(pool.drawn.keys()), new Set(draw.filter(p => p.g.n).map(p => p.id)));
  for (const p of draw) if (p.g.n) assert.equal(pool.drawn.get(p.id), p.g);
  assert.equal(scene.children.length, 1);
  assert.ok(pool.show(draw, LOW) <= LOW);
  assert.equal(pool.count, draw.reduce((n, p) => n + (pool.drawn.has(p.id) ? p.g.n : 0), 0));

  // 보행면과 실제 메시의 첫 단 높이 및 낮은 수로 양쪽 벽의 접합을 각각 확인한다.
  const g = draw.find(p => p.id === 'stairsfar').g;
  const faces = [];
  for (let i = 0; i < g.n; i += 3) {
    const pts = [i, i + 1, i + 2].map(j => {
      const [s, v] = local(g.ax + g.p[j * 3], g.az + g.p[j * 3 + 2]);
      return { s, v, y: g.p[j * 3 + 1] };
    });
    faces.push({ pts, red: g.c[i * 4] });
  }
  const near = (a, b) => Math.abs(a - b) < .02;
  for (let i = 0; i < FALL.n; i++) {
    const s = FALL.s + i * FALL.run, y = RIM - (i + 1) * FALL.drop;
    for (const v of [FALL.v0, FALL.v1]) {
      const inner = faces.filter(f => f.pts.every(p => near(p.v, v) && p.s >= s - .02 && p.s <= s + FALL.run + .02));
      const bottom = Math.min(...inner.flatMap(f => f.pts.map(p => p.y)));
      assert.ok(Math.abs(bottom - (y - .16)) < .001, '수로 바닥부터 막힌 칸막이');
    }
    const risers = faces.filter(f => f.pts.every(p => near(p.s, s) && (p.v < FALL.v0 - .4 || p.v > FALL.v1 + .4)) && f.pts.some(p => Math.abs(p.y - y) < .001));
    assert.equal(risers.length, 4);
    for (const { pts, red } of risers) {
      assert.ok(Math.abs(Math.max(...pts.map(p => p.y)) - (i ? y + FALL.drop : FL)) < .001, '단을 넘어 솟는 면 금지');
      assert.ok(red > 65, '그늘에 놓인 석재는 어두운 수로보다 밝게 유지');
    }
  }

  // The parallel deck footway and its 2.6 m feeder (-9,7) stay clear, including the short bench next to the junction.
  const legs = solids.filter(([x, z, r]) => r < .1 && Math.abs(local(x, z)[1] + 25) < 4);
  assert.ok(sun ? legs.length >= 36 : !legs.length);
  const clear = (s, v, gap) => {
    const [x, z] = at(s, v);
    for (const [a, b, r] of solids) assert.ok(Math.hypot(Math.max(0, Math.abs(x - a) - r), Math.max(0, Math.abs(z - b) - r)) > gap, `blocked (${s},${v})`);
  };
  for (let s = 2; s <= 119; s++) { clear(s, -25, .55); check(s, -25, RIM); }
  for (let v = -32.8; v <= -25.6; v += .25) clear(46.6 - .035 * (v + 32.8), v, 1.3);
  for (let s = BUSK.s - 15; s < 121; s += .25) for (const v of [-24.4, -23.15, -21.9]) clear(s, v, .4);
  for (const [x, z] of legs) check(...local(x, z), RIM);

  // A bare-earth hole on a single seam is enough to make a walker fall through.
  for (const s of [25.4, 66.4, 106.7]) for (let i = 0; i < 5; i++) check(s, 20.45 + i * 1.5, RIM + i * .15);
  for (const v of [-25, -20, -8, 1, 13, 16]) {
    check(130.25, v, FL); check(149.75, v, FL);
    for (let i = 0; i < FALL.n; i++) {
      const s = FALL.s + i * FALL.run;
      assert.ok(Number.isFinite(floor(s, v)), `seam at ${s},${v}`);
      check(s + .1, v, RIM - (i + 1) * FALL.drop - (v > FALL.v0 && v < FALL.v1 ? .16 : 0));
    }
  }
  if (real) {
    // Follow both sides right down to the first basin and compare the
    // rendered treads to the moving floor, including their sloped join.
    const mesh = draw.find(p => p.id === 'stepsfar').g;
    let treads = 0;
    for (let i = 0; i < mesh.n; i += 3) {
      const pts = [i, i + 1, i + 2].map(j => {
        const [s, v] = local(mesh.ax + mesh.p[j * 3], mesh.az + mesh.p[j * 3 + 2]);
        return { s, v, y: mesh.p[j * 3 + 1] };
      });
      if (pts.some(p => p.s < -5.51)) continue;
      if (['s', 'v'].some(k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k])) < .015)) continue;
      const mean = k => pts.reduce((sum, p) => sum + p[k] / 3, 0);
      assert.ok(Math.abs(floor(mean('s'), mean('v')) - mean('y')) < .012, 'visible stone and walking height');
      treads++;
    }
    assert.equal(treads, 15 * 4);
    for (let v = -20.4; v < 19.5; v += .4) {
      let y = heightAt(...at(-5.5, v));
      for (let i = 0; i <= 111; i++) {
        const s = -5.49 + i * .05, h = floor(s, v);
        assert.ok(Math.abs(y - h) <= .271, 'missed step at ' + [s, v, y, h]);
        if (s < -.36) assert.ok(h > heightAt(...at(s, v)) + .005, 'buried tread ' + [s, v]);
        y = h;
      }
      for (const s of [-7.1, -14.4]) assert.equal(floor(s, v), -Infinity, 'leave the paths clear');
    }
    for (const s of [.1, 40.99, 41.01, 81.99, 82.01, 121.9]) {
      for (const v of [-20.4, -.1, 19]) check(s, v, FL);
      for (const v of [-29.9, -20.6]) check(s, v, RIM);
    }
    for (let s = -42; s <= -18; s += .2)
      assert.equal(floor(s, 16.1 - .24 * (s + 27.1)), -Infinity, 'open upper approach');
  }
  for (const b of ways) reg.remove(b);
  assert.equal(floor(25.4, 26.45), -Infinity);
  assert.equal(pool.show([]), 0);
  assert.equal(pool.mesh.visible, false);
  assert.equal(pool.drawn.size, 0);
}
pool.dispose();
assert.equal(scene.children.length, 0);
console.log('nature-mulbit-waterfront ok');
