// The tidal flats of the west and south coast. They come up and go under with the tide of public/nature/tides.js, at the hour and date of the game.
//   No mesh, no draw and no texture of its own: the heights of the flats go into the unused quarter of the picture of sea.js, 256 x 256 cells of 20 m.
//   The ground shader (the `sea` parts of data/shaders/streamer-shaders/terrain.*.glsl) shows mud, creeks and pools wherever the ground is higher than the water.
//   ESTIMATED: how far each flat reaches (FLATS, by eye from public maps and the usual slope of mud and sand), its relief, every creek. No sea chart is used.
//   Water keeps its place in the world, so a boat may stand on the mud, as at any pier of the west coast. Walkers: flat-walk.js.
import { between, reach, level, tidePorts, turns } from './tides.js';
import { gameNow } from '../lib/game-day.js';
import { PORTS } from '../harbours/ports.js';

const { min, max, hypot, floor, round } = Math;
export const S = 256;
export const CELL = 20;
/** [name, latitude, longitude, radius km, metres from the high to the lowest water line, share of mud] */
export const FLATS = [
  ['Ganghwa, south', 37.595, 126.42, 9, 4200, 1], ['Yeongjongdo', 37.49, 126.46, 9, 3400, 1], ['Jangbongdo', 37.53, 126.31, 6, 2600, .6], ['Songdo', 37.39, 126.60, 7, 3200, 1],
  ['Siheung, Daebudo', 37.27, 126.62, 11, 2600, .9], ['Hwaseong Maehyang-ri', 37.05, 126.72, 10, 2600, .9], ['Garorim Bay', 36.90, 126.36, 10, 1900, .95], ['Anmyeondo', 36.50, 126.31, 11, 700, .15],
  ['Cheonsu Bay', 36.56, 126.46, 9, 1400, .95], ['Daecheon', 36.32, 126.50, 5, 520, .1], ['Seocheon', 36.08, 126.58, 9, 2400, .75], ['Saemangeum, outside', 35.80, 126.45, 11, 700, .3],
  ['Gomso Bay', 35.57, 126.60, 9, 2600, .9], ['Gochang, Yeonggwang', 35.40, 126.42, 10, 2400, .6], ['Hampyeong Bay', 35.13, 126.38, 9, 1800, 1], ['Muan', 34.95, 126.33, 10, 1700, 1],
  ['Jeungdo', 35.00, 126.14, 9, 2000, .95], ['Aphaedo, Amtaedo', 34.85, 126.20, 14, 1700, 1], ['Bigeumdo, Dochodo', 34.72, 125.98, 11, 1200, .7], ['Haenam, Jindo', 34.52, 126.35, 13, 1100, .9],
  ['Gangjin Bay', 34.52, 126.79, 8, 1700, 1], ['Deungnyang Bay', 34.67, 127.12, 12, 1500, 1], ['Yeoja and Suncheon Bay', 34.84, 127.49, 11, 2600, 1], ['Gwangyang Bay', 34.92, 127.78, 7, 700, .8],
  // Beaches of sand inside or beside the mud: 200 m of sand at low water at Eurwangni is documented, the other two are estimates
  ['Eurwangni beach', 37.447, 126.370, 1.5, 200, .15], ['Mallipo beach', 36.788, 126.140, 2, 230, .05], ['Byeonsan beach', 35.680, 126.528, 2, 260, .2],
  ['Sacheon Bay', 34.99, 128.02, 7, 1300, .95], ['Nakdong estuary', 35.06, 128.90, 4.5, 1100, .3],
  // Dadaepo beside it: 1.5 m deep 300 m out, but no mud. The bay on its east side is a harbour shore.
  ['Dadaepo', 35.0455, 128.9635, .55, 130, 0],
];
const step = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** { width, mud }: metres that fall dry at the lowest water and share of mud, for a place with a tide of `range` metres */
export function flatAt(lat, lon, range) {
  // Where no flat is known: a shore of 1 in 22, so 180 m off Taean and nothing to see on the east coast
  let width = range < 1 ? 0 : range * 22;
  let mud = .6;
  let all = 0;
  let w0 = 0;
  let m0 = 0;
  // The 32 x 32 placement grid only touches a few of these regions.
  for (const region of FLATS) {
    const km = region[3], north = (lat - region[1]) * 111;
    if (Math.abs(north) > 1.5 * km) continue;
    const east = (lon - region[2]) * 88.8;
    if (Math.abs(east) > 1.5 * km) continue;
    const d = hypot(north, east) / km;
    if (d > 1.5) continue;
    const k = 1 - step(.8, 1.5, d);
    const near = k / (d * d + .05);
    all = max(all, k);
    w0 += near * region[4];
    m0 += near * region[5];
    mud += near;
  }
  const sum = mud - .6;
  if (!sum) return { width, mud: .6 };
  width += (w0 / sum - width) * all;
  return { width, mud: .6 + (m0 / sum - .6) * all };
}

/** Largest value within `r` cells, in two passes */
function widest(a, n, r) {
  const t = new Float32Array(n * n);
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 0; for (let k = max(0, i - r); k <= min(n - 1, i + r); k++) m = max(m, a[j * n + k]); t[j * n + i] = m; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 0; for (let k = max(0, j - r); k <= min(n - 1, j + r); k++) m = max(m, t[k * n + i]); out[j * n + i] = m; }
  return out;
}

