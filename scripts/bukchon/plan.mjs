// Turns one building outline into the wings, court walls and gate of a city hanok. Everything is estimated from the outline,
// the lanes and the ground, unless the area file says otherwise.
import { inPoly, segDist, heightAt } from './site.mjs';
import { Frame } from './kit.mjs';

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
const SIDES = [['u0', [-1, 0]], ['u1', [1, 0]], ['v0', [0, -1]], ['v1', [0, 1]]];

/** Main direction of an outline: the angle that most of its edge length follows. */
export function angleOf(P) {
  let c = 0, s = 0;
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], a = Math.atan2(dz, dx) * 4, l = Math.hypot(dx, dz) ** 2; c += Math.cos(a) * l; s += Math.sin(a) * l; });
  return Math.atan2(s, c) / 4;
}
/** Splits an outline (house frame) into rectangles on its own corner lines, the largest first. */
export function rectangles(P) {
  const lines = k => { const v = P.map(p => p[k]).sort((a, b) => a - b), out = []; for (const x of v) { const g = out.at(-1); if (g && x - g[0] < .9) g.push(x); else out.push([x]); } return out.map(g => g.reduce((a, b) => a + b) / g.length); };
  const X = lines(0), Z = lines(1), nx = X.length - 1, nz = Z.length - 1, free = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let n = 0; for (const a of [.2, .5, .8]) for (const b of [.2, .5, .8]) n += inPoly(X[i] + (X[i + 1] - X[i]) * a, Z[j] + (Z[j + 1] - Z[j]) * b, P); free[j * nx + i] = n >= 5; }
  const out = [];
  for (;;) {
    let best = null;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      let lim = nx;
      for (let q = j; q < nz && free[q * nx + i]; q++) { let e = i; while (e < lim && free[q * nx + e]) e++; lim = e; const a = (X[lim] - X[i]) * (Z[q + 1] - Z[j]); if (!best || a > best[0]) best = [a, i, j, lim, q + 1]; }
    }
    if (!best) break;
    const [, i, j, e, q] = best; for (let b = j; b < q; b++) for (let a = i; a < e; a++) free[b * nx + a] = false;
    if (Math.min(X[e] - X[i], Z[q] - Z[j]) >= 1.9) out.push({ u0: X[i], u1: X[e], v0: Z[j], v1: Z[q] });
  }
  return out;
}

/** The largest free rectangles of r, at most three. free(u, v) tells whether a point is clear of every lane. */
function besideLanes(r, free) {
  const nu = Math.max(1, Math.round((r.u1 - r.u0) / .4)), nv = Math.max(1, Math.round((r.v1 - r.v0) / .4)), du = (r.u1 - r.u0) / nu, dv = (r.v1 - r.v0) / nv, out = [];
  const open = Array.from({ length: nu }, (_, i) => Array.from({ length: nv }, (_, j) => [0, 1].every(a => [0, 1].every(b => free(r.u0 + (i + a) * du, r.v0 + (j + b) * dv)))));
  while (out.length < 3) {
    let best = null;
    for (let i0 = 0; i0 < nu; i0++) {
      const ok = Array(nv).fill(true);
      for (let i1 = i0; i1 < nu; i1++) for (let j = 0, run = 0; j < nv; j++) {
        ok[j] &&= open[i1][j]; run = ok[j] ? run + 1 : 0;
        const W = (i1 - i0 + 1) * du, D = run * dv; if (Math.min(W, D) >= 2.2 && W * D > (best?.size ?? 6)) best = { i0, i1, j0: j - run + 1, j1: j, size: W * D };
      }
    }
    if (!best) break;
    for (let i = best.i0; i <= best.i1; i++) for (let j = best.j0; j <= best.j1; j++) open[i][j] = false;
    out.push({ u0: r.u0 + best.i0 * du, u1: r.u0 + (best.i1 + 1) * du, v0: r.v0 + best.j0 * dv, v1: r.v0 + (best.j1 + 1) * dv });
  }
  return out;
}

