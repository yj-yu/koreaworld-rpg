// Web Worker: 500m 바이너리 청크 오프스레드 지오메트리 빌더 (Zero-copy Transferable, 무의존 경량 코어)
import earcut from './earcut.js';
import {
  decodeChunk, decodeTerrainTile,
  BFLAG_FILL, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE,
  RFLAG_CONT0, RFLAG_CONT1, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK, RFLAG_EXPLICIT,
  FACADE_PILOTI, FACADE_GABLE, FACADE_HIP,
  unpackRoofIndex, rnd, procGlass,
} from './chunk-decode.js';
import { windowBuildingSeed, windowUvOffset } from './night-windows.js';
const { min, max, hypot, round, abs, floor: fl, ceil, sin: Msin, cos: Mcos, atan2, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
let ROOF_PALETTE = [];
let BLDG_COL = [];
let G = null;
let OV = null;
let activeTiles = [];
let hanBR = [];

const overlaps = (x0, z0, x1, z1, ax, az, bx, bz) => x1 >= ax && x0 <= bx && z1 >= az && z0 <= bz;
function hanHit(x, z, ux, uz, m) {
  for (const b of hanBR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b || m != 3 && abs(ux * b.ux + uz * b.uz) <= (m == 1 ? .3 : .72)) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz, sA = b.sA ?? b.s0, sB = b.sB ?? b.s1;
    if (abs(px * b.nx + pz * b.nz) > b.w * .5 + (m == 3 ? 2.2 : m == 1 ? 10 : m ? 18 : s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -.5)) continue;
    if (m != 1 && m != 3) { if (s >= sA + 4 && s <= sB - 4) return 1; continue; }
    if (b.D == null || s < sA - (m == 3 ? 4 : 16) || s > sB + (m == 3 ? 4 : 16)) continue;
    const sc = clamp(s, sA, sB);
    return sc <= b.sa ? b.yA + (b.D - b.yA) * (sc - sA) / max(1e-6, b.sa - sA) : sc >= b.sb ? b.D + (b.yB - b.D) * (sc - b.sb) / max(1e-6, b.sB - b.sb) : b.D;
  }
  return null;
}
function splitPolylineOutsideHan(pts, m) {
  const runs = []; let run = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, n = max(1, ceil(L / 8));
    let px = ax, pz = az, ph = !!hanHit(px, pz, ux, uz, m);
    if (i == 1 && !ph) run.push([px, pz]);
    for (let k = 1; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, h = !!hanHit(x, z, ux, uz, m);
      if (h != ph) {
        let lo = 0, hi = 1;
        for (let j = 0; j < 6; j++) { const md = (lo + hi) * .5; if (!!hanHit(px + (x - px) * md, pz + (z - pz) * md, ux, uz, m) == ph) lo = md; else hi = md; }
        const t = ph ? hi : lo, cp = [px + (x - px) * t, pz + (z - pz) * t];
        if (ph) run = [cp]; else { run.push(cp); if (run.length > 1) runs.push(run); run = []; }
      }
      if (!h) run.push([x, z]);
      px = x; pz = z; ph = h;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

function triH(H, n, fx, fz) {
  const i = fl(fx), j = fl(fz), u = fx - i, v = fz - j;
  const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

const ovH = (x, z) => OV ? triH(OV.heights, OV.nx, clamp((x - OV.x0) / OV.cell, 0, OV.nx - 1.0001), clamp((z - OV.z0) / OV.cell, 0, OV.nz - 1.0001)) : 0;
function heightAt(x, z) {
  for (const t of activeTiles) {
    const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
    if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) return triH(t.heights, t.n, fx, fz);
  }
  return ovH(x, z);
}
function datumAt(x, z) {
  if (!OV) return heightAt(x, z);
  let s = 0;
  for (let a = -30; a <= 30; a += 30) for (let b = -30; b <= 30; b += 30) s += ovH(x + a, z + b);
  return s / 9;
}

function coverAt(x, z) {
  for (let k = 0; k <= activeTiles.length; k++) {
    const t = k < activeTiles.length ? activeTiles[k] : OV;
    if (!t) continue;
    const i = round((x - t.x0) / t.cell), j = round((z - t.z0) / t.cell), nx = t.n || t.nx;
    if (i >= 0 && j >= 0 && i < nx && j < (t.n || t.nz)) return t.cover[j * nx + i];
  }
  return 0;
}

const seq = n => [...Array(n + 1).keys()];

function computePosBoundingSphere(pos) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, k = 0, r = 0;
  for (; k < pos.length; k += 3) {
    x0 = min(x0, pos[k]); x1 = max(x1, pos[k]);
    y0 = min(y0, pos[k + 1]); y1 = max(y1, pos[k + 1]);
    z0 = min(z0, pos[k + 2]); z1 = max(z1, pos[k + 2]);
  }
  if (x0 > x1) return [0, 0, 0, 0];
  const cx = (x0 + x1) * .5, cy = (y0 + y1) * .5, cz = (z0 + z1) * .5;
  for (k = 0; k < pos.length; k += 3) r = max(r, hypot(pos[k] - cx, pos[k + 1] - cy, pos[k + 2] - cz));
  return [cx, cy, cz, r];
}

function geo(d) {
  const p = [], n = [], c = [], u = [], i = [], dt = d === undefined ? null : [];
  const t = (a, b, e, nx, ny, nz) => {
    const A = a * 3, B = b * 3, C = e * 3,
      ax = p[B] - p[A], ay = p[B + 1] - p[A + 1], az = p[B + 2] - p[A + 2],
      bx = p[C] - p[A], by = p[C + 1] - p[A + 1], bz = p[C + 2] - p[A + 2],
      f = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz < 0;
    i.push(a, f ? e : b, f ? b : e);
  };
  return {
    p, t,
    v: (x, y, z, nx, ny, nz, r, g, b, s = .06, w = .06, D = d) => (p.push(x, y, z), n.push(nx, ny, nz), c.push(r, g, b), u.push(s, w), dt?.push(D), p.length / 3 - 1),
    q: (a, b, e, f, nx, ny, nz) => (t(a, b, e, nx, ny, nz), t(a, e, f, nx, ny, nz)),
    k: tr => {
      if (!i.length) return null;
      const mk = (v, T = Float32Array) => { const a = new T(v); tr.push(a.buffer); return a; }, pos = mk(p);
      return { pos, norm: mk(n), col: mk(c), uv: mk(u), idx: mk(i, Uint32Array), bs: computePosBoundingSphere(pos), detail: dt && mk(dt) };
    },
  };
}

const lin = c => c.map(v => v ** 2.2), mul = (c, k) => c.map(v => v * k);
let TB = [], LM_TREE_CLEAR = [], PALETTE, PROFILE;
const inLandmarkPlaza = (x, z) => LM_TREE_CLEAR.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2]);

function quad(B, V, nx, ny, nz, r, g, b, d) {
  const I = V.map(([x, y, z, u, w]) => B.v(x, y, z, nx, ny, nz, r, g, b, u, w, d));
  if (V[3]) B.q(I[0], I[1], I[2], I[3], nx, ny, nz); else B.t(I[0], I[1], I[2], nx, ny, nz);
}
const wq = (B, xa, za, xb, zb, y0, y1, nx, nz, r, g, b, d, u1, v0, v1 = v0, u0) =>
  quad(B, [[xa, y0, za, u0, v0], [xb, y0, zb, u1, v0], [xb, y1, zb, u1, v1], [xa, y1, za, u0, v1]], nx, 0, nz, r, g, b, d);

function box(B, cx, y, cz, w, h, d, c, ux = 1, uz = 0, det) {
  const C = rect4(cx, cz, w / 2, d / 2, ux, uz), N = [-uz, ux, ux, uz, uz, -ux, -ux, -uz], y1 = y + h;
  for (let k = 0; k < 4; k++) {
    const a = ((5 - k) & 3) * 2, b = ((4 - k) & 3) * 2;
    wq(B, C[a], C[a + 1], C[b], C[b + 1], y, y1, N[k * 2], N[k * 2 + 1], ...c, det);
  }
  const cp = (cy, ny, f) => quad(B, [2, 3, 0, 1].map(i => [C[i * 2], cy, C[i * 2 + 1]]), 0, ny, 0, ...mul(c, f), det);
  cp(y1, 1, .8);
  if (det < 0) cp(y, -1, .56);
}

function insideWithMargin(P, n, x, z, m) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    if (segDist(x, z, xi, zi, xj, zj) < m) return false;
  }
  return inside;
}

function grid25() {
  const m = {}, f = x => fl(x / 25);
  return [
    (ax, az, bx, bz, o, p = 0) => {
      for (let i = f(min(ax, bx) - p); i <= f(max(ax, bx) + p); i++)
        for (let j = f(min(az, bz) - p); j <= f(max(az, bz) + p); j++) (m[i * 100003 + j] ||= []).push(o);
    },
    (x, z) => m[f(x) * 100003 + f(z)] || [],
  ];
}

