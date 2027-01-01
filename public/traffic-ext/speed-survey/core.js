// The posted limit of a road piece, read from the samples of the speed tiles (codec.js). No DOM, no three.
//
// A point on a road with direction (ux, uz) takes the sample that lies on the same line: within ALONG m along the road,
// SIDE m across it and TURN heading steps. The samples stand on the game's own road middles, so a road finds its own
// within a metre or two; SIDE keeps a parallel street from borrowing the limit of the main road beside it.
// A road piece (a graph edge) is probed every PROBE m. It takes the most common limit when at least half of its probes
// found one (the lower limit on a tie), otherwise none: the caller keeps its estimate.
import { TILE, CELL, SIDE as CELLS, HEADINGS, headingOf } from './codec.js';

export const ALONG = 32, SIDE = 6, TURN = 2, PROBE = 40;

// tileAt(gx, gz) -> decoded tile or null. Returns km/h, 0 when no sample fits.
export function limitAt(tileAt, x, z, ux, uz) {
  const h = headingOf(ux, uz);
  let best = 0, score = Infinity;
  for (let cz = Math.floor((z - ALONG) / CELL); cz <= Math.floor((z + ALONG) / CELL); cz++) for (let cx = Math.floor((x - ALONG) / CELL); cx <= Math.floor((x + ALONG) / CELL); cx++) {
    const t = tileAt(Math.floor(cx * CELL / TILE), Math.floor(cz * CELL / TILE));
    if (!t) continue;
    const x0 = cx * CELL, z0 = cz * CELL, c = (cz - Math.floor(z0 / TILE) * CELLS) * CELLS + cx - Math.floor(x0 / TILE) * CELLS, d = t.data;
    for (let i = t.start[c] * 3, end = t.start[c + 1] * 3; i < end; i += 3) {
      const turn = Math.abs((d[i + 2] >> 4) - h);
      if (Math.min(turn, HEADINGS - turn) > TURN) continue;
      // the middle of the metre the sample was rounded down to
      const dx = x0 + d[i] + .5 - x, dz = z0 + d[i + 1] + .5 - z, along = Math.abs(dx * ux + dz * uz), across = Math.abs(dz * ux - dx * uz);
      if (along > ALONG || across > SIDE) continue;
      const s = along + across * 4;
      if (s < score) { score = s; best = (d[i + 2] & 15) * 10; }
    }
  }
  return best;
}

// pts: [x0, z0, x1, z1, ...] of one road piece. Returns km/h or 0.
export function edgeLimit(tileAt, pts) {
  let L = 0;
  for (let i = 2; i + 1 < pts.length; i += 2) L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
  if (!(L > 0)) return 0;
  const n = Math.max(1, Math.round(L / PROBE)), votes = new Map();
  let found = 0, k = 0, at = L / n / 2, run = 0;
  for (let i = 2; i + 1 < pts.length && k < n; i += 2) {
    const ax = pts[i - 2], az = pts[i - 1], l = Math.hypot(pts[i] - ax, pts[i + 1] - az);
    if (!l) continue;
    const ux = (pts[i] - ax) / l, uz = (pts[i + 1] - az) / l;
    for (; k < n && at <= run + l + 1e-6; k++, at += L / n) {
      const v = limitAt(tileAt, ax + ux * (at - run), az + uz * (at - run), ux, uz);
      if (v) { found++; votes.set(v, (votes.get(v) || 0) + 1); }
    }
    run += l;
  }
  if (found * 2 < n) return 0;
  let best = 0, most = 0;
  for (const [v, c] of votes) if (c > most || c === most && v < best) { best = v; most = c; }
  return best;
}

// Puts the posted limit on the street graph edges from index `from`: e.vl (m/s) and e.vo true (a posted value, not an
// estimate), as carjack/street-traffic.js does for Seoul. curve(e) is the comfortable speed of the edge's tightest bend
// in m/s (regional.js), kept only where it is below the limit. Returns how many edges took a posted limit.
export function applyLimits(edges, from, tileAt, curve) {
  let n = 0;
  for (let i = from; i < edges.length; i++) {
    const e = edges[i];
    if (!e || e.dead || !e.pts) continue;
    const kmh = edgeLimit(tileAt, e.pts);
    if (!kmh) continue;
    e.vl = kmh / 3.6; e.vo = true; n++;
    const vc = curve ? curve(e) : 0;
    e.vc = vc && vc < e.vl ? vc : 0;
  }
  return n;
}