/** The deepest corner and centre of a collision outline, as the game samples it (public/props/landmark-ground.js lowGround). */
export const lowest = P => Math.min(...P.map(([x, z]) => heightAt(x, z)), heightAt(P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length));

/**
 * @param b { key, h, pts } outline in world metres
 * @param set the house's entry in the area file
 * @param ctx { lanes, others } near this house; others = outlines of the neighbours
 */
export function plan(b, set, { lanes, others }) {
  const H = hash(b.key), a0 = set.angle != null ? set.angle * Math.PI / 180 : angleOf(b.pts);
  const cx = b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length, cz = b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length, F = new Frame(cx, cz, a0), notes = [];
  const world = (u, v) => { const p = F.p(u, 0, v); return [p[0], p[2]]; };
  const near = lanes.map(l => ({ ...l, clear: Math.min(l.w / 2, 2.6) + .1 })), laneAt = (u, v) => { const [x, z] = world(u, v); return Math.min(99, ...near.map(l => segDist(x, z, l.a, l.b) - l.w / 2)); };
  const party = (u, v) => { const [x, z] = world(u, v); return others.some(P => inPoly(x, z, P)); };
  let rects = rectangles(b.pts.map(p => F.local(...p)));
  if (!rects.length) { const L = b.pts.map(p => F.local(...p)), q = k => L.map(p => p[k]); rects = [{ u0: Math.min(...q(0)), u1: Math.max(...q(0)), v0: Math.min(...q(1)), v1: Math.max(...q(1)) }]; }

  // Keep the lanes free: move the nearest edge back, never by more than 45% of the wing
  for (const r of rects) {
    const W = r.u1 - r.u0, D = r.v1 - r.v0, cut = { u0: 0, u1: 0, v0: 0, v1: 0 };
    for (const l of near) {
      const A = F.local(...l.a), B = F.local(...l.b), n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / .5);
      for (let i = 0; i <= n; i++) {
        const u = A[0] + (B[0] - A[0]) * i / n, v = A[1] + (B[1] - A[1]) * i / n, c = l.clear;
        const need = { u0: u + c - r.u0, u1: r.u1 - u + c, v0: v + c - r.v0, v1: r.v1 - v + c };
        if (Object.values(need).some(q => q <= 0)) continue;
        const k = Object.keys(need).sort((p, q) => need[p] / (p[0] === 'u' ? W : D) - need[q] / (q[0] === 'u' ? W : D))[0], full = k[0] === 'u' ? W : D;
        if (need[k] <= full * .45) cut[k] = Math.max(cut[k], need[k]); else r.blocked = true;
      }
    }
    if (cut.u0 + cut.u1 < W * .55) { r.u0 += cut.u0; r.u1 -= cut.u1; }
    if (cut.v0 + cut.v1 < D * .55) { r.v0 += cut.v0; r.v1 -= cut.v1; }
  }
  // A lane through the middle: the house keeps the free parts on either side of it
  rects = rects.flatMap(r => {
    if (!r.blocked) return [r];
    const kept = besideLanes(r, (u, v) => { const [x, z] = world(u, v); return near.every(l => segDist(x, z, l.a, l.b) > l.clear); });
    if (area(r) - kept.reduce((t, q) => t + area(q), 0) > area(r) * .5) notes[0] = 'lane';
    return kept;
  });
  rects = rects.filter(r => Math.min(r.u1 - r.u0, r.v1 - r.v0) > 1.6); if (!rects.length) return { key: b.key, F, wings: [], runs: [], notes: ['gone'] };
  const bb = { u0: Math.min(...rects.map(r => r.u0)), u1: Math.max(...rects.map(r => r.u1)), v0: Math.min(...rects.map(r => r.v0)), v1: Math.max(...rects.map(r => r.v1)) };

  // Side of the plot that the lane or, without one, the sun is on
  const score = SIDES.map(([k, d]) => { const m = d[0] ? [bb[k], (bb.v0 + bb.v1) / 2] : [(bb.u0 + bb.u1) / 2, bb[k]]; const o = [m[0] + d[0] * 1.2, m[1] + d[1] * 1.2], w = F.d(...d); return { k, d, lane: laneAt(...o), s: Math.min(6, laneAt(...o)) - 1.6 * w[2] + (party(...o) ? 5 : 0) }; }).sort((p, q) => p.s - q.s);
  const front = set.front ? facing(F, set.front) : score[0];

  // A thick block is really wings round a court
  const wings = [];
  for (const r of rects.sort((p, q) => area(q) - area(p))) {
    const W = r.u1 - r.u0, D = r.v1 - r.v0, m = Math.min(W, D);
    if (m <= 6.3 || set.form === 'block' || set.form === 'hall') { wings.push({ ...r }); continue; }
    const f = front.k, along = f[0] === 'v', t = Math.min(4, Math.max(3.1, m * .36)), ts = Math.min(3.6, Math.max(2.9, (along ? W : D) * .28)), wide = along ? W : D;
    const depth = along ? D : W, back = f === 'v1' ? { ...r, v1: r.v0 + t } : f === 'v0' ? { ...r, v0: r.v1 - t } : f === 'u1' ? { ...r, u1: r.u0 + t } : { ...r, u0: r.u1 - t };
    wings.push(back);
    const rest = f === 'v1' ? { ...r, v0: back.v1 } : f === 'v0' ? { ...r, v1: back.v0 } : f === 'u1' ? { ...r, u0: back.u1 } : { ...r, u1: back.u0 };
    const lo = along ? { ...rest, u1: r.u0 + ts } : { ...rest, v1: r.v0 + ts }, hi = along ? { ...rest, u0: r.u1 - ts } : { ...rest, v0: r.v1 - ts };
    const form = set.form ?? (wide < 8.6 ? 'L' : depth > 10.6 && H % 3 ? 'square' : 'U');
    const side = form === 'L' ? [H & 1 ? lo : hi] : [lo, hi];
    wings.push(...side);
    if (form === 'square') {
      const g = 3; for (const s of side) { if (f === 'v1') s.v1 -= g; if (f === 'v0') s.v0 += g; if (f === 'u1') s.u1 -= g; if (f === 'u0') s.u0 += g; }
      wings.push(f === 'v1' ? { ...r, v0: r.v1 - g } : f === 'v0' ? { ...r, v1: r.v0 + g } : f === 'u1' ? { ...r, u0: r.u1 - g } : { ...r, u1: r.u0 + g });
    }
  }

  // Ridge directions, and which wing runs into which
  wings.forEach((w, i) => {
    const W = w.u1 - w.u0, D = w.v1 - w.v0; w.axis = W >= D ? 'u' : 'v'; w.ends = [null, null]; w.cut = [null, null]; w.open = {};
    for (let j = 0; j < i; j++) {
      const A = wings[j], hit = SIDES.map(([k]) => { const ax = k[0], o = ax === 'u' ? 'v' : 'u', opp = k[1] === '0' ? '1' : '0'; return { k, ax, o, opp, gap: Math.abs(w[k] - A[ax + opp]), lap: Math.min(w[o + 1], A[o + 1]) - Math.max(w[o + 0], A[o + 0]) }; }).find(q => q.gap < .4 && q.lap > 1);
      if (!hit) continue;
      const { k, ax, o, opp } = hit, across = w[o + 1] - w[o + 0], out = w[ax + 1] - w[ax + 0], e = +k[1];
      w.open[k] = true; (A.taken ??= []).push(w);
      if (w.ends[e] || w.axis !== ax && out * 1.6 < across) continue;
      if (w.ends.some(Boolean) && w.axis !== ax) continue;
      w.axis = ax; w.into = A;
      if (A.axis === ax) { w.ends[e] = 'join'; w.reach = { ...w.reach, [k]: A[ax + opp] + (e ? .5 : -.5) }; w.cut[e] = A[ax + opp]; }
      else {
        w.ends[e] = 'join'; w.reach = { ...w.reach, [k]: (A[ax + 0] + A[ax + 1]) / 2 }; w.cut[e] = A[ax + opp];
        // A wing flush with the end of the main roof: that end needs a hip to turn the corner
        for (const n of [0, 1]) if (Math.abs(w[o + n] - A[o + n]) < 1 && A.ends[n] !== 'join') A.ends[n] = 'hip';
      }
    }
  });
  const big = Math.max(...wings.map(area));
  wings.forEach((w, i) => { const d = w.axis === 'u' ? w.v1 - w.v0 : w.u1 - w.u0, want = set.ends?.[i]; w.ends = w.ends.map((e, n) => want?.[n] ?? e ?? (d >= 3 && (area(w) === big || (H >> i + n) % 5 === 0) ? 'hip' : 'gable')); });

  // A ridge never climbs over the roof it runs into
  for (const w of wings) { const d = w.axis === 'u' ? w.v1 - w.v0 : w.u1 - w.u0; w.rise = Math.min(2.4, Math.max(.75, .27 * (d + .3))) * (set.pitch ?? 1); if (w.into) w.rise = Math.min(w.rise, w.into.rise - .04); }

  // Walls stand back from the outline, which follows the eaves
  for (const w of wings) {
    const d = Math.min(w.u1 - w.u0, w.v1 - w.v0), q = Math.min(.45, d * .13); w.w = {};
    for (const [k] of SIDES) w.w[k] = w[k] + (k[1] === '0' ? 1 : -1) * (w.open[k] ? -.75 : q);
  }
  const inside = (u, v, not, e = .08) => wings.some(w => w !== not && u > w.w.u0 - e && u < w.w.u1 + e && v > w.w.v0 - e && v < w.w.v1 + e);
  const inBox = (u, v) => u > bb.u0 && u < bb.u1 && v > bb.v0 && v < bb.v1;

  // Court walls close the plot where the wings leave it open
  const runs = [];
  if (set.court !== false) for (const { k, d } of score) {
    const ax = k[0], o = ax === 'u' ? 'v' : 'u', sg = k[1] === '1' ? 1 : -1, line = bb[k] - sg * .5, pt = s => ax === 'u' ? [line, s] : [s, line], step = .25, open = [];
    for (let s = bb[o + 0] + .3; s <= bb[o + 1] - .3; s += step) { const [u, v] = pt(s); open.push([s, !inside(u, v, null, .05) && !inside(u - d[0] * .5, v - d[1] * .5, null, .05) && laneAt(u, v) > .1 && !party(u, v)]); }
    for (let i = 0; i < open.length; i++) if (open[i][1]) { let j = i; while (j + 1 < open.length && open[j + 1][1]) j++; if (open[j][0] - open[i][0] > .7) runs.push({ k, d, a: pt(open[i][0] - (i ? .2 : 0)), b: pt(open[j][0] + (j + 1 < open.length ? .2 : 0)), open: [!inside(...pt(open[i][0] - .45), null, .1), !inside(...pt(open[j][0] + .45), null, .1)], len: open[j][0] - open[i][0], lane: laneAt(...pt((open[i][0] + open[j][0]) / 2).map((q, n) => q + d[n])) }); i = j; }
  }
  // A stub joined to nothing would stand in the lane like a post
  for (let i = runs.length; i--;) if (runs[i].len < 1.6 && runs[i].open.every(Boolean)) runs.splice(i, 1);
  const gateRun = runs.filter(r => r.len > 2.3 && r.lane < 12).sort((p, q) => p.lane - q.lane)[0] ?? runs.filter(r => r.len > 2.3)[0];
  if (gateRun && set.gate !== false) gateRun.gate = set.gateKind ?? 'pyeong';

  // What each piece of wall looks out on
  const ground = [];
  for (const w of wings) {
    w.sides = [];
    for (const [k, d] of SIDES) {
      const ax = k[0], o = ax === 'u' ? 'v' : 'u', s0 = w.w[o + 0], s1 = w.w[o + 1], n = Math.max(4, Math.round((s1 - s0) / .25)), cls = [];
      for (let i = 0; i < n; i++) {
        const s = s0 + (s1 - s0) * (i + .5) / n, u = ax === 'u' ? w.w[k] : s, v = ax === 'u' ? s : w.w[k];
        cls.push(inside(u + d[0] * .12, v + d[1] * .12, w) ? 'in' : inBox(u + d[0] * 1.3, v + d[1] * 1.3) && !inside(u + d[0] * 1.3, v + d[1] * 1.3, w) && runs.length + wings.length > 1 ? 'court' : 'street');
      }
      for (let i = 1; i + 1 < n; i++) if (cls[i] !== cls[i - 1] && cls[i] !== cls[i + 1]) cls[i] = cls[i - 1];
      for (let i = 0; i < n;) { let j = i; while (j < n && cls[j] === cls[i]) j++; if (cls[i] !== 'in' && j - i > 1) { const p = q => { const s = s0 + (s1 - s0) * q / n; return ax === 'u' ? [w.w[k], s] : [s, w.w[k]]; }; w.sides.push({ k, d, a: p(i), b: p(j), style: cls[i], len: (s1 - s0) * (j - i) / n, lane: laneAt(...p((i + j) / 2).map((q, m) => q + d[m] * .5)) }); } i = j; }
    }
    ground.push(...[0, .5, 1].flatMap(a => [0, .5, 1].map(b => heightAt(...world(w.w.u0 + (w.w.u1 - w.w.u0) * a, w.w.v0 + (w.w.v1 - w.w.v0) * b)))));
  }
  const all = wings.flatMap(w => w.sides);
  if (!all.some(s => s.style === 'court')) {
    // One plain wing: doors on its open long side, away from the lane if there is another
    const c = all.filter(s => s.style === 'street' && s.len > 2.4).sort((p, q) => (q.lane > 3) - (p.lane > 3) || F.d(...q.d)[2] - F.d(...p.d)[2] || q.len - p.len)[0]; if (c && c.lane > 1.4) c.style = 'court';
  }
  if (set.shop) for (const s of all) if (s.style !== 'plain' && facesTo(F, s.d, set.shop) && s.len > 1.5) s.style = 'shop';
  if (set.doors) for (const s of all) if (s.style === 'street' && s.len > 1.5 && set.doors.some(d => facesTo(F, s.d, d))) s.style = 'court';
  if (!gateRun && set.gate !== false) { const g = all.filter(s => s.style === 'street' && s.len > 2.2).sort((p, q) => p.lane - q.lane)[0]; if (g) g.gate = true; }
  const gmin = Math.min(...ground), gmax = Math.max(...ground), floor = (set.floor ?? 0) + Math.min(gmax + .25, gmin + 2.3);
  const base = set.base ?? ['sago', 'sago', 'brick'][H % 3];
  return { key: b.key, F, H, wings, runs, floor, base, bb, notes, world, front: front.k };
}
const area = r => (r.u1 - r.u0) * (r.v1 - r.v0);
const DIR = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const facesTo = (F, d, name) => { const w = F.d(...d), D = DIR[name]; if (!D) throw Error(`unknown side ${name}`); return w[0] * D[0] + w[2] * D[1] > .7; };
function facing(F, name) { const s = SIDES.map(([k, d]) => ({ k, d })).find(s => facesTo(F, s.d, name)); return s ?? { k: 'v1', d: [0, 1] }; }
