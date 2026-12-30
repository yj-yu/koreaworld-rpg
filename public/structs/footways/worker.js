// Builder side: the measured width of every pavement row, and the cycle track in it. The builder lays its band as before, one
// inner and one outer point a row; here the outer points move to the measured width and the rows are told where the track runs.
// Nothing is added to the mesh, so people, colliders and props find the very pavement that is drawn.
import { along, candidates, prepare, sameLine, sideAt } from './match.js';
const { abs, hypot, max, min } = Math;

const STEP = .8;      // metres between the places tested across a pavement
const LEAST = 1;      // the narrowest band drawn: the kerb takes .24 m of it
const FULL = 2.4;     // from here on the band counts as a full pavement: benches, trees and shelters fit
const TILT = .2;      // a pavement wider than the default may fall this much a metre toward its outside, no more
export const CODE = 8; // green of a paving row with a track: CODE + metres from the kerb, blue: width (road.1.1.glsl)

// ht(x, z) is the drawn ground, ht(x, z, 1) its cover, where 3 is water.
export function walkLayer(list, ht) {
  const roads = list.map(prepare), rows = new Map(), strips = [];
  let way, width, near, exact, lastRow = -1, survey, offset, direction;
  // Both sides of one sampled row use the same projected position.
  // Keep just the last match, including misses on unsurveyed fragments.
  const measured = (r, P, i, s, ux, uz) => {
    if (way !== P || width !== r.w) {
      way = P; width = r.w; near = candidates(roads, width, P);
      exact = near.length && sameLine(P, near[0].P, 1) ? near[0] : null;
      lastRow = -1;
    }
    // Uncut lines share their sampled distances. Only use this shortcut
    // where the local tangent passes the survey's direction test.
    if (exact) {
      const a = i === P.length - 1 ? i - 1 : i, b = a + 1;
      if (a >= 0) {
        const span = exact.S[b] - exact.S[a];
        const dot = (P[b][0] - P[a][0]) * ux + (P[b][1] - P[a][1]) * uz;
        if (span >= .01 && dot > .8 * span) return sideAt(exact.sides[s > 0 ? 0 : 1], exact.S[i]);
      }
    }
    if (lastRow !== i) {
      lastRow = i;
      survey = null;
      for (let j = 0; j < near.length; j++) {
        const q = near[j], at = along(q, P[i][0], P[i][1], ux, uz);
        if (!at) continue;
        survey = q;
        offset = at[0];
        direction = at[1];
        break;
      }
    }
    return survey && sideAt(survey.sides[direction * s > 0 ? 0 : 1], offset);
  };
  const sideRows = s => rows.get(s) || rows.set(s, new Map()).get(s);
  return {
    // Width class of the band at row i: one of cands, 0 for none, undefined where nothing was measured. free(d): whether the
    // first d metres beside the kerb are clear of roads, junctions and buildings.
    band(r, P, i, s, cands, free) {
      const a = P[i - 1] || P[i], b = P[i + 1] || P[i], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l; // as segN of the builder
      const m = measured(r, P, i, s, nz, -nx); if (!m) return;
      if (m[0] < .05) return 0;
      const [x, z] = P[i], half = r.w / 2, kerb = ht(x + nx * s * half, z + nz * s * half), W = max(LEAST, m[0]);
      let w = 0;
      for (let d = min(W, LEAST); ; d = min(W, d + STEP)) {
        const X = x + nx * s * (half + d), Z = z + nz * s * (half + d);
        if (!free(d) || ht(X, Z, 1) === 3 || d > cands[0] && abs(ht(X, Z) - kerb) > .1 + TILT * d) break;
        w = d;
        if (d >= W) break;
      }
      if (!w) return 0;
      const track = m[2] > .3 && m[1] + m[2] <= w + .05;
      sideRows(s).set(P[i], [w, track ? m[1] : 0, track ? min(m[2], w - m[1]) : 0]);
      return w >= FULL ? cands[0] : cands.at(-1);
    },
    // Width where a strip ends, for the corner that starts there.
    end: (q, s, e) => widthOn(sideRows(s), q, e ? q.length - 1 : 0, s)?.[0],
    // q is about to be laid from vertex start on.
    strip(start, q, s, w) {
      const R = q.map((_, i) => widthOn(sideRows(s), q, i, s));
      if (R.some(Boolean)) strips.push({ start, q, s, w, R: spreadTrack(R.map(v => v || [w, 0, 0])) });
    },
    // Outer points to their measured place, on the vertex list the builder is still filling.
    place(p) {
      for (const { start, q, s, w, R } of strips) q.forEach((_, i) => {
        const a = start + 2 * i, inner = 3 * (s > 0 ? a + 1 : a), outer = 3 * (s > 0 ? a : a + 1), k = R[i][0] / w;
        if (abs(k - 1) < .003) return;
        const x = p[outer], z = p[outer + 2];
        p[outer] = p[inner] + (x - p[inner]) * k; p[outer + 2] = p[inner + 2] + (z - p[inner + 2]) * k;
        p[outer + 1] += ht(p[outer], p[outer + 2]) - ht(x, z);
      });
    },
    // Metres from the kerb for the paving pattern, and the track. Gives the middle lines of the tracks for the page.
    dress({ uv, col, pos }) {
      const lines = [];
      for (const { start, q, s, R } of strips) {
        const on = R.some(v => v[2]); let last;
        q.forEach((_, i) => {
          const a = start + 2 * i, inner = s > 0 ? a + 1 : a, outer = s > 0 ? a : a + 1, [w, at, track] = R[i];
          uv[2 * outer] = w;
          if (!on) return;
          for (const v of [inner, outer]) { col[3 * v + 1] = CODE + at; col[3 * v + 2] = track; }
          const t = (at + track / 2) / w, mid = track ? [pos[3 * inner] + (pos[3 * outer] - pos[3 * inner]) * t, pos[3 * inner + 2] + (pos[3 * outer + 2] - pos[3 * inner + 2]) * t, track / 2] : null;
          if (mid && last) lines.push(last[0], last[1], mid[0], mid[1], min(last[2], mid[2]));
          last = mid;
        });
      }
      return lines.length ? new Float64Array(lines) : null;
    },
  };
}

