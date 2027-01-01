// Cheonggyecheon walkways for the far crowd (청계천 산책로): the walkway at the foot of each channel wall is where people stroll, but
//   the OSM footways there were cut out of the chunks (scripts/trim-cheonggyecheon-paths.mjs: they floated at street level), so the
//   crowd had no line to walk and the stream stood empty, even on a lantern festival evening.
//   This gives each chunk net one footway line per side, down the middle of the walkway (data/cheonggyecheon.json: centre line samples
//   [x, z, wall left, wall right, ...], walkway `walk` m wide inside each wall). ambient-crowd yardChains turns them into far crowd
//   chains (flag low: below street level, so no pavement test and no hop up the wall onto the pavement; ys: the walkway height, which the
//   ground under a point must match).
//   Under a road or foot bridge the terrain lookup returns the deck, so the walkway height comes from the channel data itself
//   (walkwayY) and the lines run on under the bridges.
//   Simplification: people do not use the stairs and ramps (the channel has none modelled), so nobody changes level.
// How busy: the city counts about 330 million visits in the 20 years to 2025 and 190 million in the first 10 (Seoul city media hub,
//   mediahub.seoul.go.kr/archives/2015852), so about 14 million a year lately, 38,000 a day. Estimates from here: 40 minutes a
//   visit, 16 open hours, spread evenly over both walkways of the 5.8 km restored channel (11.7 km): about .137 people per metre on
//   an average open hour, 3.8 times the park path base (ambient-crowd parkPerM, .036), whose hour, weekend, month and rain shape
//   the stream follows. The downtown end is busier than the far end in reality; not modelled.
export const STREAM_K = 3.8;
// Seongbukcheon (data/seongbukcheon.json) is a neighbourhood stream: a third of that, an estimate without a count. Its path runs on one
//   side at a time (wk: width of the strip under each wall).
export const QUIET_K = 1.3;
/** Walkway height at (x, z) from the channel data, also under the bridges; NaN outside the channel walls. */
export function walkwayY(D) {
  const S = D?.s || [], K = 25, B = D?.walkGrid || new Map(), k = (a, b) => a * 65536 + b;
  if (!D?.walkGrid) S.forEach((s, i) => { const q = k(Math.floor(s[0] / K), Math.floor(s[1] / K)); (B.get(q) || B.set(q, []).get(q)).push(i); });
  return (x, z) => {
    const cx = Math.floor(x / K), cz = Math.floor(z / K); let best = -1, bd = 1e18;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = B.get(k(cx + a, cz + b)); if (L) for (const i of L) { const d = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (d < bd) { bd = d; best = i; } } }
    if (best < 0) return NaN;
    const s = S[best]; return bd <= (Math.max(s[2], s[3]) + 1) ** 2 ? s[4] - D.depth + .4 : NaN;
  };
}
export function streamWalks(D, tx, tz, CS = 500) {
  const out = [], S = D?.s; if (!S?.length) return out;
  const X0 = tx * CS - 6, Z0 = tz * CS - 6, X1 = X0 + CS + 12, Z1 = Z0 + CS + 12, full = D.walk || 3.5;
  let start = 0, end = S.length;
  const grid = D.walkGrid;
  if (grid) {
    // The player already has the watercourse index. Both walking strips
    // lie within one 25 m cell of the centreline. Include the full run
    // between the first and last possible point, even on a bend.
    const [l, t, r, b] = D.walkBounds;
    if (r < X0 || l > X1 || b < Z0 || t > Z1) return out;
    start = S.length; end = 0;
    for (let x = Math.floor(X0 / 25) - 1; x <= Math.floor(X1 / 25) + 1; x++) {
      for (let z = Math.floor(Z0 / 25) - 1; z <= Math.floor(Z1 / 25) + 1; z++) {
        const ids = grid.get(x * 65536 + z);
        if (ids) {
          start = Math.min(start, ids[0]);
          end = Math.max(end, ids[ids.length - 1] + 1);
        }
      }
    }
    if (start >= end) return out;
  }
  for (const sd of [1, -1]) {
    let pts = [], ys = [];
    const flush = () => { if (!pts.length) return; if (pts.length > 2) out.push({ pts, ys, c: 7, w: full, low: 1, pk: D.at ? QUIET_K : STREAM_K }); pts = []; ys = []; };
    for (let i = start; i < end; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, P = S[i], wk = D.wk ? D.wk[sd > 0 ? 0 : 1][i] / 10 : full;
      if (wk < full - .5) { flush(); continue; } // only a footing under this wall
      if (!D.at && D.mouth?.some(([a, b, g]) => g === sd && i * (D.step || 5) > a && i * (D.step || 5) < b)) { flush(); continue; } // a tributary runs in: open water
      const o = sd * ((sd > 0 ? P[2] : P[3]) - wk / 2), x = P[0] - (b[1] - a[1]) / L * o, z = P[1] + (b[0] - a[0]) / L * o;
      if (x < X0 || x > X1 || z < Z0 || z > Z1) { flush(); continue; }
      pts.push([+x.toFixed(2), +z.toFixed(2)]); ys.push(+(P[4] - D.depth + .4).toFixed(2)); // walkway height (src/cheonggyecheon.js)
    }
    flush();
  }
  return out;
}

// Only test the neighbourhood when the active sidewalk nets change. In
// normal play these are the same bounds and centreline samples the player
// uses. Standalone crowds can still load the two surveys near the streams.
export function streamArea(banks, load, ready, size = 500) {
  const shared = banks?.length === 2;
  const boxes = shared ? banks.map(d => d.walkBounds) : [[0, -2800, 6600, 1600]];
  const byStream = ({ tx, tz }) => {
    const x = tx * size, z = tz * size;
    for (const [l, t, r, b] of boxes) {
      if (x - 6 <= r && x + size + 6 >= l && z - 6 <= b && z + size + 6 >= t) return true;
    }
    return false;
  };
  let checked = false, on = false, pending;
  function clear() {
    if (!on) return;
    on = false;
    pending?.abort(); pending = null;
    ready(null);
  }
  function visit(nets, changed = true) {
    if (checked && !changed) return;
    checked = true;
    if (!nets.some(byStream)) return clear();
    if (on) return;
    on = true;
    if (shared) return ready(banks);
    const job = pending = new AbortController();
    load(job.signal).then(d => {
      if (pending !== job) return;
      pending = null; ready(d);
    }, () => {
      if (pending === job) { pending = null; on = false; }
    });
  }
  // Returning from a shop or high flight can re-use the same nets.
  function leave() { checked = false; clear(); }
  return { byStream, visit, leave };
}
