// Corrections to the mapped beaches of Jeju, read from Sentinel-2 pictures (Copernicus, free and open; 10 m, 2026-05-06 and 2026-10-28; only
// the lines and colours below were kept). Metres from the centre of the beach, as in public/props/beaches-data.js. Lines are good to about 10 m.
//   coast  a stretch of the mapped coast is replaced: the first and last point are the nearest corners of the mapped line
//   sand   sand rings in place of the mapped ones (with some 24 m of sea bed in front, like the others)
//   dry    more dry sand than the raw file knows
//   rocks  rings of basalt [height 0 to 1, x, z, ...]; low ones are awash. Places from the pictures, outlines and heights estimated
//   lit    the ground of the game draws the sand of this beach (rows in public/beach/sites/jeju.js), so only its basalt is laid on top
const blob = (h, x, z, a, b = a, turn = 0) => [h, ...[...Array(9)].flatMap((_, i) => { const t = i / 9 * 6.2832, r = .75 + .75 * Math.abs(Math.sin(i * 2.4 + x)), u = Math.cos(t) * a * r, v = Math.sin(t) * b * r; return [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)].map(q => Math.round(q * 10) / 10); })];
const GEUMNEUNG = [-520, 511, -495, 513, -450, 511, -403, 499, -340, 467, -295, 426, -260, 397, -247, 369, -241, 339, -247, 313, -262, 300, -267, 284, -255, 241, -238, 232, -222, 270, -217, 310, -214, 350, -220, 392, -245, 424, -280, 455, -315, 478, -360, 506, -400, 519, -440, 521, -480, 520, -512, 517];
export const FIXES = {
  // OpenStreetMap draws the coast along the back of the sand here, so all of the beach lay in the sea
  jungmun: {
    coast: [-282, 74, -262, 58, -220, 54, -165, 45, -118, 34, -90, 23, -60, 17, 0, 9, 50, 3, 100, -4, 130, -6, 190, 0, 235, 10, 255, 20, 264, 42],
    lit: true,
  },
  // Hyeopjae is a point on the map. Its sand goes on to the south-west as Geumneung beach
  hyeopjae: {
    sand: [
      [-255.2, 240.6, -197.3, 193.7, -167.3, 143.6, -127.4, 93.8, -82.3, 68.7, -45.3, 23.7, -17.8, 1.1, 20, 28, 48, 54, 62, 30, 87.7, 3.7, 132.6, -26.3, 162.7, -41.3, 188.7, -88.3, 156.6, -109, 157.7, -121.5, 167, -130.6, 136.2, -150.3, 132.4, -113, 97.5, -89.2, 77.1, -84.1, 66.8, -83, 63.5, -89.7, 61.6, -96.5, 65.1, -105.2, 49.9, -135.6, 7, -127.5, .2, -117.3, -9.5, -122.8, -22.8, -92.9, -42.8, -87.6, -53.3, -83.2, -70.6, -79, -89.2, -61.9, -122.6, -24.7, -104.4, 3.5, -99.7, 23.1, -111.2, 24.7, -130.1, 49.4, -136.5, 66.1, -144, 73.2, -152.4, 78.5, -168.4, 81.3, -191, 92.8, -199.5, 112.2, -203.7, 138, -201.6, 146.2, -202.7, 147.8, -215.3, 153.8, -233.6, 175.9, -231.1, 185.6, -262.9, 199.2, -291.5, 216.3, -287.9, 237],
      [-287.9, 237, -318.8, 259.5, -308.4, 302.1, -287, 313, -266, 325, -262, 340, -268, 362, -284, 382, -313, 408, -355, 446, -411, 474, -455, 486, -500, 488, -526, 486, -520, 511, ...GEUMNEUNG.slice(GEUMNEUNG.indexOf(-238))],
    ],
    dry: [GEUMNEUNG],
    rocks: [
      blob(.35, -47, -50, 9, 6), blob(.4, -41, -31, 11, 8, .4), blob(.3, -31, -3, 9, 6, -.5), blob(.4, -57, 8, 5, 13), blob(.45, 28, -95, 12, 8), blob(.35, -70, -62, 10, 6, -.7),
      blob(.25, -108, -28, 9, 12), blob(.2, -122, 2, 10, 8), blob(.25, -146, 25, 12, 9), blob(.3, -163, 56, 10, 13), blob(.25, -148, 84, 9, 8), blob(.25, -190, 92, 12, 9), blob(.25, -224, 132, 11, 14), blob(.2, -214, 168, 10, 9), blob(.3, -310, 212, 16, 9), blob(.3, -330, 290, 8, 13), blob(.25, 98, -124, 9, 7), blob(.2, 78, -140, 8, 5), blob(.25, -18, -90, 13, 7),
    ],
    lit: true,
  },
  hamdeok: { lit: true },
  woljeong: { lit: true },
};
/** row: one entry of BEACHES. Returns the corrected row; correcting it again changes nothing */
export function corrected(row) {
  const F = FIXES[row[0]]; if (!F) return row;
  const [id, c, tone, basalt, sand, land, rocks, box] = row, near = (R, x, z) => { let b = 0, m = Infinity; for (let i = 0; i < R.length; i += 2) { const d = Math.hypot(R[i] - x, R[i + 1] - z); if (d < m) { m = d; b = i; } } return b; };
  let L = land;
  if (F.coast) L = land.map((R, k) => {
    if (k) return R;
    const C = F.coast, n = C.length, a = near(R, C[0], C[1]), b = near(R, C[n - 2], C[n - 1]), step = b > a ? b - a : a - b, line = b > a ? C : C.reduce((o, _, i) => i % 2 ? o : [C[i], C[i + 1], ...o], []);
    const lo = Math.min(a, b), hi = Math.max(a, b); if (step > R.length / 2) throw Error('coast of ' + id + ' runs over the start of the ring');
    return [...R.slice(0, lo), ...line, ...R.slice(hi + 2)];
  });
  return [id, c, tone, basalt, F.sand || sand, L, F.rocks ? F.rocks.map(r => r.slice(1)) : rocks, box, { lit: F.lit, ...(F.rocks ? { low: F.rocks.map(r => r[0]) } : {}) }];
}