/**
 * Writes the flats into the picture of sea.js, right of its wide map. Red: 0 at the shore to 255 at the lowest water, green: mud, blue: creeks, alpha: a flat at all.
 * near, far: metres to the shore of a point; sand: share of sand on the nearest shore; place(x, z) -> { width, mud }
 */
export function* paint(data, { N, X, Z, near, sand, place }) {
  const B = 32; // the big picture, on cells of 160 m
  const reachOf = new Float32Array(B * B);
  const wide = new Float32Array(B * B);
  const mud = new Float32Array(B * B);
  for (let j = 0; j < B; j++) {
    for (let i = 0; i < B; i++) {
      const x = X + (i + .5) * 160;
      const z = Z + (j + .5) * 160;
      const f = place(x, z);
      wide[j * B + i] = f.width * (1 - harbour(x, z));
      mud[j * B + i] = f.mud;
      reachOf[j * B + i] = min(9000, max(0, near(x, z)));
    }
    if ((j & 7) === 7) yield;
  }
  // The middle of a strait stays under water, however wide the flats of the region are
  const open = widest(reachOf, B, 7);
  yield;
  for (let k = 0; k < B * B; k++) wide[k] = min(wide[k], open[k] * .72);
  const at = (a, p, s, t) => (a[p] * (1 - s) + a[p + 1] * s) * (1 - t)
                          + (a[p + B] * (1 - s) + a[p + B + 1] * s) * t;
  for (let j = 0; j < S; j++) {
    const z = Z + j * CELL;
    const v = max(0, min(B - 1.001, j / 8 - .5));
    const row = floor(v) * B, t = v - floor(v);
    for (let i = 0; i < S; i++) {
      const o = ((N + j) * N + S + i) * 4;
      const x = X + i * CELL;
      const u = max(0, min(B - 1.001, i / 8 - .5));
      const p = row + floor(u), s = u - floor(u);
      const grains = sand(x, z);
      // bare soil at the shore reads as a beach. On the great mud flats the mud begins right below it
      const region = at(mud, p, s, t);
      const soft = region * (1 - .6 * grains * (1 - step(.7, .95, region)));
      const w = at(wide, p, s, t) * (.45 + .55 * step(.1, .5, soft));
      const d = near(x, z);
      const flat = step(20, 60, w);
      data[o] = w > 1 ? round(max(0, min(1, d / w)) * 255) : 255;
      data[o + 1] = round(soft * 255);
      data[o + 2] = round(step(.35, .8, soft) * step(250, 900, w) * 255);
      data[o + 3] = round(flat * 255);
    }
    if ((j & 15) === 15) yield;
  }
}
/** 1 at the berth of a passenger harbour, dredged for its ships, to 0 at 900 m */
export function harbour(x, z) {
  let k = 0;
  for (const id in PORTS) {
    const at = PORTS[id].at, dx = at[0] - x;
    if (Math.abs(dx) >= 900) continue;
    const dz = at[1] - z;
    if (Math.abs(dz) < 900) k = max(k, 1 - step(350, 900, hypot(dx, dz)));
  }
  return k;
}

// Solo play normally leaves hour unset. The minimap follows the current
// citizen or the freely running clock. Preserve online and debug time.
export function fieldHour(game) {
  const fixed = game?.hour;
  if (Number.isFinite(fixed)) return fixed;
  const h = typeof game?.clockH === 'function' ? game.clockH() : game?.clockH;
  return Number.isFinite(h) ? h : undefined;
}

/** The moment the tide is read for: the date of the game, or today, at the hour of its clock */
export function moment(game, now = gameNow()) {
  const hour = fieldHour(game);
  if (!Number.isFinite(hour)) return now;
  return now + (hour - ((now / 36e5 + 9) % 24)) * 36e5;
}

export function createTidalFlats(env) {
  let parts = null;
  const stats = { share: 0, range: 0, metres: 0 };
  return {
    stats,
    /** Reads the partial tides of a place. Returns place(x, z) for paint(), or null where the tide is too small to see */
    async settle(origin, x, z) {
      const list = await tidePorts(env.json);
      if (!list) { parts = null; return null; }
      const spot = (a, b) => [origin.lat - b / origin.kz, origin.lon + a / origin.kx];
      parts = between(list, ...spot(x, z));
      const range = 2 * reach(parts);
      stats.range = range;
      if (range < 1) { parts = null; return null; }
      return (a, b) => flatAt(...spot(a, b), range);
    },
    /** The next high or low water: { ms, level, high }, or null away from the tide */
    next(game) {
      if (!parts) return null;
      const now = moment(game);
      return turns(parts, now, now + 468e5).find(t => t.ms > now) || null;
    },
    /** Level of the water for the shader: [0 lowest to 1 highest water, range in metres, 0, on] */
    now(game) {
      if (!parts) return [1, 0, 0, 0];
      const high = reach(parts);
      stats.metres = level(parts, moment(game));
      stats.share = max(0, min(1, .5 + stats.metres / high / 2));
      return [stats.share, 2 * high, 0, 1];
    },
  };
}
