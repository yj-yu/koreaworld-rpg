// The road network uses the common 10 m terrain. Check its grade data without fetching DEMs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { cfg } = JSON.parse(readFileSync('public/data/korea-atlas.json', 'utf8'));
const heights = new Map(), key = (x, z) => x + ',' + z;
function checkPads(site, tx, anchors, anchorX, edge) {
  const pads = cfg.pads.filter(([x, z, q]) => x === tx && q === anchors[z]);
  assert.deepEqual(pads.map(p => p[1]).sort(), [118, 119], site);
  const seam = [];
  for (const [, tz, q, cells, needsDem, wet, sand, level, paint = []] of pads) {
    const corner = i => [tx * 1000 + 10 * (i % 105 - 2), tz * 1000 + 10 * (Math.floor(i / 105) - 2)];
    assert.equal(needsDem, 1);
    assert.deepEqual(corner(q), [anchorX, 118990], 'both pads use the same DEM anchor');
    assert.equal(wet.length + sand.length + paint.length, 0, 'no water or cover edits');
    const shared = new Map();
    for (const [offset, rise] of cells) {
      const i = q + offset, [x, z] = corner(i), h = level + rise / 10;
      assert.ok(Number.isInteger(i) && i >= 0 && i < 105 * 105 && Number.isInteger(rise));
      edge(x, z);
      if (z >= 118980 && z <= 119020) shared.set(key(x, z), h);
      heights.set(key(x, z), h);
    }
    seam.push(shared);
  }
  assert.ok(seam[0].size >= 200);
  assert.deepEqual(seam[0], seam[1], 'all five shared terrain rows agree');
}
checkPads('four-arm', 30, { 118: 10647, 119: 147 }, 30400, (x, z) => {
  const original = x >= 30240 && x <= 30710 && z >= 118470 && z <= 119200;
  const east = x >= 30690 && x <= 30970 && z >= 118710 && z <= 119140;
  assert.ok(original || east, 'site bounds');
  // West bore of the separate underpass, from its long segment in 61/238.
  const distance = Math.abs((x - 30804.5)*409.1 + (z - 119415.5)*235.8) / Math.hypot(409.1, 235.8);
  assert.ok(distance >= 60, 'keep the underpass terrain');
  assert.ok(Math.hypot(x - 30221.6, z - 118580.3) >= 19, 'western bridge landing');
});
checkPads('three-arm', 28, { 118: 10662, 119: 162 }, 28550, (x, z) => {
  assert.ok(x >= 28240 && x <= 28970 && z >= 118720 && z <= 119640, 'site bounds');
  assert.ok(Math.hypot(x - 28760, z - 118684) > 25, 'bridge at the northern edge');
});

function at(x, z) {
  const a = 10 * Math.floor(x / 10), b = 10 * Math.floor(z / 10), u = (x - a) / 10, v = (z - b) / 10;
  const [p, q, r, s] = [[a, b], [a + 10, b], [a, b + 10], [a + 10, b + 10]].map(([i, j]) => {
    const h = heights.get(key(i, j));
    assert.ok(Number.isFinite(h), 'missing terrain control at ' + key(i, j));
    return h;
  });
  // The same pair of land triangles as quadH in chunk-decode.js.
  return u + v <= 1 ? p + u*(q-p) + v*(r-p) : s + (1-u)*(r-s) + (1-v)*(q-s);
}

for (const [x, z, h] of [[30388.61,119066.3,28], [30402,118967,27.5], [30406,118933,27.4],
  [30405,118856,26.9], [30403,118706,25.9], [30378,118547,25.1]]) {
  assert.ok(Math.abs(at(x, z) - h) < .35, 'north approach level at ' + key(x, z));
}

for (const [x, z, inner, outer, limit] of [[28375.89,119254.72,8.94,14.48,.4],
  [30388.61,119066.30,10.57,15.45,.8],
  [30659.49,118941.25,10.90,20.05,1.8], [30634.77,119137.56,10.92,15.36,1.5]]) {
  const ring = [];
  for (let i = 0; i < 128; i++) for (const r of [inner, (inner + outer) / 2, outer]) {
    const theta = i * Math.PI / 64;
    ring.push(at(x + r * Math.cos(theta), z + r * Math.sin(theta)));
  }
  assert.ok(Math.max(...ring) - Math.min(...ring) < limit, 'ring height range at ' + key(x, z));
}

