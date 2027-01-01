// Diagonal flights at the National Theater. Verify the visible tread heights,
// then cross each approach from both ends using the local elevation tiles.
import assert from 'node:assert/strict';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { loadLandmarks, tile } from './helpers/landmark-block.mjs';

const wanted = ['national-theater-korea'];
const coll = new ChunkCollider();
const tiles = [1, 2].map(x => decodeTerrainTile(tile('height_' + x + '_1'), true));
const ground = (x, z) => {
  const t = tiles[Math.floor(x / 1000) - 1];
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
};
const { lm, models } = await loadLandmarks(coll, m => wanted.includes(m.id), ground);
assert.equal(models.meta.length, wanted.length);
try {
  const hall = lm.get('national-theater-korea');
  const steps = hall.plat.filter(p => p.slope?.[5]);
  const lengths = [];
  let count = 0, maxStep = 0;
  for (const { pts, slope } of steps) {
    const [y, dz, oz, dx, ox, rise] = slope;
    const height = (x, z) => dz * (z + oz) + dx * (x + ox);
    const x = pts.reduce((v, p) => v + p[0], 0) / pts.length;
    const z = pts.reduce((v, p) => v + p[1], 0) / pts.length;
    const low = Math.min(...pts.map(p => height(...p)));
    const top = Math.max(...pts.map(p => height(...p)));
    const length = Math.round((top - low) / rise);
    lengths.push(length);
    assert.ok(rise > .10 && rise <= .19);
    // Each tread is level across its width, including the ends of the run.
    for (let i = 0; i < length; i++) {
      const delta = (low + (i + .5) * rise - height(x, z)) / (dx * dx + dz * dz);
      for (const lateral of [-.8, 0, .8]) {
        const ax = x + hall.x + delta * dx - lateral * dz;
        const az = z + hall.z + delta * dz + lateral * dx;
        const h = lm.platformAt(ax, az);
        const expected = hall.y + y + i * rise;
        assert.ok(Math.abs(h - expected) < .002, [ax, az, h, expected].join(', '));
      }
      count++;
    }
  }
  // World metres. Include landings, the L-shaped gallery, and the two side flights.
  const routes = [
    // main
    [[1992.5633, 1615.3173], [1990.8771, 1613.7385], [1989.5193, 1612.4672], [1988.2783, 1611.3054], [1983.0735, 1606.4323], [1972.1238, 1596.1803], [1963.3639, 1587.9788], [1954.8596, 1580.0164], [1952.7062, 1578.0002], [1948.2533, 1573.8311]],
    // gallery
    [[1946.0375, 1521.9884], [1943.9381, 1520.0228], [1941.57, 1517.8056], [1938.6793, 1515.0991], [1936.0586, 1512.6455], [1935.1024, 1511.7501], [1930.8512, 1516.2906], [1935.326, 1520.4803], [1957.9556, 1541.6676], [1967.7009, 1550.7919]],
    // dal
    [[1950.7867, 1470.2419], [1949.2967, 1471.8333], [1947.1643, 1474.1109], [1944.2733, 1477.1987], [1941.9221, 1479.7098]],
    // left
    [[1943.5283, 1603.312], [1941.9077, 1601.7947], [1939.4185, 1599.4641], [1937.8198, 1597.9673], [1936.0313, 1596.2929]],
    // right
    [[1989.7429, 1558.4289], [1988.6289, 1559.6188], [1987.3166, 1561.0203], [1985.5259, 1562.9329], [1982.2043, 1566.4806]],
    // sky
    [[1976.2681, 1543.8517], [1975.9544, 1540.6973], [1975.8476, 1539.6226], [1975.7991, 1539.135], [1975.7358, 1538.4981]],
  ];
  for (const route of routes) {
    for (const points of [route, route.slice().reverse()]) {
      let prev = Infinity;
      for (let j = 1; j < points.length; j++) {
        const [x, z] = points[j - 1];
        const dx = points[j][0] - x, dz = points[j][1] - z;
        const n = Math.ceil(Math.hypot(dx, dz) * 11);
        for (let i = 0; i <= n; i++) {
          const a = x + dx * i / n, b = z + dz * i / n;
          const y = Math.max(ground(a, b), lm.platformAt(a, b, prev, .32));
          if (isFinite(prev)) maxStep = Math.max(maxStep, Math.abs(y - prev));
          assert.ok(!coll.push({ x: a, z: b }, .4, y + .35), 'blocked ' + [a, b, y].join(', '));
          prev = y;
        }
      }
    }
  }
  // The right-hand flight has three runs sharing the 13 step profile.
  assert.deepEqual(lengths.sort((a, b) => a - b), [4, 13, 13, 13, 15, 18, 26, 34]);
  assert.ok(maxStep < .19, String(maxStep));
  console.log('Stair treads, bidirectional routes, maximum step (m)', count, routes.length, maxStep);
} finally {
  lm.dispose();
}