let _st = 0;
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = _st = L ? clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1) : 0;
  return hypot(x - ax - t * dx, z - az - t * dz);
}

const yAt = (Y, i, x, z) => Y[i] ?? heightAt(x, z) + Y;
const sl = (P, i) => hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
function segN(P, i) {
  const a = P[i ? i - 1 : 0], b = P[i + 1 < P.length ? i + 1 : i];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1;
  return [-dz / L, dx / L];
}

function ribbon(B, P, w, dy, col, off, uvS, det, jFn) {
  const hw = w * .5, cols = dy[0] != null ? 1 : w > 16 ? 4 : w > 7 ? 2 : 1;
  let prev = -1, arc = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) arc += sl(P, i);
    const [nx, nz] = segN(P, i), [px, pz] = P[i], row0 = B.p.length / 3;
    for (let k = 0; k <= cols; k++) {
      const frac = 1 - 2 * k / cols, d = off + hw * frac, vx = px + nx * d, vz = pz + nz * d;
      B.v(vx, yAt(dy, i, vx, vz), vz, 0, 1, 0, col[0], jFn ? jFn(vx, vz, i) : det >= 10 ? 1 : col[1], col[2],
        det == 1 ? (1 + frac * (uvS > 0 ? 1 : -1)) * hw : hw * frac * uvS,
        arc * abs(uvS), det);
    }
    if (prev >= 0) for (let k = 0; k < cols; k++) B.q(prev + k + 1, row0 + k + 1, row0 + k, prev + k, 0, 1, 0);
    prev = row0;
  }
}

function cap(B, P, y, ny, c, d, T = earcut(P)) {
  const o = B.p.length / 3;
  for (let i = 0; i < P.length >> 1; i++) B.v(P[i * 2], y, P[i * 2 + 1], 0, ny, 0, ...c, .06, .06, d);
  for (let t = 0; t < T.length; t += 3) B.t(o + T[t], o + T[t + 1], o + T[t + 2], 0, ny, 0);
  return T;
}

function extrude(B, P, ys, prof, col, det = -1) {
  for (let e = 0; e + 1 < prof.length; e++) {
    const [oa, ya] = prof[e], [ob, yb] = prof[e + 1];
    const dO = ob - oa, dY = yb - ya, pl = hypot(dO, dY) || 1, no = -dY / pl, ny = dO / pl;
    let prev = -1, arc = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += sl(P, i);
      const [nx, nz] = segN(P, i), [px, pz] = P[i];
      const fnx = nx * no, fnz = nz * no, sh = .72 + .16 * ny + .1 * abs(fnx);
      const V = (o, y, u) => { const x = px + nx * o, z = pz + nz * o; return B.v(x, yAt(ys, i, x, z) + y, z, fnx, ny, fnz, ...mul(col, sh), u, arc, det); };
      const va = V(oa, ya, 0), vb = V(ob, yb, 1);
      if (prev >= 0) B.q(prev, prev + 1, vb, va, fnx, ny, fnz);
      prev = va;
    }
  }
}

function rbtIsland(B, cx, cz, r0, roadY) {
  const N = 32, r1 = max(.8, r0 - .55), pt = (i, r, a = i * PI * 2 / N) => [cx + Mcos(a) * r, cz + Msin(a) * r];
  extrude(B, seq(N).map(i => pt(i, r0)), roadY, PROFILE[0], TB[7]);
  const ctr = B.v(cx, heightAt(cx, cz) + roadY + min(.85, .38 + r1 * .04), cz, 0, 1, 0, ...TB[10], .06, .06, -1);
  let prev = -1;
  for (let i = 0; i <= N; i++) {
    const [x, z] = pt(i, r1), v = B.v(x, heightAt(x, z) + roadY + .24, z, 0, 1, 0, ...mul(TB[10], .88), .06, .06, -1);
    if (prev >= 0) B.t(ctr, v, prev, 0, 1, 0);
    prev = v;
  }
}

function buildViaduct(B, P, ys, w, c, isNear, onGround, lowBr, openFn) {
  const hw = w * .5, bw = hw * .64, d1 = lowBr ? -.58 : -1.38;
  const rail = (t, y0, y1, col, d, sw = 0) => {
    for (const s of [1, -1]) {
      const a = s > 0 ? hw - t : -hw, b = s > 0 ? hw : t - hw, prof = [[a, y0], [a, y1], [b, y1], [b, y0]];
      let rp = [], ry = [];
      const fl = () => { if (rp.length > 1 + sw) extrude(B, rp, ry, prof, col, d); rp = []; ry = []; };
      for (let i = 0; i < P.length; i++) {
        const [nx, nz] = segN(P, i), [px, pz] = P[i], ex = px + nx * s * hw, ez = pz + nz * s * hw;
        if ((!sw || ys[i] - heightAt(px, pz) > 2.6) && !openFn?.(ex, ez, ys[i], nz, -nx)) { rp.push(P[i]); ry.push(ys[i]); }
        else fl();
      }
      fl();
    }
  };
  extrude(B, P, ys, [[hw, 0], [hw, -.48], [bw, d1], [-bw, d1], [-hw, -.48], [-hw, 0]], TB[8]);
  rail(.36, 0, .98, TB[7]);
  if (!isNear || lowBr) return;
  if (c == 0) rail(.1, .98, 3.05, TB[9], -2, 1);
  let acc = 0, nextP = 18;
  for (let i = 1; i + 1 < P.length; i++) {
    acc += sl(P, i);
    const [px, pz] = P[i];
    if (acc < nextP || ys[i] - heightAt(px, pz) < 3.4) continue;
    nextP = acc + 32;
    const [nx, nz] = segN(P, i), capY = ys[i] - 2.45, cols = w > 16 ? [-w * .22, w * .22] : [0];
    if (openFn?.(px, pz, capY, nz, -nx, 1) || cols.length == 1 && onGround?.(px, pz, 1)) continue;
    box(B, px, capY, pz, min(w * .7, 12.5), 1.12, 1.7, TB[8], nx, nz, -1);
    for (const co of cols) {
      const cx = px + nx * co, cz = pz + nz * co;
      if (openFn?.(cx, cz, capY, nz, -nx, 1)) continue;
      const cg = heightAt(cx, cz) - 2.5;
      box(B, cx, cg, cz, 1.9, capY - cg + .1, 1.5, TB[8], nx, nz, -1);
    }
  }
}

const pointInPoly = (x, z, P) => insideWithMargin(P, P.length >> 1, x, z, 0);

function buildPlatformCanopy(B, P, z0, z1, ground, cl, winding, coll, det) {
  const ry = ground + cl, rc = PALETTE[cl == 4 ? 1 : 2], n = P.length >> 1, ori = winding < 0 ? -1 : 1;
  const T = cap(B, P, ry + .3, 1, rc); cap(B, P, ry, -1, rc, undefined, T);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], L = hypot(bx - ax, bz - az);
    if (L >= .05) wq(B, ax, az, bx, bz, ry, ry + .3, ori * (bz - az) / L, ori * (ax - bx) / L, ...rc);
  }
  const pc = PALETTE[3];
  for (let z = z0 + 8; z < z1 - 5; z += det ? 16 : 32) {
    let lo = 1e9, hi = -1e9;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const az = P[j * 2 + 1], bz = P[i * 2 + 1];
      if ((az > z) != (bz > z)) { const x = P[j * 2] + (P[i * 2] - P[j * 2]) * (z - az) / (bz - az); lo = min(lo, x); hi = max(hi, x); }
    }
    if (hi - lo < 1) continue;
    for (const f of cl == 6 ? [.15, .85] : [.5]) {
      const x = lo + (hi - lo) * f;
      if (!pointInPoly(x, z, P)) continue;
      const y = heightAt(x, z) - .2;
      box(B, x, y, z, .4, ry - y, .4, pc);
      if (det) coll.push({ pts: rect4(x, z, .2, .2, 1, 0), x0: x - .2, x1: x + .2, z0: z - .2, z1: z + .2, top: ry });
    }
  }
}

const COPING_H = .9, COPING_TONE = 1.12, AO_H = 3.2, AO_BASE = .62, PILOTI_P = .5, HIP_P = .3, BALC_H = 1.2, SLAB_ASPECT = 1.8, ROOFTOP_AC_P = .35;
const rect4 = (x, z, a, b, ux, uz) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]);

