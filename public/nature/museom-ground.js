// The Naeseongcheon stream around Museom village, Yeongju: a wide bed of pale sand with shallow water that winds through it. The map has only
//   the middle line of this river, so it was drawn 28 m wide everywhere, with a wood on the rest of the bed and town paving on the sand.
//   Pure functions on world metres. app-ext/korea-stream.js calls paint() for the terrain tiles of this bend only, and
//   scripts/lib/north-gyeongbuk/museom.mjs builds the log footbridge on the same water level and line, so the two always fit.
// Sources: middle line and footbridge from OpenStreetMap (ODbL); where the water runs and how wide it is from ESA WorldCover 2021 (CC BY 4.0, 40 m cells).
//   ESTIMATED: water level (one level for the bend, from the elevation model), height of the sand, foot of the village bank.
const { hypot, min, max, floor } = Math;
const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Bridge head of the model folk-yeongju-museom-village, the middle for every number below (metres east and south of it) */
export const MU = { x: 144945.88, z: 92564.82 };
export const LEVEL = 112, SAND = .35, LOG_RISE = .6, END_DROP = .42;
// the water: east, south, half width
const RIVER = [[587, -288, 33], [538, -270, 26], [488, -262, 22], [438, -256, 27], [388, -250, 27], [338, -254, 23], [289, -259, 25], [241, -258, 26], [192, -251, 24], [145, -237, 27], [100, -224, 33], [57, -204, 36], [12, -183, 40], [-37, -168, 44], [-82, -145, 38], [-113, -105, 29], [-125, -57, 30], [-138, -11, 37], [-146, 36, 38], [-153, 84, 33], [-151, 130, 36], [-150, 180, 38], [-138, 230, 41], [-119, 287, 50], [-80, 333, 49], [-36, 363, 36], [20, 383, 32], [80, 378, 32], [138, 362, 24], [184, 332, 19], [226, 304, 28], [265, 272, 38], [302, 237, 38], [340, 205, 35], [380, 174, 34], [423, 145, 29], [474, 138, 24], [525, 132, 26]];
// the sand between the water and the village: the foot of the bank, then back along the middle of the water
const BANK = [[40, -178], [12, -140], [-8, -95], [-22, -30], [-27, 20], [-24, 75], [-13, 120], [-11, 152], [-24, 184], [0, 212], [45, 236], [100, 246], [160, 240], [205, 224], [250, 214]];
const BED = [...BANK, ...RIVER.slice(12, 32).map(p => [p[0], p[1]]).reverse()];
/** Middle line of the log footbridge, from the village to the far bank */
export const BRIDGE = [[-25, 183], [-33, 190], [-47, 199], [-64, 203], [-81, 208], [-94, 216], [-102, 225], [-108, 237], [-112, 258], [-111, 268], [-123, 286], [-133, 295], [-143, 301], [-158, 305]];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
// distance to a line, less the half width where the points carry one
const toLine = (P, x, z) => {
  let d = 1e9;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], ax = x - a[0], az = z - a[1], aw = a[2] ?? 0;
    const u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, (ax * u + az * v) / (u * u + v * v)));
    const dx = ax - u * t, dz = az - v * t;
    d = min(d, Math.sqrt(dx * dx + dz * dz) - aw - ((b[2] ?? 0) - aw) * t);
  }
  return d;
};
/** Metres from the edge of the water at a place (east and south of MU), below 0 in it */
export const shore = (x, z) => toLine(RIVER, x, z);
/** Whether a mapped way (x, z pairs in world metres) is the log footbridge itself */
export const onBridge = P => { let n = 0; for (let i = 0; i < P.length; i += 2) if (toLine(BRIDGE, P[i] - MU.x, P[i + 1] - MU.z) < 4) n++; return n * 2 > P.length * .8; };
/** Whether a terrain tile (1 km) touches the bend */
export const near = (tx, tz) => tx >= 144 && tx <= 145 && tz >= 92 && tz <= 93;
/** Heights and cover of a terrain tile, changed in place: 3 water, 8 sand, 2 the grass of the village bank */
export function paint(x0, z0, n, cell, heights, cover, lcRiv, uncut) {
  const first = BRIDGE[0], last = BRIDGE[BRIDGE.length - 1];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell - MU.x, z = z0 + j * cell - MU.z, q = j * n + i;
    if (x < -260 || x > 560 || z < -340 || z > 470) continue;
    // Seat each end log on sand. The western end is within one sample
    // of the mapped water, the eastern end used to disappear in the bank.
    if (min(hypot(x - first[0], z - first[1]), hypot(x - last[0], z - last[1])) <= cell) {
      cover[q] = 8;
      heights[q] = LEVEL + SAND + LOG_RISE - END_DROP;
      continue;
    }
    const k = 1 - sm(330, 430, x), d = shore(x, z); // the ends of the bend run into the river as the map draws it
    if (d <= 0) { if (k > 0) { cover[q] = 3; heights[q] += (LEVEL - heights[q]) * k; } continue; }
    // One 40 m WorldCover cell can spill past the traced channel. The
    // generic river cut there depends on which bank fits in this tile.
    // Restore the original slope before shaping the sand on both sides.
    if (k === 1 && d < 40 && lcRiv?.[q]) {
      cover[q] = 8;
      heights[q] = uncut[q];
    }
    const w = heights[q];
    if (inside(BED, x, z)) {
      const bridge = toLine(BRIDGE, x, z);
      const bank = toLine(BANK, x, z), top = LEVEL + SAND + .008 * d;
      cover[q] = 8; heights[q] = top + max(0, min(w - top, 2.5)) * (1 - sm(0, 35, bank)) * sm(8, 26, bridge);
    } else {
      if (d < 40 && k > 0) {
        // The sand is narrow. Blend the slope into the rest of the bank
        // over a full source cell, including on a fast terrain tile.
        if (d < 14) cover[q] = 8;
        heights[q] = w + (min(w, LEVEL + SAND + d * .12) - w) * k * (1 - sm(4, 40, d));
      }
      if (cover[q] === 1 && toLine(BANK, x, z) < 22) cover[q] = 2;
    }
  }
}
