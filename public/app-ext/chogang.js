// The outer banks and bare sand on the inside of the bends below
// Wollyujeong. Offsets in metres from the pavilion. See the aerial
// references in docs/places/chogang.md. The bed and the banks
// follow the usual stream rules, including protection for nearby roads.
const banks = [
  -367,209, -338,237, -310,250, -267,262, -241,263, -206,256,
  -180,233, -147,221, -140,196, -124,178, -116,141, -125,116,
  -131,88, -137,59, -131,27, -131,2, -123,-18, -112,-28,
  -88,-37, -65,-43, -36,-43, -18,-45, -10,-42, 9,-53,
  23,-55, 35,-50, 37,-39, 55,-33, 70,-18, 81,9,
  82,39, 93,77, 112,99, 144,123, 173,144, 187,147,
  201,140, 253,134, 277,125, 284,112, 304,102, 314,76,
  311,53, 324,38, 321,73, 334,93, 336,118, 313,148,
  256,161, 220,176, 186,163, 153,160, 123,131, 106,116,
  77,99, 59,92, 49,56, 52,34, 49,22, 39,20,
  27,8, 10,-14, 0,-18, -16,-10, -29,-1, -66,7,
  -85,24, -98,47, -98,80, -88,108, -77,140, -81,164,
  -99,186, -117,224, -161,278, -184,293, -207,292, -240,297,
  -283,295, -315,283, -356,246, -366,224,
].map((v, i) => v + (i % 2 === 0 ? 80564 : 147884));

// Skip only the approximate line between the rapids. Keep the short
// tails at each end, the upstream fork, and any mapped water polygons.
export function traced(way, ax, az, bx, bz) {
  // The river spans both bends in a single map feature. Do not erase
  // a tributary or an irrigation channel passing through the same box.
  return way.x0 < 80300 && way.x1 > 80800 && way.z0 < 147880 && way.z1 > 148100 &&
    Math.min(ax,bx) > 80220 && Math.max(ax,bx) < 80880 &&
    Math.min(az,bz) > 147800 && Math.max(az,bz) < 148200;
}

export function channel(scan, x0, z0, n, cell, wet) {
  const box = { x0: 80190, x1: 80900, z0: 147820, z1: 148200 };
  scan(box, banks, x0, z0, n, cell, wet);
}

// The terrain generator carves the current 1 km tile and its 20 m rim.
// A cliff outside the rim on just one side can raise the bed at a seam.
// Use one estimated grade, falling towards the west, across both copies.
export function level(x0, z0, n, cell, heights, cover, inlandW, lakeYG) {
  const j0 = Math.max(0, Math.ceil((147801-z0)/cell)), j1 = Math.min(n-1, Math.floor((148201-z0)/cell));
  for (let j=j0; j<=j1; j++) for (let i=0; i<n; i++) {
    const q = j*n+i;
    if (cover[q]!==3 || !inlandW[q] || lakeYG[q]>-1e8) continue;
    const x = x0+i*cell-80564;
    if (x < -382 || x > 412 || heights[q]>170) continue;
    const y = 146.1 + .004*x;
    const f = Math.min(1, (x+382)/48, (412-x)/58, (z0+j*cell-147801)/95);
    heights[q] += f * (y - heights[q]);
  }
}