function buildChunkMesh(buf, lod, skip) {
  const isNear = lod == 'near', ch = decodeChunk(buf), noWallDetail = 10000;
  const wallB = geo(noWallDetail), glassB = geo(), shopB = geo(), detB = geo(noWallDetail), roadB = geo(0);
  const hcx0 = ch.tx * 500, hcz0 = ch.tz * 500;
  const maskHan = hanBR.some(b => overlaps(hcx0 - 120, hcz0 - 120, hcx0 + 620, hcz0 + 620, b.x0, b.z0, b.x1b, b.z1b));
  const ways = [], [gAdd, gAt] = grid25();
  for (const r of ch.roads) {
    const pts = [], f = r.flags;
    for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
    for (const p of maskHan && r.c != 8 && pts.length > 1 ? splitPolylineOutsideHan(pts, r.c > 4 ? 2 : 0) : [pts])
      ways.push({ c: r.c, w: r.w, f, b: !!(f & RFLAG_BRIDGE), o: !!(f & RFLAG_ONEWAY), u: !!(f & RFLAG_BUSLANE), pts: p });
  }
  if (isNear) ways.forEach((r, wi) => {
    if (r.c > 7) return;
    const P = r.pts, hw = r.w * .5, pad = hw + (r.c <= 4 && !r.b ? 14 : 2);
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = hypot(dx, dz) || 1;
      gAdd(ax, az, bx, bz, [ax, az, bx, bz, hw, dx / L, dz / L, wi, r.c, r.b ? 1 : 0], pad);
    }
  });
  const onRoad = (x, z, pad = 0, mc = 7, skp = -2) =>
    gAt(x, z).some(s => s[8] <= mc && (skp < -1 || !s[9] && s[7] !== skp) && segDist(x, z, s[0], s[1], s[2], s[3]) < s[4] + pad);
  const coll = [], veto = [], aroof = [], DQ = [];
  let bIdx = -1;
  const street = (x, z, p, skp) => onRoad(x, z, p, 4, skp), mainSt = (x, z, p) => onRoad(x, z, p, 3);
  const [bgAdd, bgAt] = grid25(), inB = (x, z, S, H) => bgAt(x, z).some(Q => Q !== S && !(Q.h < H) && pointInPoly(x, z, Q)); // [BLDG-A5cx] H: only footprints at least this tall (undefined → all, as before)
  const inR = (x, z, r, S) => [-r, 0, r].some(a => [-r, 0, r].some(b => inB(x + a, z + b, S)));
  // [BLDG-A5cx] Q.h: height on the polygon — shared-edge walls (two overlapping footprints on one edge line) yield to the taller one
  if (isNear) for (const { pts: Q, h } of ch.buildings) {
    Q.h = h;
    const X = Q.filter((_, i) => !(i & 1)), Z = Q.filter((_, i) => i & 1);
    bgAdd(min(...X), min(...Z), max(...X), max(...Z), Q);
  }
  for (const b of ch.buildings) {
    bIdx++;
    const h = b.h, k = b.k, isFill = !!(b.flags & BFLAG_FILL), P = b.pts, n = P.length >> 1;
    if (n < 3) continue;
    let gmin = 1e9, gmax = -1e9, gsum = 0, cx = 0, cz = 0, s = 0, bl = 0, ax = 0, az = 0, EL = [];
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], g = heightAt(x, z);
      gmin = min(gmin, g); gmax = max(gmax, g); gsum += g; cx += x; cz += z;
      x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
      const j = (i + 1) % n, ex = P[j * 2] - x, ez = P[j * 2 + 1] - z, L = hypot(ex, ez);
      s += x * P[j * 2 + 1] - P[j * 2] * z;
      gmin = min(gmin, heightAt(x + ex / 2, z + ez / 2));
      EL[i] = L; if (L > bl) { bl = L; ax = ex / L; az = ez / L; }
    }
    let a0 = 1e9, a1 = -1e9, w0 = 1e9, w1 = -1e9;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], a = x * ax + z * az, w = -x * az + z * ax;
      a0 = min(a0, a); a1 = max(a1, a); w0 = min(w0, w); w1 = max(w1, w);
    }
    cx /= n; cz /= n;
    const bA = (x1 - x0) * (z1 - z0), bM = min(x1 - x0, z1 - z0);
    const rR = (a, b) => rnd(round(a), round(b)), hr = (a, b) => rR(cx * a, cz * b);
    const inP = (x, z, m = 0) => insideWithMargin(P, n, x, z, m);
    const tv = (i, f) => [cx + (P[i * 2] - cx) * f, cz + (P[i * 2 + 1] - cz) * f], cb = (pts, x, z, r, y, o) => coll.push({ pts, x0: x - r, z0: z - r, x1: x + r, z1: z + r, top: y, ...o, bx: x0, bz: z0 });
    if (ch.tx == 12 && ch.tz == -28 && z0 >= -13765 && z1 <= -13542 && z1 >= -13566) {
      const cl = x0 >= 5988 && x1 <= 6026 && z1 - z0 > 215 ? 4 : x0 >= 6017 && x1 <= 6080 && z1 - z0 > 160 && z1 - z0 < 166 ? 6 : 0;
      if (cl) { buildPlatformCanopy(wallB, P, z0, z1, gmax, cl, s, coll, isNear); continue; }
    }
    const palaceGate = ch.tx == -1 && ch.tz == -3 &&
      abs(cx + 98.6) < 2 && abs(cz + 1160) < 2 &&
      abs(x1 - x0 - 21.9) < 1 && abs(z1 - z0 - 16.2) < 1;
    const gc = heightAt(cx, cz);
    const base = gmin - 1.2, top = max(min(gsum / n, gc) + h, gmax + 2.6);
    const r = hr(3, 3), r2 = rR(cz * 5, cx * 2);
    const ov = !palaceGate && !isFill && BLDG_COL.find(c => (cx - c[0]) ** 2 + (cz - c[1]) ** 2 < c[2]);
    const glass = ov ? ov[12] == 4 : !palaceGate && !isFill && procGlass(b.flags, k, h, r2);
    const pal = glass ? TB[0] : TB[2][k] || TB[2][0];
    const roofIdx = unpackRoofIndex(b.flags);
    const roofIsGiwa = palaceGate || (k == 2 && 33025 >> roofIdx & 1);
    const gA = (a1 - a0) / 2, gB = (w1 - w0) / 2, gw = roofIsGiwa && !palaceGate && h <= 8 && abs(s) > 6.4 * gA * gB && gA >= gB && gB <= 5 && gB >= 1.5;
    const tw = (hr(17, 19) - .5) * -.04, tv0 = .93 + r2 * .14, ac0 = ov && ov.slice(9, 12), dm = ov ? ov[13] : 0;
    const wc = ov ? ov.slice(3, 6) : lin(palaceGate ? PALETTE[4] : gw ? [.86, .84, .78].map(v => v - r * .05) : pal[fl(r * pal.length)].map((v, i) => clamp(v * tv0 + (i - 1) * tw, 0, 1)));
    const ovDet = ov && ov[12] < 4 ? 5000 + ov[12] * 1000 : 0;
    let rc = ov && ov[6] >= 0 ? ov.slice(6, 9) : lin(palaceGate ? PALETTE[5] : roofIdx > 0 && ROOF_PALETTE[roofIdx] ? ROOF_PALETTE[roofIdx].map((v, _, a, t = .93 + hr(7, 7) * .14) => min(1, v * t)) : k == 2 && r > .35 ? TB[3][1 + fl(rnd(round(cz), 7) * 2)] : TB[3][r > .7 ? 3 : 0]);
    const W = glass && isNear ? glassB : wallB;
    const bay = glass || k == 6 && h >= 12 ? 1.6 : k == 1 ? 3 : k == 4 ? 3.3 : (k == 3 ? 3.6 : 3.3) * (.8 + .35 * hr(13, 13));
    const floor = glass ? 3.8 : k == 4 || k == 7 ? 3.6 : k == 1 ? 2.9 : 3.1;
    const shopOK = !palaceGate && isNear && (h >= 6.5 || k == 3 && abs(s) > 60) && (k & 3) > 1;
    const detailFacade = isNear && !isFill && !roofIsGiwa && h >= 6 && top - base > 6;
    const facadeTop = detailFacade ? top - COPING_H : top, facadeH = facadeTop - gc;
    const rows = max(1, round(facadeH / floor));
    const floorA = k == 2 && h < 6 && facadeH < 3.96 && facadeH > 2.4 ? floor : facadeH > floor * .6 ? facadeH / rows : floor;
    const slabW = k == 1 && h >= 15 && !glass && n >= 4 && w1 - w0 > 4 && (a1 - a0) / (w1 - w0) >= SLAB_ASPECT ? w1 - w0 : 0;
    const balc = detailFacade && k == 1 && h >= 15 && !glass;
    let hipRise = 0;
    const gable = k == 6 && !glass && isNear && !isFill && h > 3 && h < 12 && n == 4;
    if (gable || k == 2 && !glass && !isFill && !roofIsGiwa && top - base > 6 && h >= 9 && h < 20 && n == 4 && hr(5, 5) < HIP_P) {
      if ([0, 1, 2, 3].every((i, _, A, a = (i + 3) % 4, b = (i + 1) % 4) => EL[i] >= 4 && abs((P[i * 2] - P[a * 2]) * (P[b * 2] - P[i * 2]) + (P[i * 2 + 1] - P[a * 2 + 1]) * (P[b * 2 + 1] - P[i * 2 + 1])) <= .17 * EL[a] * EL[i]))
        hipRise = min(gable ? 2 : 2.4, min(EL[0], EL[1]) * (gable ? .15 : .3));
    }
    if (k == 2 && h < 15 && !hipRise && !roofIsGiwa && (r * 9 % 1 < .28 || roofIdx < 3)) rc = lin(TB[3][roofIdx % 2 + 1]);
    const piloti = k == 2 && r2 < PILOTI_P && !glass && detailFacade && h >= 9 && h < 20;
    if (skip?.[bIdx >> 3] >> (bIdx & 7) & 1) {
      if (!ov && !glass && !palaceGate && !isFill && !gw && !hipRise && !balc && !piloti) { if (isNear) coll.push({ pts: P, x0, z0, x1, z1, top, k, gw }); aroof.push(bIdx, max(1, rc.reduce((a, v) => a * 64 + round(min(1, v) ** (1 / 2.2) * 63), 0))); continue; } // [ARCH-QA5] 원본 지붕색(sRGB 6비트×3) → 아키타입 평지붕
      veto.push(bIdx);
    }
    const lr = !hipRise && (k == 2 || k == 1 && h < 15) && h < 20, para = detailFacade && !glass && lr && h >= 9;
    let proceduralFacade = hipRise ? gable ? FACADE_GABLE : FACADE_HIP : 0;

    const lightV = windowUvOffset(windowBuildingSeed(cx, cz), k != 1 && k != 2 && (glass || k == 3 || k == 7));
    let per = 0, win = 0, sh = 0, q0 = DQ.length, PG, SG;
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
      const dx = xj - xi, dz = zj - zi, L = hypot(dx, dz);
      if (L < .05) continue;
      const ux = dx / L, uz = dz / L, ep = (t, o) => [xi + dx * t + nx * o, zi + dz * t + nz * o];
      let nx = dz / L, nz = -dx / L; if (s < 0) { nx = -nx; nz = -nz; }
      // [BLDG-A5cx] shared edge: 0.2 m inside this edge (middle and both ends) lies in a footprint at least as tall → this edge's facade 5 cm in (the taller wall wins the depth test; never a hole)
      if (isNear && [.5, .02, .98].every(t => inB(...ep(t, -.2), P, h))) xi -= nx * .05, zi -= nz * .05, xj -= nx * .05, zj -= nz * .05;
      const shade = .9 + .1 * abs(nx);
      const bays = max(1, round(L / (k == 4 && nz < -.5 ? 1.6 : bay) * (gw + 1))), u0 = round(per), u1 = u0 + bays;
      const edgeQuad = (builder, a, b, offset, y0, y1, color, detail) =>
        wq(builder, ...ep(a, offset), ...ep(b, offset), y0, y1, nx, nz, ...color, detail);
      let lo = base;
      const pw = k == 2 && [2, 4].some(o => inB(...ep(.25, o)) && inB(...ep(.75, o)));
      if (shopOK && L >= 3 && !pw) {
        const mx = (xi + xj) * .5, mz = (zi + zj) * .5;
        const fr = (f, d, p = 2) => f(mx + nx * d, mz + nz * d, p);
        if ((k != 2 || fr(mainSt, 4) || fr(mainSt, 10) || hr(11, 11) < .22) && (fr(street, 4) || fr(street, 10) || fr(street, 16, 1))) {
          const sc = lin(TB[1][fl(rR(mx, mz) * TB[1].length)]);
          const st = min(gc + 4.2, top - .6, facadeTop), b0 = max(base, gc), sb = max(1, round(L / 4.5)), vb = (b0 - st) / 4.2 + 1 + lightV;
          if (k == 6) {
            wq(wallB, xi, zi, xj, zj, base, st - 1.1, nx, nz, .2, .21, .22); wq(wallB, xi, zi, xj, zj, st - 1.1, st, nx, nz, .5, .5, .48);
            for (let f = 1; f < sb; f++) wq(wallB, ...ep(f / sb - .18 / L, .03), ...ep(f / sb + .18 / L, .03), base, st - 1.1, nx, nz, .03, .03, .03);
          } else {
            // [BLDG-A65] 법선 y = 칸 폭(m) / 500 — 상가 띠 셰이더(data/streamer-shaders.json, scripts/patches/a65.mjs)가 글자 간격을 칸 폭과 무관하게 맞추려고 읽음(기울기 0.8° 미만)
            quad(shopB, [[xi, b0, zi, u0, vb], [xj, b0, zj, u0 + sb, vb], [xj, st, zj, u0 + sb, 1 + lightV], [xi, st, zi, u0, 1 + lightV]], nx, L / sb / 500, nz, ...sc);
            const sa = max(1.6 / L, .5 - 6 / L);
            let c = fl(rR(mx, mz) * 7);
            if (k == 3 && L > 5.2 && r2 < .5 && !glass && !seq(48).some(q => inB(...ep(sa + (1 - 2 * sa) * q / 48, .15)))) {
              (SG ||= []).push(i);
              for (let f = 1; f < 4 && f < rows - 1; f++) {
                const y = gc + (f + .8) * floorA, h = rR(mx * f, mz) * 7;
                const a = sa + h % 1 * (.2 - sa * .4), b = 1 - sa - rR(mz, mx * f) * (.2 - sa * .4);
                const D = b - a, g = rR(mz * f, mx) * 3, w = D * (.35 + g % 1 * .45);
                const e = a + D * .1 + (D * .8 - w) * fl(g) / 2;
                const clearance = max(...[a, b, (a + b) / 2].map(t => heightAt(...ep(t, .1)))) + 2.6;
                if (!(y > clearance)) continue;
                c = (c + 1 + fl(h) % 6) % 7;
                edgeQuad(detB, a, b, .1, y, y + .4 * floorA, lin(TB[1][c]));
                // [BLDG-A64] 글자 줄 높이 0.08~0.32층(예전 가는 줄 0.17~0.23),uv(u 0~줄 길이 m, v -2~-1 표식) → 벽 셰이더(data/streamer-shaders.json, scripts/patches/a64.mjs)가
                //   획 조합 가짜 글자로 오려 냄(멀리선 예전 가는 줄). edgeQuad는 uv를 안 넘겨 wq 직접
                wq(detB, ...ep(e, .13), ...ep(e + w, .13), y + .08 * floorA, y + .32 * floorA, nx, nz, ...lin(TB[1][c % 6 > 2 ? 6 : 4]), 1e4, w * L, -2, -1);
              }
            }
            wq(wallB, xi, zi, xj, zj, base, b0, nx, nz, ...mul(wc, shade), 0);
          }
          lo = st;
          if (k == 3 && h >= 12 && h < 26 && n < 6 && r2 > .8) {
            const w = min(L * .6, 8), px = mx - nx * .6, pz = mz - nz * .6;
            if ([-.5, .5].every(a => [-.1, .1].every(b => (b = [px + ux * w * a - uz * b, pz + uz * w * a + ux * b], inP(...b) && !inB(...b, P))))) { box(detB, px, top + .8, pz, w, 2.4, .2, sc, ux, uz); for (const f of [-.4, .4]) box(detB, px + ux * w * f, top, pz + uz * w * f, .15, .8, .15, TB[15]); }
          }
        }
      }
      const sideWall = pw || slabW > 0 && abs(dx * ax + dz * az) / L < .5 && L <= slabW * 1.25;
      const [r0, g0, b0] = mul(wc, shade * (sideWall ? .94 : 1));
      const uLo = palaceGate || sideWall ? sideWall && r0 - b0 > (r0 + g0 + b0) / 8 ? -.06 : .06 : u0, uHi = palaceGate || sideWall ? .06 : u1;
      const gi = W == wallB ? heightAt(xi, zi) : 0, gj = W == wallB ? heightAt(xj, zj) : 0, gL = min(gi, gj) || gc;
      const aoY = gc + AO_H, ao = detailFacade && lo == base && aoY < facadeTop - .5;
      const lb = ao && glass && h >= 20, fA = ao ? lb || AO_BASE : 1, pil = ao && piloti;
      const wv = (j, y, f = 1) => W.v(j ? xj : xi, y, j ? zj : zi, nx, 0, nz, r0 * f, g0 * f, b0 * f, j ? uHi : uLo, (f === true ? 1.26 : (y - gc) / floorA) + lightV, ovDet || (y - (j ? gj : gi)));
      const A = pil ? -1 : wv(0, lo, fA), Bv = pil ? -1 : wv(1, lo, fA);
      let A2 = A, B2 = Bv;
      if (ao) {
        const y = pil ? gL + max(2.6, floorA * .77) : lb ? gc + 1.8 * floorA : aoY;
        A2 = wv(0, y); B2 = wv(1, y);
        if (pil) {
          proceduralFacade |= FACADE_PILOTI;
          const pc = mul(TB[12], shade), kc = mul([r0, g0, b0], .86);
          const cuts = L < 2.5 ? [L] : L > 9 ? [.8, L * .5 - .25, L * .5 + .25, L - .8, L] : [.8, L - .8, L];
          for (let c = 0, a, e = 0, j; e < 1; c++) {
            a = e; e = cuts[c] / L; j = c & 1 && [a, e].every(t => inP(...ep(t, -.8), .7)) && .8;
            edgeQuad(W, a, e, -j, lo, j ? facadeTop : y, c & 1 ? pc : kc, 2);
            if (j) wq(W, ...ep(a, 0), ...ep(a, -j), lo, facadeTop, ux, uz, ...kc, 2), wq(W, ...ep(e, 0), ...ep(e, -j), lo, facadeTop, -ux, -uz, ...kc, 2);
          }
        } else W.q(A, Bv, B2, A2, nx, 0, nz);
      }
      W.q(A2, B2, wv(1, facadeTop), wv(0, facadeTop), nx, 0, nz);
      if (balc && !sideWall && L >= 6 && (m => seq(m).every(t => [.1, .25].every(o => !inB(...ep((.05 + t * (L - .1) / m) / L, o)))))(ceil(L * 2))) {
        const bc = wc.map((v, i) => min(1, v * .3 + (i > 1 ? .6 : .62)) * shade), bu = mul(bc, .6), q = .2 / L, m2 = ceil(L / 2);
        const ge = max(...seq(m2).map(t => (t = ep(t / m2, .2), heightAt(...t) + (street(...t, .1) ? 2.5 : 2.2))));
        let lb = 0, lt = 0;
        for (let f = 1; f < rows; f++) {
          const y0 = gc + f * floorA, y1 = y0 + BALC_H;
          if (y1 > facadeTop - .2) break;
          if (y0 < ge) continue;
          lb ||= y1; lt = y1;
          edgeQuad(detB, q, 1 - q, .2, y0, y1, bc, 2);
          wq(glassB, ...ep(0, .1), ...ep(1, .1), y1, min(y0 + floorA - .35, facadeTop), nx, nz, .78, .85, .92, undefined, round(L / 1.6), .2, .96, 0);
          quad(detB, [ep(q, 0), ep(1 - q, 0), ep(1 - q, .2), ep(q, .2)].map(([x, z]) => [x, y0, z]), 0, -1, 0, ...bu, 2);
        }
        if (lb) {
          const sx = nx * .6, sz = nz * .6;
          coll.push({ pts: [xi, zi, xj, zj, xj + sx, zj + sz, xi + sx, zi + sz], x0: min(xi, xj, xi + sx, xj + sx), x1: max(xi, xj, xi + sx, xj + sx), z0: min(zi, zj, zi + sz, zj + sz), z1: max(zi, zj, zi + sz, zj + sz), top: lt, lb, ledge: floorA });
        }
      }
      if (detailFacade) {
        const cc = (dm & 1 ? ac0 : glass ? TB[11] : wc).map(v => min(1, v * (glass || ov ? 1 : COPING_TONE)) * shade);
        wq(wallB, xi, zi, xj, zj, facadeTop, top, nx, nz, ...cc);
        if (dm) {
          const ac = mul(ac0, shade), ew = (a, b, o, y0, y1) => edgeQuad(wallB, a, b, o, y0, y1, ac);
          if (dm & 1) ew(0, 1, 0, top, top + 1.35);
          if (dm & 2 && h >= 18 && L >= 4) for (const f of [.38, .74]) { const y = gc + facadeH * f; if (y > gc + 5 && y + 1.1 < facadeTop) ew(0, 1, .05, y, y + 1.05); }
          if (dm & 4 && L >= 6) { const w = .55 / L, y = max(lo, gc + 4.2); for (const a of [0, 1 - w]) ew(a, a + w, .05, y, top); }
        }
        const Q = [.99, .01].map(t => ep(t, -.15));
        if (para) L < 1.2 && sh++, [.01, .25, .5, .75, .99].every(t => [-.01, -.15].every(o => inP(...ep(t, o)))) && P.every((v, i, _, d = (xi - v) * nx + (zi - P[i + 1]) * nz, t = (v - xi) * ux + (P[i + 1] - zi) * uz) => i & 1 || d < 1e-3 || d > .15 || t < 0 || t > L) && DQ.push([[0, .2, .4, .6, .8, 1].map(t => ep(t, -.05)), () => {
          const pts = [0, 1, 1, 0].flatMap((t, i) => ep(t, i < 2 ? .01 : -.15)), t1 = top + 1, q = 1.1 / shade;
          wq(detB, ...pts.slice(0, 4), top - .1, t1, nx, nz, ...cc);
          wq(detB, ...pts.slice(4), top, t1, -nx, -nz, ...cc);
          quad(detB, [0, 2, 4, 6].map(i => [pts[i], t1, pts[i + 1]]), 0, 1, 0, ...mul(cc, q));
          PG ? PG.pts.push(xi, zi, xj, zj, ...Q.flat()) : coll.push(PG = { pts: [xi, zi, xj, zj, ...Q.flat()], x0, z0, x1, z1, top: t1, bx: x0, bz: z0, in: 1 });
        }, top]);
      }
      per += bays; if (!sideWall && !palaceGate) win += bays;
    }
    if (isNear && dm & 8 && inP(cx, cz, 4)) {
      const w = min(bM * .44, 14);
      box(detB, cx, top + .7, cz, w, 2.2, .55, wc, ax, az);
      box(detB, cx, top + 2.9, cz, w + .4, .35, .75, ac0, ax, az);
      for (const f of [-.35, .35]) box(detB, cx + ax * w * f, top, cz + az * w * f, .3, .7, .3, ac0);
    }
    if (sh >= n * .4) DQ.length = q0;
    if (!gw) cap(wallB, P, top, 1, rc, roofIsGiwa ? -noWallDetail : noWallDetail);

    const core = isNear && !isFill && !hipRise && bA > 250 && h >= 12 && n >= 4;
    if (core) {
      const oc = wc.map((v, i) => v * (i > 1 ? .9 : .88));
      if (slabW > 0) {
        const len = a1 - a0, cores = max(1, round(len / 24)), cd = slabW * .55;
        for (let c = 0; c < cores; c++) {
          const a = a0 + len * (c + .5) / cores, ox = a * ax - (w0 + w1) * .5 * az, oz = a * az + (w0 + w1) * .5 * ax;
          if (inP(ox, oz, min(3, cd * .5))) box(detB, ox, top, oz, 6, 3.2, cd, oc, ax, az);
        }
      } else if (inP(cx, cz, bM * .16)) box(wallB, cx, top, cz, bM * .22, 3, bM * .22, oc);
    }

    if (isNear && !isFill && !roofIsGiwa && lr && h >= 6 && abs(s) >= 80) {
      const hv = hr(11, 13), O = [[cx, cz, bM * .16 + 1]], fr = (x, z, r) => O.every(([a, b, q]) => hypot(x - a, z - b) > q + r);
      if (hv < .7) {
        const [px, pz] = tv(fl(rR(cz * 17, cx * 19) * n), .45), sz = 1.2 + hv * .8, hs = sz * .5;
        if (inP(px, pz, hs + .4) && rect4(px, pz, hs, hs, 1, 0).every((x, i, A) => i & 1 || inP(x, A[i + 1], .25)) && !inR(px, pz, hs, P)) {
          const th = .8 + hv * .4;
          box(detB, px, top, pz, sz, th, sz, TB[14][fl(hv * 97) % TB[14].length]);
          O.push([px, pz, sz]);
          cb(rect4(px, pz, hs, hs, -1, 0), px, pz, hs, top + th, { tank: 1 });
        }
      }
      if (k == 2 && h >= 9 && hv >= .7) {
        const v = fl(hv * 7) % n, el = EL[0] || 1, ux = (P[2] - P[0]) / el, uz = (P[3] - P[1]) / el, w = 3 + (hv - .7) * 3.3;
        for (const f of [.5, .3]) {
          const [qx, qz] = tv(v, f), R = rect4(qx, qz, w / 2, 1.5, ux, uz);
          if ([w / 2, 0].every(a => [1.5, 0].every(b => rect4(qx, qz, a, b, ux, uz).every((x, i, A) => i & 1 || inP(x, A[i + 1], .3) && !inB(x, A[i + 1], P)))) && (!core || hypot(qx - cx, qz - cz) > 2.6 + bM * .16)) {
            O.push([qx, qz, 2.6]);
            box(detB, qx, top, qz, w, 2.4, 3, wc.map(c => min(1, c * 1.15)), ux, uz);
            const D = (cz - qz) * ux > (cx - qx) * uz ? 1 : -1, vx = -uz * D, vz = ux * D, ex = qx + vx * 1.52, ez = qz + vz * 1.52;
            wq(detB, ex - ux * .45, ez - uz * .45, ex + ux * .45, ez + uz * .45, top, top + 2, vx, vz, .1, .1, .11);
            cb(R, qx, qz, 2.6, top + 2.4);
            break;
          }
        }
      }
      if (hr(23, 29) < ROOFTOP_AC_P) {
        const [qx, qz] = tv(fl(hr(31, 37) * n), .7);
        if (inP(qx, qz, .8) && !inR(qx, qz, .45, P) && fr(qx, qz, .6)) box(detB, qx, top, qz, .9, .65, .45, TB[15]);
      }
      const g = hr(41, 43);
      if (k == 2 && g < .2) {
        const e = fl(g * 5 * n), f = (e + 1) % n, ax = P[e * 2], az = P[e * 2 + 1], L = hypot(P[f * 2] - ax, P[f * 2 + 1] - az), ux = (P[f * 2] - ax) / L, uz = (P[f * 2 + 1] - az) / L;
        const D = s < 0 ? -1 : 1, ok = (t, d, r) => (t = [ax + ux * t - uz * D * d, az + uz * t + ux * D * d], inP(...t, r + .25) && !inR(...t, r, P) && fr(...t, r)) && t;
        for (let t = 1, i = 0, q; t < min(L - .6, 6); t += 1.1, i++) if (q = ok(t, .9, .5)) box(detB, q[0], top, q[1], ...i % 4 > 2 ? [.7, .3, .7, lin([.55, .1, .08])] : [.45, .45, .45, lin([.25, .5, .2])], ux, uz);
        const q = g < .1 && ok(L / 2, 2.4, 1.1);
        if (q) box(detB, q[0], top, q[1], 1.8, .45, 1.2, lin([.6, .42, .25]), ux, uz);
      }
    }

    let ridge;
    const Q = gw ? rect4((a0 + gA) * ax - (w0 + gB) * az, (a0 + gA) * az + (w0 + gB) * ax, gA + .6, gB + .6, ax, az) : P;
    if (gw) hipRise = gB * .6;
    if (hipRise) {
      const [ax, az, bx, bz, qx, qz, dx2, dz2] = !gw && EL[0] < EL[1]
        ? [...Q.slice(2), ...Q.slice(0, 2)] : Q;
      const yb = top - gw * .18;
      const Lx = bx - ax, Lz = bz - az, LL = hypot(Lx, Lz), ux = Lx / LL, uz = Lz / LL;
      const run = hypot(qx - bx, qz - bz) * .5, ins = gable ? 0 : min(run, LL * .5 - .1);
      const mx = (ax + bx + qx + dx2) * .25, mz = (az + bz + qz + dz2) * .25, ry = top + hipRise;
      const hl = LL * .5 - ins, r1x = gable ? (ax + dx2) * .5 : mx - ux * hl, r1z = gable ? (az + dz2) * .5 : mz - uz * hl, r2x = gable ? (bx + qx) * .5 : mx + ux * hl, r2z = gable ? (bz + qz) * .5 : mz + uz * hl;
      ridge = [r1x, r1z, r2x, r2z, hipRise, run, ins];
      const hc = gable ? TB[13][r * 2 | 0] : rc;
      const face = (pts, wall, f = 1) => {
        const [x0e, , z0e] = pts[0], [x1e, , z1e] = pts[1];
        let ex = z1e - z0e, ez = -(x1e - x0e); const l = hypot(ex, ez); ex /= l; ez /= l; if (((x0e + x1e) * .5 - mx) * ex + ((z0e + z1e) * .5 - mz) * ez < 0) { ex = -ex; ez = -ez; }
        const nl = hypot(ex * hipRise, run, ez * hipRise) * f, fy = run / nl;
        const [fnx, fny, fnz, c, sh] = wall ? [ex, 0, ez, wc, 1] : [ex * hipRise / nl, fy, ez * hipRise / nl, f < 0 ? PALETTE[6] : hc, .82 + .18 * fy];
        quad(wallB, pts, fnx, fny, fnz, ...mul(c, sh), gw && f > 0 ? -noWallDetail : undefined);
        gw && f > 0 && face(pts, 0, -1);
      };
      const y = yb + gw * .3, K = [[ax, y, az], [bx, y, bz], [qx, y, qz], [dx2, y, dz2]], R = [[r1x, ry, r1z], [r2x, ry, r2z]];
      if (gw) {
        for (let i = 0; i < 4; i++) { const a = K[i], e = K[i + 1 & 3], m = [(a[0] + e[0]) / 2, yb, (a[2] + e[2]) / 2], p = R[i + 1 >> 1 & 1], o = R[+(i < 2)], c = p.map((v, j) => (v + o[j]) / 2); face([a, m, c, p]); face([m, e, o, c]); }
        box(wallB, mx, ry - .1, mz, hl * 2 + .3, .3, .3, PALETTE[0], ux, uz); box(wallB, mx, ry + .2, mz, hl * 2 + .4, .12, .22, mul(hc, .7), ux, uz);
      } else {
        face([K[0], K[1], R[1], R[0]]); face([K[2], K[3], R[0], R[1]]); face([K[1], K[2], R[1]], gable); face([K[3], K[0], R[0]], gable);
      }
    }

    if (isNear) coll.push({ pts: P, x0, z0, x1, z1, top: top + hipRise, ridge, k, gw, proceduralFacade, pil: piloti, win: win * rows, sg: SG });
  }

  const [giAdd, giAt] = grid25();
  for (const b of coll) giAdd(b.x0, b.z0, b.x1, b.z1, b);
  for (const [T, f, Y] of DQ) if (!T.some(([x, z]) => giAt(x, z).some(b => b.top > Y && pointInPoly(x, z, b.pts)))) f();

  const rbts = [], sk = (x, z, s) => round(x * s) + ',' + round(z * s), RY = TB[5];
  const tryRbt = (pts, list) => {
    const n = pts.length, w = max(...list.map(r => r.w));
    if (n < 6) return;
    let cx = 0, cz = 0, rMin = 1e9, rMax = 0, rSum = 0;
    for (const [x, z] of pts) { cx += x; cz += z; }
    cx /= n; cz /= n;
    for (const [x, z] of pts) { const d = hypot(x - cx, z - cz); rMin = min(rMin, d); rMax = max(rMax, d); rSum += d; }
    const rAvg = rSum / n, inR = rAvg - w * .5;
    if (rAvg < 7 || rAvg > 55 || rMin / (rMax || 1) < .72) return;
    for (const r of list) r.t = [cx, cz];
    rbts.push([cx, cz, rAvg + w * .5 + 2]);
    if (isNear && inR >= 2.2 && !coll.some(b => overlaps(cx - inR - 1.2, cz - inR - 1.2, cx + inR + 1.2, cz + inR + 1.2, b.x0, b.z0, b.x1, b.z1)))
      rbtIsland(roadB, cx, cz, inR, RY[0] + .02);
  };
  const oe = isNear ? {} : null;
  for (const r of ways) {
    const P = r.pts, n = P.length;
    if (r.b || n < 2) continue;
    if (r.c <= 5 && n >= 6 && hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 20) { tryRbt(P, [r]); if (r.t) continue; }
    if (oe && r.c <= 4 && r.o) {
      const k0 = sk(...P[0], .5), k1 = sk(...P[n - 1], .5);
      if (k0 !== k1) (oe[k0] ||= []).push([r, k1]);
    }
  }
  if (oe) for (const k0 in oe) for (const e0 of oe[k0]) {
    if (e0[0].t) continue;
    const st = [[e0]]; let steps = 0;
    while (st.length && ++steps < 400) {
      const cur = st.pop(), last = cur.at(-1);
      if (last[1] === k0 && cur.length >= 2) {
        tryRbt(cur.flatMap(e => e[0].pts.slice(0, -1)), cur.map(e => e[0]));
        if (e0[0].t) break;
        continue;
      }
      if (cur.length < 12) for (const nx of oe[last[1]] || [])
        if (!nx[0].t && !cur.some(x => x[0] === nx[0])) st.push([...cur, nx]);
    }
  }

  const [, TIER_H, DEFAULT_BRIDGE_H] = PROFILE, brEnds = {}, brH = {}, isLandBr = r => r.b && r.c <= 5 && r.pts.length > 1;
  for (const r of ways) if (isLandBr(r)) {
    const exp = r.x = !!(r.f & RFLAG_EXPLICIT), tier = r.l = (r.f & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT;
    const dh = r.dh = exp ? tier == 3 ? 0 : TIER_H[tier] : DEFAULT_BRIDGE_H[r.c] ?? 5.8;
    if (dh) for (const p of [r.pts[0], r.pts.at(-1)]) { const k = sk(...p, .25); brEnds[k] = (brEnds[k] || 0) + 1; brH[k] = min(brH[k] ?? 99, dh); }
  }

  const hitsBldg = (x, z) => giAt(x, z).some(b => pointInPoly(x, z, b.pts));
  const jAt = (x, z, wi, ux, uz) => {
    let d = 18;
    for (const [rx, rz, rr] of rbts) d = min(d, hypot(rx - x, rz - z) - rr);
    for (const s of gAt(x, z)) {
      if (s[9] || s[8] > 4 || s[7] === wi) continue;
      const sd = segDist(x, z, s[0], s[1], s[2], s[3]);
      if (abs(ux * s[5] + uz * s[6]) < .85) d = min(d, sd - (s[4] + 1.5));
      else if (_st > .02 && _st < .98 && sd < s[4] + 1.2) d = min(d, (sd - s[4]) * 4);
    }
    return d;
  };
  const onGround = isNear ? (x, z, pad) => street(x, z, pad, -1) : null;
  const roadStep = isNear ? 3 : 12, sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t), elevList = [], [eAdd, eAt] = grid25();
  const smA = (a, k) => { for (; k--; ) for (let i = 1; i + 1 < a.length; i++) a[i] = .25 * a[i - 1] + .5 * a[i] + .25 * a[i + 1]; };
  const extPt = (a, b, e) => { const l = hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) * e / l, a[1] + (a[1] - b[1]) * e / l, e / l]; };
  for (let wi = 0; wi < ways.length; wi++) {
    const r = ways[wi];
    if (!isNear && r.c > 3 && r.c != 8) continue;
    const c = r.c, w = r.w, pts = r.pts, P = [pts[0]];
    let wayLen = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], segL = hypot(bx - ax, bz - az), m = max(1, ceil(segL / (r.t ? 2.2 : roadStep)));
      wayLen += segL;
      if (r.t && m > 1) {
        const [rcx, rcz] = r.t, a0 = atan2(az - rcz, ax - rcx), r0 = hypot(ax - rcx, az - rcz), r1 = hypot(bx - rcx, bz - rcz);
        let da = atan2(bz - rcz, bx - rcx) - a0;
        if (da > PI) da -= 6.283185; else if (da < -PI) da += 6.283185;
        for (let k = 1; k <= m; k++) { const t = k / m, ang = a0 + da * t, rad = r0 + (r1 - r0) * t; P.push([rcx + Mcos(ang) * rad, rcz + Msin(ang) * rad]); }
      } else for (let k = 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
    }
    if (P.length < 2) continue;
    const rCol = lin(TB[4][ch.tx == -12 && ch.tz == 7 && c == 7 && pts.every(([x, z]) => x >= -5545 && x <= -5503 && z >= 3886 && z <= 3901) ? 6 : c]);
    const rFlg = +r.o | (r.u && c > 0 || c == 1 && w >= 17.5 && !r.b && !r.t) * 2 | (r.t ? 4 : 0) | (c == 0 || r.b) * 8;
    const rCode = c <= 4 && w >= 5 ? clamp(round(w * 5), 10, 200) * 16 + rFlg : 0;
    const ry = r.y = r.t ? RY[0] + .02 : RY[c] + (c <= 5 ? min(.0025, wayLen * 3e-5) + ((wi * 7) & 15) * 3.5e-4 : 0);

    if (isLandBr(r)) {
      let tot = 0; const dist = [0], n = P.length, last = n - 1;
      for (let i = 1; i < n; i++) dist.push(tot += sl(P, i));
      const exp = r.x, tier = r.l;
      const endC = [0, last].map((idx, e) => {
        const p = P[idx], a = P[e ? idx - 1 : 0], b = P[e ? idx : 1], l = sl(P, e ? idx : 1) || 1;
        const hy = maskHan ? hanHit(...p, (b[0] - a[0]) / l, (b[1] - a[1]) / l, 1) : null;
        return [exp ? !!(r.f & (e ? RFLAG_CONT1 : RFLAG_CONT0)) || hy != null : max(abs(p[0] - hcx0 - 250), abs(p[1] - hcz0 - 250)) > 228 || brEnds[sk(...p, .25)] > 1, hy];
      });
      const c0 = endC[0][0], c1 = endC[1][0], isLow = exp ? tier == 3 && !c0 && !c1 : c > 0 && !(c0 && c1) && tot <= 45;
      if (exp ? (isLow ? tot >= 6 : tot >= 4 || c0 || c1) : (tot >= 22 || c0 || c1)) {
        const g = P.map(p => heightAt(...p)), d0 = P.map(p => datumAt(...p)), dy = isLow ? RY[c] : RY[0], wf = 3.55 + (isLow ? 1.5 : 4.5);
        const deckH = isLow ? .45 : r.dh || .45;
        const [h0, h1] = endC.map(([on, hy], e) => {
          const i = e ? last : 0, bh = brH[sk(...P[i], .25)] ?? deckH;
          return !on || isLow ? 0 : hy != null ? max(0, hy - d0[i] - dy) : tier == 3 ? bh : min(deckH, bh);
        });
        const one = c0 != c1, rampL = min(one ? 64 : 46, tot * (one ? .95 : .48)) || 1, minCl = min(deckH, 4.5);
        const ys = P.map((p, i) => {
          const u = dist[i] / (tot || 1);
          if (isLow) { const y = g[0] + (g[last] - g[0]) * u + dy + deckH * Msin(PI * u); return coverAt(...p) == 3 ? max(y, wf) : max(y, g[i] + dy); }
          const w0 = sm(dist[i] / rampL), w1 = sm((tot - dist[i]) / rampL), env = min(c0 ? 1 : w0, c1 ? 1 : w1);
          const b0 = c0 ? d0[i] : g[0] + (d0[i] - g[0]) * w0, base = c1 ? b0 : g[last] + (b0 - g[last]) * w1;
          const y = max(base + dy + deckH + (h0 - deckH) * (1 - w0) + (h1 - deckH) * (1 - w1), g[i] + dy + minCl * env);
          return coverAt(...p) == 3 ? max(y, g[i] + (wf - g[i]) * env) : y;
        });
        for (const [e, i, h] of [[0, 0, h0], [1, last, h1]])
          ys[i] = max((endC[e][0] && !isLow ? d0[i] : g[i]) + dy + h, endC[e][0] && coverAt(...P[i]) == 3 ? wf : -1e9);
        smA(ys, isLow ? 16 : 64);
        if (isNear) { r.pts = P; r.ys = ys; }
        for (let i = 0; i < last; i++) eAdd(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], [P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], ys[i], ys[i + 1], w * .5, wi], w * .5 + 3);
        const vp = P.slice(), vy = ys.slice();
        if (!isLow) for (const [e, a, b] of [[0, 0, 1], [1, last, last - 1]]) if (endC[e][0] && endC[e][1] == null) {
          const q = extPt(P[a], P[b], min(w * .06, .75)), k = e ? vp.length : 0;
          vp.splice(k, 0, q); vy.splice(k, 0, ys[a] + (ys[a] - ys[b]) * q[2]);
        }
        elevList.push([vp, vy, w, c, isLow, wi, rCol, rCode]);
        continue;
      }
    }

    if (isNear && c <= 4 && !r.b && !r.t) {
      const norms = P.map((_, i) => segN(P, i)), jc = P.map(([px, pz], i) => jAt(px, pz, wi, norms[i][1], -norms[i][0]));
      const rp = P.slice(), ext = min(w * .28, 2.2);
      for (const [a, b] of [[0, 1], [P.length - 1, P.length - 2]]) if (street(...P[a], .5, wi)) rp[a] = extPt(P[a], P[b], ext);
      ribbon(roadB, rp, w, ry, rCol, 0, .2, rCode, rCode ? (ex, ez, i) => clamp((min(jc[i], jAt(ex, ez, wi, norms[i][1], -norms[i][0])) + 6) / 24, 0, 1) : 0);
      const swFull = c <= 1 ? 4 : c <= 3 ? 3 : 1.8, hw = w * .5, runs = [], offsets = [], cands = swFull > 1.8 ? [swFull, 1.8] : [swFull];
      for (const s of [1, -1]) {
        let q = [], qLen = 0, qW = 0;
        const flush = () => {
          if (q.length > 1 && qLen >= 3) {
            const start = roadB.p.length, e = [[hw, -.02], [hw + .04, .13], [hw + .24, .135]];
            ribbon(roadB, q, qW, ry + .13, TB[6], s * (hw + qW * .5), s, 1);
            extrude(roadB, q, ry, s > 0 ? e : e.reverse().map(([a, b]) => [-a, b]), TB[7]);
            if ((c == 1 || c == 2) && s > 0 && qW === swFull) { runs.push(q); offsets.push(start); }
          }
          q = []; qLen = qW = 0;
        };
        for (let i = 0; i < P.length; i++) {
          const [px, pz] = P[i], [nx, nz] = norms[i], ux = nz, uz = -nx, pt = d => [px + nx * s * d, pz + nz * s * d];
          let wOk = 0;
          if (jc[i] >= 1 && !street(...pt(hw + .35), .15, wi)) for (const sw of cands) {
            const m = pt(hw + sw * .5), o = pt(hw + sw);
            if (!street(...m, .35, wi) && !street(...o, .35, wi) && jAt(...m, wi, ux, uz) >= .5 && jAt(...o, wi, ux, uz) >= .5 && !hitsBldg(...o)) { wOk = sw; break; }
          }
          if (wOk) {
            if (qW && qW !== wOk) flush();
            qW = wOk;
            if (q.length) qLen += hypot(px - q.at(-1)[0], pz - q.at(-1)[1]);
            q.push(P[i]);
          } else flush();
        }
        flush();
      }
      if (runs.length) { r.s = runs; r.so = offsets; }
    } else ribbon(roadB, P, w, ry, rCol, 0, .2, isNear || c <= 2 ? rCode : 0);
  }
  for (const [P, ys, w, c, isLow, wi, rCol, rCode] of elevList) {
    const openFn = (x, z, y, ux, uz, pier) => {
      const hit = sy => pier ? sy <= y + 2.6 : abs(sy - y) < 3.4;
      for (const s of eAt(x, z)) if (s[7] != wi && segDist(x, z, s[0], s[1], s[2], s[3]) < s[6] + (pier ? 1.6 : _st % 1 ? .25 : -.25) && hit(s[4] + (s[5] - s[4]) * _st)) return 1;
      const hy = maskHan ? hanHit(x, z, ux, uz, 3) : null;
      return hy != null && hit(hy);
    };
    ribbon(roadB, P, w, ys, rCol, 0, .2, rCode);
    buildViaduct(roadB, P, ys, w, c, isNear, onGround, isLow, openFn);
  }

  if (isNear) {
    const node = {};
    ways.forEach((r, wi) => {
      if (r.c <= 4 && !r.b && !r.t) r.pts.forEach((p, i) => (node[sk(...p, 2)] ||= [p[0], p[1], []])[2].push([wi, i]));
    });
    for (const k in node) {
      const [jx, jz, arms] = node[k], dirs = []; let maxHW = 0, minDot = 1;
      for (const [wi, i] of arms) {
        const P = ways[wi].pts, hw = ways[wi].w * .5;
        maxHW = max(maxHW, hw);
        for (const d of [-1, 1]) {
          const p = P[i + d]; if (!p) continue;
          const dx = p[0] - jx, dz = p[1] - jz, L = hypot(dx, dz) || 1;
          dirs.push([dx / L, dz / L, wi, hw]);
        }
      }
      for (let a = 0; a < dirs.length; a++) for (let b = a + 1; b < dirs.length; b++)
        minDot = min(minDot, abs(dirs[a][0] * dirs[b][0] + dirs[a][1] * dirs[b][1]));
      if (minDot >= .85 || dirs.length < 3 && arms.length < 2) continue;
      for (const [wi, i] of arms) {
        const r = ways[wi]; if (r.w < 6) continue;
        for (const dir of [-1, 1]) {
          const p = r.pts[i + dir]; if (!p) continue;
          const lx = p[0] - jx, lz = p[1] - jz, len = hypot(lx, lz) || 1, dx = lx / len, dz = lz / len;
          let chW = 0;
          for (const [vx, vz, wj, hwj] of dirs) if (wj != wi && abs(dx * vx + dz * vz) < .85 && hwj > chW) chW = hwj;
          const at = clamp((chW || maxHW * .6) + 1.5, 5.5, 22) + .5, dLen = min(12.2, len - at - 1);
          if (dLen < 3.6) continue;
          const rx = dz, rz = -dx, hw = r.w * .5, dy = (r.y || RY[r.c]) + .022;
          const p0x = jx + dx * at, p0z = jz + dz * at, mx = p0x + dx * 1.8, mz = p0z + dz * 1.8;
          if (street(mx, mz, .4, wi) || jAt(mx, mz, wi, dx, dz) < .2) continue;
          const ha = (!r.o || dir < 0) && dLen >= 6 && jAt(p0x + dx * 7.5, p0z + dz * 7.5, wi, dx, dz) >= 4 ? 1 : 0;
          const nxC = hw > 7 ? 4 : 2, base = roadB.p.length / 3;
          for (let iz = 0; iz <= 3; iz++) {
            const wv = dLen * iz / 3;
            for (let ix = 0; ix <= nxC; ix++) {
              const u = -hw + 2 * hw * ix / nxC, vx = p0x + dx * wv + rx * u, vz = p0z + dz * wv + rz * u;
              roadB.v(vx, heightAt(vx, vz) + dy, vz, 0, 1, 0, hw / 30, +r.o, ha, u, wv, 2);
            }
          }
          for (let iz = 0; iz < 3; iz++) for (let ix = 0; ix < nxC; ix++) {
            const a = base + iz * (nxC + 1) + ix, c2 = a + nxC + 1;
            roadB.q(a, a + 1, c2 + 1, c2, 0, 1, 0);
          }
        }
      }
    }
  }

  const trees0 = [], trees1 = [];
  if (isNear && (activeTiles.length || OV)) {
    const cell = G?.cell || 10, gX0 = G ? G.x0 : hcx0, gZ0 = G ? G.z0 : hcz0;
    const i0 = fl((hcx0 - gX0) / cell), i1 = fl((hcx0 + 500 - gX0) / cell);
    const j0 = fl((hcz0 - gZ0) / cell), j1 = fl((hcz0 + 500 - gZ0) / cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const gx = gX0 + i * cell, gz = gZ0 + j * cell, cv = coverAt(gx, gz);
      if (!(rnd(i, j) < [0, .36, .12, 0, 0, .05][cv])) continue;
      const x = gx + (rnd(j, i) - .5) * 9, z = gz + (rnd(i + 7, j) - .5) * 9;
      if (x < hcx0 || x >= hcx0 + 500 || z < hcz0 || z >= hcz0 + 500 || inLandmarkPlaza(x, z) || onRoad(x, z, 2) || hitsBldg(x, z)) continue;
      const y = heightAt(x, z);
      if (y > 560 && rnd(i, j + 3) < .6) continue;
      (cv == 1 && rnd(i + 1, j) < .55 ? trees0 : trees1).push(x, y, z, cv == 1 ? 10 + rnd(i, j + 1) * 8 : 6.5 + rnd(i, j + 1) * 5, rnd(i + 2, j) * 6.28);
    }
  }

  const transfers = [], pk = b => b.k(transfers);
  let trees0Mats = null, trees1Mats = null, treeBs = null;
  if (trees0.length + trees1.length) {
    let tx0 = 1e9, ty0 = 1e9, tz0 = 1e9, tx1 = -1e9, ty1 = -1e9, tz1 = -1e9;
    const fillKind = src => {
      const count = src.length / 5;
      if (!count) return null;
      const mats = new Float32Array(count * 16);
      for (let k = 0; k < count; k++) {
        const o = k * 5, x = src[o], y = src[o + 1], z = src[o + 2], h = src[o + 3], rot = src[o + 4];
        const c = Mcos(rot) * h, sn = Msin(rot) * h, pad = h * .65 + 2;
        mats.set([c, 0, -sn, 0, 0, h, 0, 0, sn, 0, c, 0, x, y, z, 1], k * 16);
        tx0 = min(tx0, x - pad); tx1 = max(tx1, x + pad);
        ty0 = min(ty0, y - h * .15); ty1 = max(ty1, y + h + 2);
        tz0 = min(tz0, z - pad); tz1 = max(tz1, z + pad);
      }
      transfers.push(mats.buffer);
      return mats;
    };
    trees0Mats = fillKind(trees0); trees1Mats = fillKind(trees1);
    const cx = (tx0 + tx1) * .5, cy = (ty0 + ty1) * .5, cz = (tz0 + tz1) * .5;
    treeBs = [cx, cy, cz, hypot(tx1 - cx, ty1 - cy, tz1 - cz)];
  }

  const road = pk(roadB);
  const roadSegs = isNear ? ways.filter(w => w.c <= 7).map(({ c, w, b: bridge, pts, ys, s: sidewalkRuns, so }) => ({
    c, w, bridge, pts, ys, sidewalkRuns, sidewalkSide: 1,
    sidewalkSurfaces: so?.map((start, i) => road.pos.subarray(start, start + sidewalkRuns[i].length * 6)),
  })) : null;

  return {
    result: {
      tx: ch.tx, tz: ch.tz, lod,
      wall: pk(wallB), det: pk(detB), glass: pk(glassB), shop: pk(shopB), road,
      archVeto: veto.length ? veto : null, archRoof: aroof.length ? aroof : null, trees0Mats, trees1Mats, treeBs, coll: isNear ? coll : null, roadSegs,
    },
    transfers,
  };
}

self.onmessage = ({ data: m }) => {
  const { type: tp, id, key, demBuf } = m, pm = (o, t) => self.postMessage(o, t);
  if (tp == 'init') {
    G = m.grid; OV = m.overview || OV; hanBR = m.hanBridges || hanBR; ROOF_PALETTE = m.roofPalette || ROOF_PALETTE;
    BLDG_COL = m.bldgColors || BLDG_COL; LM_TREE_CLEAR = m.treeClear || LM_TREE_CLEAR;
    if (m.tables) { TB = m.tables; PALETTE = TB[16]; PROFILE = TB[17]; }
    return pm({ type: 'ready' });
  }
  if (tp != 'build') return;
  try {
    activeTiles = [demBuf, ...(m.extraDemBufs || [])].filter(Boolean).map(b => decodeTerrainTile(b, 1));
    const { result, transfers } = buildChunkMesh(m.buffer, m.lod, m.arch);
    pm({ type: 'built', id, key, ...result }, transfers);
  } catch (err) {
    pm({ type: 'error', id, key, message: err.message });
  } finally { activeTiles = []; }
};
