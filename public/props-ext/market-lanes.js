// Covered market streets of Seoul that stand on a mapped street but had no arcade there: Mangwon, Tongin and Yeongcheon markets.
//   line: the middle of the street in game metres [x, z], from the game's own road data (OSM via Overture, ODbL). Which streets are
//   covered, and from where to where, was read off satellite pictures by eye (nothing of them is stored).
//   w and eave: width of the roof and height of its lower edge over the ground in metres, judged by eye (추정).
//   stands: share of the shops that put goods stands out into the street (market-stands.js), open: metres along the line where side streets
//   come in, kept free (0 and 249: the cross streets at both ends). No car parks under these roofs (추정: closed to cars but for deliveries before
//   opening; the traffic graph does not have these streets).
//   Used by market-arcade-look.js (the roofs), traffic-ext/parked-spots.js and scripts/bake-real-shops.mjs (the ground floors along them are shops wall to wall).
export const LANES = [
  { id: 'mangwon', w: 8.4, eave: 6, stands: .8, open: [0, 37, 57, 77, 101, 134, 154, 178, 212, 218, 249], line: [[-6374, 1006.5], [-6364.8, 1041.3], [-6359.4, 1061.6], [-6348.3, 1104], [-6334.7, 1155.7], [-6329, 1178.2], [-6319.4, 1216.1], [-6311.4, 1247.4]] },
  { id: 'tongin', w: 5.6, eave: 5.2, line: [[-630, -1587], [-682.3, -1575.8], [-703.4, -1573.4], [-757.2, -1565.9], [-772.1, -1574.7], [-794.4, -1575.7], [-817.6, -1576.8]] },
  { id: 'yeongcheon', w: 7.6, eave: 5.6, line: [[-1505, -477], [-1478.1, -452.5], [-1439.4, -417.3], [-1410.2, -389.9], [-1402.9, -385], [-1380.6, -361], [-1367.1, -353.9]] },
];
// The two covered alleys of Gwangjang market. Their roof and stalls belong to the street model (gwangjang-street.glb), and no road is stored
//   there, so scripts/bake-real-shops.mjs names every wall along them that opens as a shop. Lines: Overture, as ARCADES in src/districts.js. That the shops stand wall to wall is an estimate (추정).
export const ALLEYS = [
  { id: 'gwangjang', w: 8, line: [[1755.9, -358.4], [1765.5, -360.6], [1786.7, -363.7], [1803.7, -366.1], [1837.5, -371.5], [1854.8, -374.1], [1868.2, -374.8], [1881.5, -375.3], [1930.3, -376.7], [1941.9, -377.2], [1965.7, -378.6], [1986, -380.2], [2017, -385.2], [2033.1, -387.9], [2049.9, -390.7]] },
  { id: 'gwangjang-east', w: 8, line: [[2076.9, -355.6], [2067.7, -367.6], [2058, -380.1], [2049.9, -390.7], [2038.4, -404.5], [2027, -418.2], [2012.7, -435.3], [1982, -472], [1976.2, -480.6]] },
];
// Distance from a point to the middle of a lane, Infinity beyond its two ends.
export function laneDistance(x, z, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
    if (i === 1 && t < 0 || i === line.length - 1 && t > 1) continue;
    const c = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(ax + dx * c - x, az + dz * c - z));
  }
  return best;
}
// Is this point under the roof of a covered alley? Asked for every shop of the country, hence the box (metres of the game) first.
export const underRoof = (x, z) => x > 1750 && x < 2085 && z > -490 && z < -345 && ALLEYS.some(({ w, line }) => laneDistance(x, z, line) < w / 2);
// The lane cut into straight pieces of about `step` metres: [x, z] of every joint.
export function joints(line, step = 8) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.max(1, Math.round(at.at(-1) / step)), out = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = at.at(-1) * k / n;
    while (i < line.length - 1 && at[i] < s) i++;
    const t = (s - at[i - 1]) / (at[i] - at[i - 1]);
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]);
  }
  return out;
}
