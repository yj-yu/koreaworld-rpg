// Road sign tiles outside Seoul (public/data/road-signs/{gx}_{gz}.json, scripts/bake-road-signs.mjs). One tile is 16 km square.
//   s: route number signs  [x, z, heading, half road width, id]         id: e10 expressway, n3 national road, p1005 provincial road
//   b: green boards        [x, z, heading, half road width, name, exit number, destinations joined by ';', km ahead]
// x and z are decimetres from the tile's north-west corner, the heading whole degrees (0 = east, 90 = south), the width decimetres.
// Shared by the bake, the tests and the game. No DOM, no three.
export const TILE = 16000;
export const ROUTE = /^[enp][1-9]\d{0,3}$/;
const RAD = Math.PI / 180, SPAN = TILE * 10;

export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
const head = (gx, gz, r) => [Math.round((r.x - gx * TILE) * 10), Math.round((r.z - gz * TILE) * 10), (Math.round(Math.atan2(r.uz, r.ux) / RAD) + 360) % 360, Math.round(r.hw * 10)];

// rows of one tile, in world metres, to the tile's JSON object
export function encodeTile(id, shields, boards) {
  const [gx, gz] = id.split('_').map(Number), order = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || (String(a[4]) < String(b[4]) ? -1 : 1);
  return {
    s: shields.map(r => [...head(gx, gz, r), r.id]).sort(order),
    b: boards.map(r => [...head(gx, gz, r), r.name, r.ref, r.dest, r.km]).sort(order),
  };
}

const place = r => Number.isInteger(r[0]) && r[0] >= 0 && r[0] <= SPAN && Number.isInteger(r[1]) && r[1] >= 0 && r[1] <= SPAN &&
  Number.isInteger(r[2]) && r[2] >= 0 && r[2] < 360 && Number.isInteger(r[3]) && r[3] >= 10 && r[3] <= 200;
const words = (s, n) => typeof s === 'string' && [...s].length <= n && !/[\u00b7\u2013\u2014<>]/.test(s);

// null when the tile is sound, else what is wrong with it
export function tileError(t) {
  if (!Array.isArray(t?.s) || !Array.isArray(t?.b)) return 'no rows';
  for (const r of t.s) if (!Array.isArray(r) || r.length !== 5 || !place(r) || !ROUTE.test(r[4])) return 'shield ' + JSON.stringify(r);
  for (const r of t.b) {
    if (!Array.isArray(r) || r.length !== 8 || !place(r) || !words(r[4], 12) || !words(r[5], 5) || !words(r[6], 29) || (r[7] !== 0 && r[7] !== 1)) return 'board ' + JSON.stringify(r);
    if (!r[4] && !r[6]) return 'empty board ' + JSON.stringify(r);
  }
  return null;
}

// the tile's JSON object to rows in world metres: shields [x, z, ux, uz, hw, id], boards { x, z, ux, uz, hw, name, ref, dest: [], km }
export function decodeTile(id, t) {
  if (tileError(t)) throw Error('Bad road sign tile ' + id);
  const [gx, gz] = id.split('_').map(Number), x = r => gx * TILE + r[0] / 10, z = r => gz * TILE + r[1] / 10, c = r => Math.cos(r[2] * RAD), s = r => Math.sin(r[2] * RAD);
  return {
    shields: t.s.map(r => [x(r), z(r), c(r), s(r), r[3] / 10, r[4]]),
    boards: t.b.map(r => ({ x: x(r), z: z(r), ux: c(r), uz: s(r), hw: r[3] / 10, name: r[4], ref: r[5], dest: r[6] ? r[6].split(';') : [], km: r[7] })),
  };
}
