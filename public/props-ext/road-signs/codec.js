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

// Keep the baked order for stable distance ties. The baker sorts each kind by
// x, but the format also accepts older or hand-made tiles in another order.
function pack(rows, ox, oz, board) {
  const n = rows.length;
  if (!n) return null;
  // Store decimetres as integers. Convert to world coordinates using the same
  // arithmetic as decodeTile so that exact circle boundaries do not move.
  const data = new Uint32Array(3 * n);
  const labels = new Array(n * (board ? 3 : 1));
  let sorted = true;
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    if (i && r[0] < data[i - 1]) sorted = false;
    data[i] = r[0];
    data[n + i] = r[1];
    // 9 bits for whole degrees, 8 for width and one for the advance board.
    data[2 * n + i] = r[2] | (r[3] << 9) | (board ? r[7] << 17 : 0);
    if (board) {
      labels[3 * i] = r[4];
      labels[3 * i + 1] = r[5];
      labels[3 * i + 2] = r[6];
    } else labels[i] = r[4];
  }
  return { data, labels, n, ox, oz, sorted, board };
}

export function packSigns(id, tile) {
  if (tileError(tile)) throw Error('Bad road sign tile ' + id);
  const [gx, gz] = id.split('_').map(Number);
  return {
    shields: pack(tile.s, gx * TILE, gz * TILE, false),
    boards: pack(tile.b, gx * TILE, gz * TILE, true),
  };
}

// Append in the renderer's existing [distance squared, row, board flag] format.
// Only visible signs need trigonometry or a destination list.
export function collectSigns(group, px, pz, radius, out) {
  if (!group) return;
  const { data, labels, n, ox, oz, sorted, board } = group;
  let lo = 0, hi = n;
  if (sorted) {
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (ox + data[mid] / 10 - px <= -radius) lo = mid + 1;
      else hi = mid;
    }
  }
  for (let i = lo; i < n; i++) {
    const x = ox + data[i] / 10, dx = x - px;
    if (sorted && dx >= radius) break;
    const z = oz + data[n + i] / 10;
    const d = dx * dx + (z - pz) ** 2;
    if (!(d < radius * radius)) continue;
    const code = data[2 * n + i];
    const angle = (code & 511) * RAD;
    const ux = Math.cos(angle), uz = Math.sin(angle), hw = ((code >>> 9) & 255) / 10;
    if (board) {
      const name = labels[3 * i], ref = labels[3 * i + 1], dest = labels[3 * i + 2];
      out.push([d, { x, z, ux, uz, hw, name, ref, dest: dest ? dest.split(';') : [], km: code >>> 17 }, 1]);
    } else out.push([d, [x, z, ux, uz, hw, labels[i]], 0]);
  }
}