// A strip that was cut back at a corner ends between two rows of the road.
function widthOn(rows, q, i, s) {
  const own = rows.get(q[i]); if (own) return own;
  const next = i ? -1 : 1, near = rows.get(q[i + next]);
  if (!near) return null;
  let best = 5, mate = null;
  // The row it was cut from lies straight ahead, at most one builder step away.
  const dx = q[i][0] - q[i + next][0], dz = q[i][1] - q[i + next][1], l = hypot(dx, dz);
  if (l < .01) return near;
  for (const [p, v] of rows) {
    const ex = p[0] - q[i + next][0], ez = p[1] - q[i + next][1], f = (ex * dx + ez * dz) / l;
    if (f >= l - .01 && f < best && abs(ex * dz - ez * dx) / l < .05) { best = f; mate = v; }
  }
  if (!mate) return near;
  const t = l / best;
  return near.map((v, k) => k && !(near[2] && mate[2]) ? v : v + (mate[k] - v) * t);
}

// Colour runs along the triangles from row to row. Rows without a track take the place of the nearest one, so it tapers out
// where it stands instead of sweeping across the pavement.
function spreadTrack(R) {
  for (const [from, step] of [[0, 1], [R.length - 1, -1]]) {
    let at = null;
    for (let i = from; R[i]; i += step) { if (R[i][2]) at = R[i][1]; else if (at !== null && !R[i].set) { R[i] = [R[i][0], min(at, R[i][0]), 0]; R[i].set = 1; } }
  }
  return R;
}
