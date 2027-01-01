// Surveyed height of a road at a place. Lanes of other levels cross and run beside it, so a lane counts only when it lies
// on the road and runs along it, and heights more than a storey apart are kept as separate levels.
import { TUNNEL, UNDERPASS, isRaised } from './survey-links.mjs';

const { hypot, abs } = Math;
const LEVEL = 2.5, ALONG = .92;
const median = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };

// Lane samples: [x, z, height, ux, uz, type]
export function laneSamples(P, type, step = 6) {
  const out = []; let last = null;
  for (let i = 0; i < P.length; i++) {
    if (last && i < P.length - 1 && hypot(P[i][0] - last[0], P[i][1] - last[1]) < step) continue;
    const a = P[i ? i - 1 : 0], b = P[i ? i : 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    last = P[i]; out.push([...P[i], (b[0] - a[0]) / l, (b[1] - a[1]) / l, type]);
  }
  return out;
}

// Levels at (x, z) for a road along (ux, uz): [{ y, n, raised }], most lanes first.
export function levelsAt(lanes, x, z, ux, uz, reach) {
  const hit = [];
  for (const s of lanes.near(x, z, reach + 6)) {
    if (s[5] === TUNNEL || s[5] === UNDERPASS || abs(s[3] * ux + s[4] * uz) < ALONG) continue;
    const dx = s[0] - x, dz = s[1] - z;
    if (abs(dx * -uz + dz * ux) > reach || abs(dx * ux + dz * uz) > 7) continue;
    hit.push(s);
  }
  hit.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const s of hit) { const g = out.at(-1); if (g && s[2] - g.top < LEVEL) { g.Y.push(s[2]); g.top = s[2]; g.up += isRaised(s[5]); } else out.push({ Y: [s[2]], top: s[2], up: +isRaised(s[5]) }); }
  return out.map(g => ({ n: g.Y.length, raised: g.up / g.Y.length, y: median(g.Y) })).sort((a, b) => b.n - a.n);
}

// Heights along a deck, one per place of walk(). A gap up to maxGap is bridged by a straight line, a longer one ends the try.
export function deckHeights(lanes, places, width, maxGap = 60) {
  const Y = new Array(places.length).fill(null); let raised = 0, seen = 0, last = null;
  const pick = (i, prev) => {
    const [x, z, ux, uz] = places[i], G = levelsAt(lanes, x, z, ux, uz, width / 2 + 2.5);
    if (!G.length) return null;
    const up = G.filter(g => g.raised > .5), C = up.length ? up : G;
    return prev === null ? C.length > 1 ? undefined : C[0] : C.reduce((a, b) => abs(b.y - prev) < abs(a.y - prev) ? b : a);
  };
  // Start where only one level is possible, then follow it both ways.
  let start = -1; for (let i = 0; i < places.length && start < 0; i++) if (pick(i, null)) start = i;
  if (start < 0) return null;
  for (const [from, to, d] of [[start, places.length, 1], [start - 1, -1, -1]]) {
    if (d < 0) last = Y[start];
    for (let i = from; i !== to; i += d) { const g = pick(i, last); if (g && (last === null || abs(g.y - last) < 6)) { Y[i] = last = g.y; seen++; raised += g.raised > .5; } }
  }
  for (let i = 0, a = -1; i <= Y.length; i++) {
    if (i < Y.length && Y[i] === null) continue;
    if (i - a > 1) {
      const s0 = a < 0 ? places[0][4] : places[a][4], s1 = i < Y.length ? places[i][4] : places.at(-1)[4];
      if (s1 - s0 > maxGap) return null;
      for (let k = a + 1; k < i; k++) Y[k] = a < 0 ? Y[i] : i === Y.length ? Y[a] : Y[a] + (Y[i] - Y[a]) * (places[k][4] - s0) / (s1 - s0);
    }
    a = i;
  }
  return { Y, raised: raised / seen, seen: seen / places.length };
}