// Center, wheel paths, outer lanes and both road edges, at intervals of at most 2 m.
function checkRoad(halfWidth, limit, points, bank) {
  for (let j = 1; j < points.length; j++) {
    const [a, b] = points[j - 1], dx = points[j][0] - a, dz = points[j][1] - b;
    const d = Math.hypot(dx, dz), n = Math.ceil(d / 2);
    for (const off of [-halfWidth, -3.6, -1.2, 0, 1.2, 3.6, halfWidth]) {
      let prev;
      for (let i = 0; i <= n; i++) {
        const x = a + dx*i/n - dz*off/d, z = b + dz*i/n + dx*off/d, h = at(x, z);
        if (i) assert.ok(Math.abs(h - prev)*n/d < limit, 'grade near ' + key(x, z));
        if (bank && off === halfWidth) {
          const across = at(x + 2*dz*off/d, z - 2*dx*off/d);
          assert.ok(Math.abs(across - h) < 2*halfWidth*bank, 'cross slope near ' + key(x, z));
        }
        prev = h;
      }
    }
  }
}
checkRoad(7.4, .035, [[30391.4,119053.8], [30393.5,119040.2], [30398.4,119005.6], [30406.1,118930.6],
  [30409.4,118851], [30407.5,118760], [30405.7,118733.5], [30401.3,118691.9], [30390.3,118614.4], [30378.1,118547.4]]);
checkRoad(5.75, .095, [[30406.3,118931.2], [30477.9,118935.1], [30658.7,118942.3]]);
checkRoad(8.85, .075, [[30394.3,119069.4], [30634.77,119137.56]]);
checkRoad(9, .095, [[30651,118680.7], [30656.7,118737.3], [30659.9,118799.6], [30660.7,118896.2],
  [30657.8,118960.5], [30652.1,119024.6], [30643.8,119088.4], [30636,119137.5]]);
// The road east of the second circle crosses the former DEM crest and hollow.
// The terminal junction beyond the cut keeps its original ground.
for (const [x, z, h] of [[30659.49,118941.25,45.88], [30694.2,118942.2,46.72],
  [30760.6,118931.6,48.45], [30817.8,118911.3,50.02], [30874.7,118880.3,52.04],
  [30934.4,118826.4,54.42]]) {
  assert.ok(Math.abs(at(x, z) - h) < .2, 'eastern hillside level at ' + key(x, z));
}
checkRoad(7.2, .069, [[30658.9,118942.3], [30694.2,118942.2], [30716.3,118940.1], [30760.6,118931.6],
  [30779.6,118926.7], [30796.7,118920.3], [30802,118918.2], [30807.3,118916], [30812.6,118913.7],
  [30817.8,118911.3], [30823,118908.9], [30831.5,118904.7], [30837.1,118901.9], [30842.6,118898.9],
  [30848,118895.9], [30853.4,118892.8], [30858.8,118889.6], [30864,118886.2], [30882.2,118874.5],
  [30887.2,118871.1], [30892,118867.6], [30896.7,118863.8], [30905.4,118856.4], [30920.4,118841.8],
  [30934.4,118826.4], [30938.8,118821.5], [30943,118816.6], [30947.2,118811.6], [30951.4,118806.5],
  [30955.4,118801.4], [30963,118791.5]], .045);
checkRoad(6.55, .10, [[30760.5,118931.6], [30753.1,119016.6]]);
checkRoad(6.45, .10, [[30874.7,118880.3], [30936.1,118943.1]]);
checkRoad(5.35, .095, [[30854.2,118990.5], [30882.1,118976.8], [30936.1,118943.1]]);
checkRoad(5.35, .095, [[30826.1,119086.3], [30854.2,118990.5]]);
checkRoad(6.45, .11, [[30847,119092.3], [30795,119077.7]]);
// Through the western circle, then over the terrain seam on the northeast road.
for (const [x, z, h] of [[28375.89,119254.72,23], [28389.89,119230.97,22.8],
  [28514.9,119048,22.2], [28450.1,119313.6,25.9], [28539.6,119384.4,30.5]]) {
  assert.ok(Math.abs(at(x, z) - h) < .3, 'three-arm approach at ' + key(x, z));
}
checkRoad(8.85, .035, [[28270.1,119426], [28303.4,119365.5], [28321.4,119336.6],
  [28413.3,119197.2], [28453.2,119134.4], [28486.1,119086.6], [28514.9,119048], [28680,118834.6]]);
checkRoad(7.2, .065, [[28374.2,119255.8], [28450.1,119313.6], [28539.6,119384.4]]);
checkRoad(7.2, .095, [[28539.6,119384.4], [28654.4,119478.5]]);
checkRoad(5.05, .055, [[28510.4,119361.4], [28753.6,119042.6]]);
checkRoad(5.05, .095, [[28772,119264], [28509.6,119056]]);
checkRoad(7.2, .11, [[28695.4,119405.9], [28825,119462.7]]);
console.log('Sejong circle grades, approach roads and shared terrain rows OK');
