// OSM contributors (ODbL), ways 305677067, 270550732, 305677071 and piers
// 850389024..850389028. Local metres (+x east, +z south), axes fitted to the
// outlines, radii constrained by the published pontoon areas (4881, 3477, 1271 m²).
// Heights and bridge widths: https://www.somesevit.co.kr/kr/company/facilities.do
// Envelope offsets, deck levels and shore grades are estimates.
// Match the area of each 80-sided deck after tessellation.
const pontoon = (x,z,a,area,t) => [x,z,a,area/(40*a*Math.sin(Math.PI/40)),t];
export const islands = [
  pontoon(-36.7, 45, 51.6, 4881, -.96),
  pontoon(56.3, -40.8, 43.4, 3477, -.68),
  pontoon(-44.5, -48.8, 26.4, 1271, -.32),
];

export function oval([x, z, a, b, angle], t, scale = 1) {
  const u = a * Math.cos(t) * scale, v = b * Math.sin(t) * scale;
  return [x + u * Math.cos(angle) - v * Math.sin(angle), z + u * Math.sin(angle) + v * Math.cos(angle)];
}

export const halls = [
  [-34, 44, 39.8, 20, -.96, 27],
  [59.3, -39.8, 24.6, 19.3, -.68, 21],
  [-41, -48.6, 16.4, 11.7, -.32, 13],
];

export function wallPoint(i, t) {
  // The scalloped perimeter below Gavit's overlapping upper petals.
  return oval(halls[i], t, i ? 1 : 1 + .047 * Math.sin(5*t) - .038 * Math.cos(3*t));
}

// First end on the pontoon. Extend the landings to dry ground in the local DEM.
export const spans = [
  [-9, 52, 25, 117, 6, -.33],
  [78, -28.75, 151, -11, 6, -1.32],
  [-1, 24, 37, -12, 6, 0],
  [-29, 3, -40.58, -34.66, 4.3, 0],
  [-22, -53, 31, -47, 4.3, 0],
].map(([x, z, X, Z, w, rise]) => {
  const len = Math.hypot(X - x, Z - z), u = (X - x) / len, v = (Z - z) / len;
  const at = (s, side) => [x + u*s - v*side, z + v*s + u*side];
  const h = s => rise * s / len;
  const pts = [at(0, -w/2), at(len, -w/2), at(len, w/2), at(0, w/2)];
  return { len, w, at, h, pts, slope: [-x*u*rise/len, v*rise/len, -z, u*rise/len] };
});

const ring = (n, fn) => Array.from({length:n}, (_, j) => fn(j * 2 * Math.PI / n));
export const sebitSite = {
  coll: halls.map((hall, i) => ({ pts: ring(40, t => wallPoint(i, t)), h: hall[5] })),
  plat: [
    ...islands.map(o => ({ pts: ring(80, t => oval(o, t)), h: 0 })),
    ...spans.map(({pts, slope}) => ({pts, slope})),
  ],
};
