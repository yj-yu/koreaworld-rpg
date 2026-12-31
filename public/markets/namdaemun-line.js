// Lines of Namdaemun Market in world metres (x east, z south). Small, so that the prop makers can ask for them without loading the market.
//   MAIN: the main street north to south, CROSS: the street from Sungnyemun (OpenStreetMap ways of data/chunks, ODbL).
//   AXIS: middle of the covered part. The map's walls stand 5.2 to 6 m to both sides of it; the roof is on aerial pictures from z 700 to 838.
export const MAIN = [[-55.8, 636.3], [-58.9, 697.4], [-63.6, 779], [-67.5, 842.3], [-69.5, 875.8], [-71.3, 916], [-73.6, 940]];
export const CROSS = [[7, 676.6], [-14.3, 682.5], [-58.9, 697.4], [-94.2, 708.6], [-127.3, 718.3], [-166, 725.7]];
export const AXIS = { x: -58.55, z: 701.5, x1: -63.45, z1: 837 };
const dist = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); } return m; };
/** No poles and overhead wires along the main street: Kakao road view of June 2026 (looked at 2026-12-30). */
export const onNamdaemun = (x, z) => x > -90 && x < -40 && z > 632 && z < 950 && dist(x, z, MAIN) < 9;
/** Under the white roof: its own lamps hang there, so no street lamps. */
export const underArcade = (x, z) => z > 699 && z < 840 && Math.abs(x + 58.55 + (z - 701.5) * .0362) < 6.5;
