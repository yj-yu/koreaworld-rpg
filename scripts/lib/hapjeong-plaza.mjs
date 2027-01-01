import assert from 'node:assert/strict';

// OSM way 306812803 describes the walking loop around the performance
// space. Drawn at r=17 m and centred 13.6 m NE of the circular roof, its
// old path cuts through tower 103 and the east shopping wing. The linked
// approaches also cut across tower 101. Reconcile their 2D traces with
// the retained buildings and the central disc shown in the JERDE photos.
// The loop's 10.23 m radius and each control point are estimates, in metres.
// The way IDs, shared junctions, widths and non-pedestrian roads stay fixed.
function alignPlazaPaths(roads) {
  const key = (p, i) => [Math.round(p[i] * 10), Math.round(p[i+1] * 10)].join(',');
  const moved = new Map();
  function adjust(i, j, x, z) {
    const { c, pts } = roads[i];
    assert.equal(c, 7);
    assert.ok(j * 2 < pts.length);
    moved.set(key(pts, 2*j), [-5666.15 + x, 1704.15 + z]);
  }
  const angles = [193, 217, 243, 256, 269, 282, 295, 308, 321, 334,
    350, 366, 382, 398, 417, 435, 454, 479, 504, 529];
  assert.equal(roads[102].pts.length, 2 * angles.length);
  assert.equal(key(roads[102].pts, 0), '-56721,16943');
  angles.forEach((angle, j) => {
    const a = angle * Math.PI / 180;
    adjust(102, j, 10.23 * Math.cos(a), 10.23 * Math.sin(a));
  });
  // South fork through the two retail wings, then the northeast and
  // northwest routes to the street. Connect the walkways at both ends.
  adjust(88, 1, 5.2, 26.8);
  adjust(88, 2, 7.3, 44);
  adjust(88, 3, 12.2, 61.5);
  adjust(88, 4, 24.3, 70.6);
  adjust(122, 1, 78, 1.7);
  adjust(122, 2, 65, -24);
  adjust(122, 3, 47, -27);
  adjust(120, 1, 55.2, -50.5);
  adjust(103, 1, -11.5, -51.9);
  adjust(103, 2, -7, -68.5);
  adjust(103, 3, 1.8, -77.4);
  const changed = new Set();
  roads.forEach(({ pts, c }, i) => {
    for (let j = 0; j < pts.length; j += 2) {
      const to = moved.get(key(pts, j));
      if (!to) continue;
      assert.equal(c, 7);
      pts.set(to, j);
      changed.add(i);
    }
  });
  assert.deepEqual([...changed], [60, 88, 89, 91, 100, 101, 102, 103, 120, 122]);
}

export function restorePlaza(b, roads) {
  // The circle is the roof over the public plaza, not a drum at street
  // level. Keep a curved strip of shops behind the gallery, plus the
  // original 50 vertex slots, shop IDs, positions and order in the chunk.
  // See west_court.py for photo sources, levels and the open approaches.
  const wall = [];
  const arc = (r, start, end, n) => {
    for (let i = 0; i <= n; i++) {
      const a = (start + (end - start) * i / n) * Math.PI / 180;
      wall.push(Math.round((-5666.15 + r * Math.cos(a)) * 10) / 10,
        Math.round((1704.15 + r * Math.sin(a)) * 10) / 10);
    }
  };
  arc(13.18, 120, 216, 6);
  arc(17.05, 216, 120, 42);
  assert.equal(b.k, 3);
  assert.equal(b.pts.length, wall.length);
  if (Math.abs(b.h - 12.6) < .01) {
    assert.ok(b.pts.every((x, j) => j % 2 || Math.abs(Math.hypot(x + 5666.15, b.pts[j+1] - 1704.15) - 17.1) < .25));
    b.pts.set(wall);
    b.h = 8.3;
    b.hEst = 1;
    alignPlazaPaths(roads);
  } else {
    assert.ok(Math.abs(b.h - 8.3) < .01 && b.pts.every((x, j) => Math.abs(x - wall[j]) < .01));
  }
}
