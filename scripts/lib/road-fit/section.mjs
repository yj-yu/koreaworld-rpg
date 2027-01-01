// The surveyed cross section of a chain at each station, then one steady width a stretch and a smooth line.
import { STATION } from './chains.mjs';

const { abs, min, max, round } = Math;
export const HALF_LANE = 1.6, GUTTER = .6;   // from the outer lane's centre to its edge line, and on to the kerb
const WINDOW = 12;                           // metres along the road that count for a station
const GAP = 5, MEDIAN_MOST = 9;              // between neighbouring lane centres, and across the centre line
const LEVEL = .5, NARROW = 6, WIDE = 46;     // the widths a stretch can have
const UNSEEN = .5;                           // how strongly a place without survey keeps the drawn width
const CHANGE = 26, CHANGE_AT_NODE = 9;       // what a change of width must win, in metres times stations

const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

// Neighbouring lanes round the one nearest to where this side's traffic belongs.
function group(lanes, from) {
  if (!lanes.length) return null;
  lanes.sort((a, b) => a - b);
  let k = 0; lanes.forEach((d, i) => { if (abs(d - from) < abs(lanes[k] - from)) k = i; });
  let a = k, b = k;
  while (a && lanes[a] - lanes[a - 1] < GAP) a--;
  while (b < lanes.length - 1 && lanes[b + 1] - lanes[b] < GAP) b++;
  return [lanes[a], lanes[b]];
}

// [width, centre right of the axis] per station, null where the survey does not show the whole carriageway.
export function sections(ch, stations, claims) {
  const rows = [...claims].sort((a, b) => a[0] - b[0]), out = []; let i = 0;
  for (const s of stations) {
    while (i < rows.length && rows[i][0] < s - WINDOW) i++;
    const with_ = [], against = [];
    for (let j = i; j < rows.length && rows[j][0] <= s + WINDOW; j++) (rows[j][2] > 0 ? with_ : against).push(rows[j][1]);
    const f = group(with_, ch.oneWay ? 0 : 1.6), b = ch.oneWay ? f : group(against, -1.6);
    // Traffic keeps right, so the lanes against the line lie left of those along it. A wide median means two carriageways.
    if (!f || !b || !ch.oneWay && !(b[1] < f[0] - 1.5 && f[0] - b[1] < MEDIAN_MOST)) { out.push(null); continue; }
    out.push([f[1] - b[0] + 2 * (HALF_LANE + GUTTER), (f[1] + b[0]) / 2]);
  }
  return out;
}

// One width a stretch: the cheapest walk through the widths, paying for every metre off the survey and for every change.
// free: stations where a change costs little, because a junction hides it. sure: stations that keep the old width.
export function steadyWidths(old, rows, free, sure = []) {
  const W = []; for (let w = NARROW; w <= WIDE; w += LEVEL) W.push(w);
  const near = W.reduce((k, w, i) => abs(w - old) < abs(W[k] - old) ? i : k, 0);
  let cost = W.map(() => 0); const from = [];
  rows.forEach((r, k) => {
    const least = cost.indexOf(min(...cost)), jump = cost[least] + (free[k] ? CHANGE_AT_NODE : CHANGE), step = new Uint8Array(W.length);
    cost = W.map((w, i) => { const stay = !k || cost[i] <= jump; step[i] = stay ? i : least; return (stay ? cost[i] : jump) + (sure[k] ? abs(i - near) * 50 : r ? min(6, abs(w - r[0])) : abs(i - near) * LEVEL * UNSEEN); });
    from.push(step);
  });
  let i = cost.indexOf(min(...cost)); const out = new Array(rows.length);
  for (let k = rows.length - 1; k >= 0; k--) { out[k] = W[i]; i = from[k][i]; }
  return out;
}

// The centre line: a running median, fading out over 40 m where the survey ends, kept inside [lo, hi] and never turning
// faster than SLOPE. still: stations that must not move.
const SLOPE = .06, FADE = 4;
export function smoothLine(rows, lo, hi, still) {
  const n = rows.length, raw = new Float64Array(n).fill(NaN);
  for (let k = 0; k < n; k++) { const v = []; for (let j = max(0, k - 2); j <= min(n - 1, k + 2); j++) if (rows[j]) v.push(rows[j][1]); if (v.length > 1) raw[k] = median(v); }
  const C = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    if (!Number.isNaN(raw[k])) { C[k] = raw[k]; continue; }
    let a = k, b = k; while (a >= 0 && Number.isNaN(raw[a])) a--; while (b < n && Number.isNaN(raw[b])) b++;
    const fa = a < 0 ? 0 : max(0, 1 - (k - a) / FADE), fb = b >= n ? 0 : max(0, 1 - (b - k) / FADE);
    C[k] = a >= 0 && b < n && b - a <= 2 * FADE ? raw[a] + (raw[b] - raw[a]) * (k - a) / (b - a) : fa >= fb ? fa * (raw[a] || 0) : fb * raw[b];
  }
  for (let k = 0; k < n; k++) C[k] = still[k] ? 0 : max(lo[k], min(hi[k], C[k]));
  // Between the steepest line above and the steepest below. A still station pulls both to nothing.
  const up = Float64Array.from(C), down = Float64Array.from(C), d = SLOPE * STATION;
  for (let k = 1; k < n; k++) { up[k] = min(up[k], up[k - 1] + d); down[k] = max(down[k], down[k - 1] - d); }
  for (let k = n - 2; k >= 0; k--) { up[k] = min(up[k], up[k + 1] + d); down[k] = max(down[k], down[k + 1] - d); }
  for (let k = 0; k < n; k++) C[k] = (up[k] + down[k]) / 2;
  const cap = new Float64Array(n).fill(Infinity);
  for (let k = 0; k < n; k++) { if (still[k]) cap[k] = 0; if (k) cap[k] = min(cap[k], cap[k - 1] + d); }
  for (let k = n - 2; k >= 0; k--) cap[k] = min(cap[k], cap[k + 1] + d);
  return C.map((v, k) => round(max(-cap[k], min(cap[k], v)) * 100) / 100);
}
