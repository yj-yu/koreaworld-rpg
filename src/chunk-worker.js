// Web Worker: 500m 바이너리 청크 오프스레드 지오메트리 빌더 (Zero-copy Transferable, 무의존 경량 코어)
import earcut from './earcut.js';
import {
  decodeChunk, decodeBaseTile, TERRAIN_TILE_SIZE,
  BFLAG_FILL, RFLAG_BRIDGE,
  RFLAG_CONT0, RFLAG_LAYER_SHIFT, RFLAG_EXPLICIT, REGIONAL_ROUTED,
  FACADE_PILOTI, FACADE_GABLE, FACADE_HIP,
  unpackRoofIndex, rnd, procGlass, quadFlip, quadH, eraPalette, eraNoCurtain,
} from './chunk-base.js';
import { windowBuildingSeed, windowUvOffset } from './night-windows.js';
const { min, max, hypot, sqrt, round, abs, floor: fl, ceil, sin: Msin, cos: Mcos, PI } = Math, INF = 1e9;
const clamp = (v, a, b) => max(a, min(b, v)), seq = n => [...Array(n + 1).keys()];
const lin = c => c.map(v => v ** 2.2), mul = (c, k) => c.map(v => v * k);
const hitC = (A, x, z) => A?.find(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2]);
const overlaps = (x, z, r, ax, az, bx, bz) => x + r >= ax && x - r <= bx && z + r >= az && z - r <= bz;
const sdir = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = sqrt(dx*dx + dz*dz), q = L || 1; return [dx / q, dz / q, L]; };
const dst = (a, b) => sqrt((a[0]-b[0])**2+(a[1]-b[1])**2), mix = (a, b, t) => a + (b - a) * t;
const lp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const eachPt = (A, f) => A.every((x, i) => i & 1 || f(x, A[i + 1]));
const mkC = (pts, x0, z0, x1, z1, top, o) => ({ pts, x0, z0, x1, z1, top, ...o });
const bounds = () => [INF, INF, INF, -INF, -INF, -INF];
const bMid = b => [0, 1, 2].map(i => (b[i] + b[i+3]) * .5);
let I, activeTiles = [], TB = [], PALETTE, PROFILE, KC, AR, SM, finish;

function polyBB(P, ax = 1, az = 0) {
  let x0 = INF, z0 = INF, x1 = -INF, z1 = -INF;
  for (let i = 0; i < P.length; i += 2) {
    const x = P[i] * ax + P[i + 1] * az, z = -P[i] * az + P[i + 1] * ax;
    x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
  }
  return [x0, z0, x1, z1];
}
// Local map generators invoke the worker synchronously after initialization.
// Browser workers fetch survey geometry only when the first Han tile arrives.
let riverModule, survey;
// Node map tools need synchronous decoding. Keep the browser module graph
// free of top-level await and fetch the survey only when the tile needs it.
if (!import.meta.env?.PROD && globalThis.process?.getBuiltinModule && import.meta.url.startsWith('file:')) {
  riverModule = process.getBuiltinModule('node:module').createRequire(import.meta.url)('./survey-surface.js');
}
const surveyed = (x, z) => survey?.has(activeTiles, x, z, 1);
function sampleT(t, x, z, cov, cl) {
  let fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, nx = t.n || t.nx, nz = t.n || t.nz;
  if (cov) { fx = round(fx); fz = round(fz); return fx < 0 || fz < 0 || fx >= nx || fz >= nz ? null : t.cover[fz * nx + fx]; }
  if(t.fine){const y=survey.fineHeight(t,x,z);if(y!=null)return y;}
  const e = KC[2];
  if (cl) fx = clamp(fx, 0, nx - e), fz = clamp(fz, 0, nz - e);
  else if (fx < 0 || fz < 0 || fx > nx - e || fz > nz - e) return null;
  const i = fl(fx), j = fl(fz), H = t.heights, o = j * nx + i;
  return quadH(H[o], H[o + 1], H[o + nx], H[o + nx + 1], fx - i, fz - j, quadFlip(H, t.cover, o, nx));
}
function ht(x, z, cov) {
  // A road can extend into the next terrain tile. The first tile's two
  // ghost cells can differ from the surface drawn by the owning tile.
  const tx=fl(x/TERRAIN_TILE_SIZE), tz=fl(z/TERRAIN_TILE_SIZE);
  let fallback;
  for (const t of activeTiles) {
    if (t.tx===tx && t.tz===tz) return sampleT(t, x, z, cov);
    fallback ??= sampleT(t,x,z,cov);
  }
  return fallback ?? (I.overview && sampleT(I.overview, x, z, cov, 1)) ?? 0;
}

function geo(d) {
  // Only p is exposed directly. Pass live arrays to the wall fitter. The rest grow as typed arrays: as lists of numbers one dense tile left up to 60 MB behind.
  const p = [];
  // A sparse tile can have no walls, glazing, shop fronts or details. Wait
  // for the first vertex and triangle before committing 60 KiB per batch.
  let n, c, u, e, i, N = 0, m = 0;
  const wide = (a, k, T = Float32Array) => {
    const b = new T(a ? a.length * 2 : k * 1024);
    if (a) b.set(a);
    return b;
  };
  const t = (a, b, q) => {
    const A = a * 3, B = b * 3, C = q * 3,
      ax = p[B] - p[A], ay = p[B + 1] - p[A + 1], az = p[B + 2] - p[A + 2],
      bx = p[C] - p[A], by = p[C + 1] - p[A + 1], bz = p[C + 2] - p[A + 2],
      f = (ay * bz - az * by) * n[C] + (az * bx - ax * bz) * n[C + 1] + (ax * by - ay * bx) * n[C + 2];
    if (f) { if (!m || m == i.length) i = wide(i, 6, Uint32Array); i[m++] = a; i[m++] = f < 0 ? q : b; i[m++] = f < 0 ? b : q; } // f == 0: zero area (or normal in its plane) → nothing to draw
  };
  return {
    p, t,
    floors: (...a) => SM?.floors?.(p, u, e, c, ...a),
    v: (x, y, z, nx, ny, nz, col, D = d, s = .06, w = .06) => {
      if (!N || N == e.length) { n = wide(n, 3); c = wide(c, 3); u = wide(u, 2); e = wide(e, 1); }
      const k = N * 3; p.push(x, y, z); n[k] = nx; n[k + 1] = ny; n[k + 2] = nz;
      c[k] = col[0]; c[k + 1] = col[1]; c[k + 2] = col[2]; u[N * 2] = s; u[N * 2 + 1] = w; e[N] = D;
      return N++;
    },
    q: (a, b, e, f) => (t(a, b, e), t(a, e, f)),
    k: mk => {
      if (!m) return null;
      const pos = mk(p);
      const b = bounds(); let k = 0, r = 0;
      for (; k < pos.length; k++) { const j = k % 3; b[j] = min(b[j], pos[k]); b[j + 3] = max(b[j + 3], pos[k]); }
      const [cx, cy, cz] = bMid(b);
      // Compare squared distances first. One square root per mesh, including
      // dense junctions with many short paint and curb triangles.
      for (let k = 0; k < pos.length; k += 3) r = max(r, (pos[k]-cx)**2+(pos[k+1]-cy)**2+(pos[k+2]-cz)**2);
      return { pos, norm: mk(n, N * 3), col: mk(c, N * 3), uv: mk(u, N * 2), idx: mk(i, m), bs: [cx, cy, cz, sqrt(r)], box: b, detail: d != null ? mk(e, N) : null };
    },
  };
}

function quad(B, V, nx, ny, nz, c, d) {
  const I = V.map(([x, y, z, u, w]) => B.v(x, y, z, nx, ny, nz, c, d, u, w));
  (V[3] ? B.q : B.t)(...I);
}
// Emit the four vertices directly. A dense block can have over 20,000 such faces.
const wq = (B, xa, za, xb, zb, y0, y1, nx, nz, c, d, u1, u0, v0, v1 = v0, ny = 0) =>
  B.q(B.v(xa, y0, za, nx, ny, nz, c, d, u0, v0), B.v(xb, y0, zb, nx, ny, nz, c, d, u1, v0),
      B.v(xb, y1, zb, nx, ny, nz, c, d, u1, v1), B.v(xa, y1, za, nx, ny, nz, c, d, u0, v1));

function box(B, cx, y, cz, w, h, d, c, ux = 1, uz = 0, det, closed = det < 0) {
  const C = rect4(cx, cz, w / 2, d / 2, ux, uz), N = [-uz, ux, ux, uz, uz, -ux, -ux, -uz], y1 = y + h;
  for (let k = 0; k < 4; k++) {
    const a = ((5 - k) & 3) * 2, b = ((4 - k) & 3) * 2;
    wq(B, C[a], C[a + 1], C[b], C[b + 1], y, y1, N[k * 2], N[k * 2 + 1], c, det);
  }
  const cp = (cy, ny, f) => quad(B, AR[0].map(i => [C[i * 2], cy, C[i * 2 + 1]]), 0, ny, 0, mul(c, f), det);
  cp(y1, 1, .8);
  // Close projecting trims without a negative detail code (reserved for giwa on walls).
  if (closed) cp(y, -1, .56);
}

function inPoly(x, z, P, m = 0) {
  let inside = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    if (m && segDist(x, z, xi, zi, xj, zj) < m) return false;
  }
  return inside;
}

function grid25() {
  // Map: 음수나 큰 정수 키는 객체에서 문자열 속성이 되어 느리다.
  const m = new Map(), f = x => fl(x / 25), S = KC[1];
  return [
    (ax, az, bx, bz, o, p = 0) => {
      const endX=f(max(ax,bx)+p), startZ=f(min(az,bz)-p), endZ=f(max(az,bz)+p);
      for (let i = f(min(ax,bx)-p); i <= endX; i++)
        for (let j = startZ, k, a; j <= endZ; j++) (a = m.get(k = i * S + j)) ? a.push(o) : m.set(k, [o]);
    },
    (x, z) => m.get(f(x) * S + f(z)) || [],
  ];
}

// 구간 목록 H([ax, az, bx, bz, 반폭] 5개씩)의 25 m 격자 판정, own: [px, pz, ux, uz, 반폭] 주면 이 길 자신이 이웃 청크로 이어지는 구간(나란하고 중심선 3 m 안, 더 넓지 않음)은 뺀다
// at0: 이 청크 왼쪽 위. 이 500 m 칸에 닿는 구간만 색인한다 (서울 전체 색인은 워커마다 16 MB였다)
const segHits = (H, pd, at0) => {
  const [add, at] = grid25();
  for (let i = 0; i < H.length;) {
    const x = H[i++], z = H[i++], X = H[i++], Z = H[i++], w = H[i++];
    if (at0 && (max(x, X) + w + pd < at0[0] || min(x, X) - w - pd > at0[0] + 500 || max(z, Z) + w + pd < at0[1] || min(z, Z) - w - pd > at0[1] + 500)) continue;
    add(x, z, X, Z, [x,z,X,Z,w,...sdir(x,z,X,Z)], w + pd);
  }
  const hit = (x, z, pad, own) => at(x, z).some(([a,b,c,d,w,u,v]) =>
    segDist(x,z,a,b,c,d) < w + pad && !(own && abs(u * own[2] + v * own[3]) > .85 &&
    w < own[4] + .3 && segDist(own[0],own[1],a,b,c,d) < 3));
  hit.at = at;
  return hit;
};

let _st = 0, _cross = 9, _tone = 0; // class of the road jAt found nearest, asphalt tone of the ribbon point being laid
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = _st = L ? clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1) : 0;
  return sqrt((x-ax-t*dx)**2+(z-az-t*dz)**2);
}

const edgeDist = (x,z,g) => segDist(x,z,g[0],g[1],g[2],g[3]);
const sl = (P, i) => dst(P[i], P[i - 1]);
function segN(P, i) {
  if (P[i].n) return P[i].n;
  const a = P[i - 1] || P[i], b = P[i + 1] || P[i], [ux, uz] = sdir(a[0], a[1], b[0], b[1]);
  return [-uz, ux];
}
const rect4 = (x, z, a, b, ux, uz) => PROFILE[9].flatMap(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]);

function buildChunkMesh({ch, structures, lod, roofParts, caps, shops, arch:skip, nbBufs, xw, hd, walls, crossing}, hanHit) {
  const isNear = lod == 'near', noWallDetail = 1e4;
  const wallB = geo(noWallDetail), glassB = geo(), shopB = geo(), detB = geo(noWallDetail), roadB = geo(0);
  let shopTrim;
  const dbox = (...a) => box(detB, ...a);
  const yAt=(Y,i,x,z)=>Y[i]??((survey?.apron(x,z,surveyed,ht)??ht(x,z))+Y);
  const ribbon = (P, w, dy, col, det, jFn, off = 0, uvS = .2, u0 = 0) => {
    const hw = w * .5, cols = dy[0] != null ? 1 : w>16?4:w>7?2:1;
    SM?.r(roadB.p.length/3,P.length*(cols+1),dy,P);
    let arc = P.arc || 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += sl(P, i);
      const [nx, nz, taper = 0] = segN(P, i), [px, pz] = P[i], row0 = roadB.p.length / 3;
      for (let k = 0; k <= cols; k++) {
        const frac = 1 - 2 * k / cols, d = off + hw * frac, vx = px + nx * d, vz = pz + nz * d;
        _tone = col[0];
        const g = jFn ? jFn(vx, vz, i) : det >= 10 ? 1 : col[1];
        roadB.v(vx, yAt(dy, i, vx, vz), vz, 0, 1, 0, [_tone, g, col[2]],
          det + taper, det == 1 ? (1 + frac * uvS) * hw + u0 : hw * frac * uvS, arc * abs(uvS));
      }
      if (i) for (let k = row0; k < row0 + cols; k++) roadB.q(k - cols, k + 1, k, k - cols - 1);
    }
  };
  const cap = (P, y, ny, c, d, T = earcut(P)) => {
    const o = wallB.p.length / 3;
    for (let i = 0; i < P.length; i+=2) wallB.v(P[i], y, P[i+1], 0, ny, 0, c, d);
    for (let t = 0; t < T.length; t += 3) wallB.t(o + T[t], o + T[t + 1], o + T[t + 2]);
    return T;
  };
  const extrude = (P, ys, prof, col) => {
    for (let e = 0; e + 1 < prof.length; e++) {
      const [oa, ya] = prof[e], [ob, yb] = prof[e + 1];
      const [ny, n0] = sdir(oa, ya, ob, yb), no = -n0;
      let arc = 0;
      for (let i = 0; i < P.length; i++) {
        if (i) arc += sl(P, i);
        const [nx, nz] = segN(P, i), [px, pz] = P[i];
        const fnx = nx * no, fnz = nz * no, sh = mul(col, .72 + .16 * ny + .1 * abs(fnx));
        const V = (o, y, u) => { const x = px + nx * o, z = pz + nz * o; return roadB.v(x, yAt(ys, i, x, z) + y, z, fnx, ny, fnz, sh, -1, u, arc); };
        const va = V(oa, ya, 0), vb = V(ob, yb, 1);
        if (i) roadB.q(va-2, va-1, vb, va);
      }
    }
  };
  const hcx0 = ch.tx * 500, hcz0 = ch.tz * 500;
  // 이웃 청크(nbBufs)의 차도(동네길 이상, 교량 제외), 이 청크 길이 경계 밖으로 뻗기도 해서 범위로 자르지 않는다
  const nbS = [], ramps = [];
  if (isNear) for (const b of nbBufs || []) for (const r of decodeChunk(b,true).roads) {
    const { c, flags, w, pts: Q } = r;
    // 01 in the high bits denotes a regional tunnel or underpass.
    if (c > 4 || flags>>6===1) continue;
    if (flags & RFLAG_BRIDGE) {
      ramps.push(r);
    } else for (let j = 2; j < Q.length; j += 2) nbS.push(Q[j - 2], Q[j - 1], Q[j], Q[j + 1], w * .5);
  }
  const nbHit = segHits(nbS, 15);
  if (isNear) nbHit.outside = SM?.outside?.(nbBufs, decodeChunk, inPoly, polyBB, grid25);
  const fromCenter = ([x,z]) => max(abs(x-hcx0-250),abs(z-hcz0-250));
  const ways = [], [gAdd, gAt] = grid25();
  for (const r of ch.roads) {
    const pts = [];
    eachPt(r.pts, (x,z) => pts.push([x,z]));
    let parts = SM?.curve(r, pts, isNear) || [pts];
    if (hanHit) parts = survey.clipDeck(r, pts, hanHit, ht, sdir, lp, SM, parts);
    // Han deck clipping resamples even untouched roads every 8 m.
    // Retain the source for the paint key, including both outside cuts.
    for (const p of parts) {
      // A fitted approach can change level and width at an underpass.
      const f = p.flags ?? r.flags;
      ways.push({ paintPath: p !== pts && pts, c: r.c, w: p.w ?? r.w, f, b: !!(f & RFLAG_BRIDGE), o: f >> 1 & 1, u: f >> 1 & 2 || f < 128 && f & 8 && 6, pts: p });
    }
  }
  // Trees use both street and footprint indices at either density. Only
  // near tiles transfer road segments and collision data to the renderer.
  for (let wi = 0; wi < ways.length; wi++) {
    const r = ways[wi];
    if (r.c > 7) continue;
    const P = r.pts, hw = r.w * .5, pad = hw + (r.c <= 4 && !r.b ? 14 : 7);
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], [ux, uz] = sdir(ax, az, bx, bz);
      gAdd(ax, az, bx, bz, [ax, az, bx, bz, hw, ux, uz, wi, r.c, r.b || r.f>>6===1], pad);
    }
  }
  const onRoad = (x, z, pad = 0, mc = 7, skp = -2) =>
    gAt(x, z).some(s => (s[8] <= mc || mc===4 && ways[s[7]].entrance) &&
       (skp < -1 || !s[9] && s[7] !== skp) && edgeDist(x,z,s) < s[4] + pad);
  // The footprint pass fills all n entries before the wall pass reads them.
  // Reuse the scratch array across buildings, including lots with different sizes.
  const {buildings} = ch, cornerY = [], coll = [], veto = [], aroof = [], DQ = [], atCh = a => ch.tx == a[0] && ch.tz == a[1];
  const key=ch.tx + ',' + ch.tz, aligned = rows => rows?.length == buildings.length ? rows : [];
  let bIdx = -1, rs = -1;
  // 준공연도 연대,구조(public/data/bldg-era.bin을 메인이 푼 Map, 건물 순서대로 1바이트). 청크 건물 수가 다르면 쓰지 않음(src/building-era.js eraRows와 같은 규칙)
  const ERA = aligned(I.bldgEra?.get(key)), hanok = aligned(TB[19]?.[key]);
  // Running sum: the index of each building with a real shop (data/real-shops.json).
  // Negative entries ~w after it: on an open yard with no road close by, or in a covered market, wall w opens all the same (kept as building + (w + 1) / 1000).
  const RS = shops || TB[21]?.[key]?.map(d => d < 0 ? rs - d / 1e3 : rs += d);
  const street = (x, z, p, skp = -1) => onRoad(x, z, p, 4, skp);
  const [bgAdd, bgAt] = grid25(), inB = (x, z, S, H) => bgAt(x, z).some(Q => Q !== S && !(Q.h < H) && inPoly(x, z, Q));
  SM?.fit(ch,veto); // public/structs/annexes.js sets b.mid and b.q
  roofParts = structures?.fitLots(buildings, roofParts);
  if (isNear) for (const { pts: Q, h } of buildings) { Q.h = h; bgAdd(...polyBB(Q), Q); }
  const ST = PROFILE[6], PG0 = PROFILE[7], TR0 = PROFILE[8];
  for (const b of buildings) {
    bIdx++;
    const { h, k, flags, pts: P } = b, isFill = !!(flags & BFLAG_FILL), n = P.length >> 1;
    if (n < 3) continue;
    if (SM?.pr(key,P,wallB,roadB,isNear && coll,b) || hanok[bIdx] == 1) { veto.push(bIdx); continue; }
    let gmin = INF, gmax = -INF, gsum = 0, cx = 0, cz = 0, s = 0, bl = 0, ax = 0, az = 0, EL = [];
    const [x0, z0, x1, z1] = polyBB(P);
    if(survey?.replacesBuilding(ch,P,n,h)){veto.push(bIdx);continue;}
    if (x0 === x1 && z0 === z1) continue;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], g = cornerY[i] = ht(x, z);
      gmin = min(gmin, g); gmax = max(gmax, g); gsum += g; cx += x; cz += z;
      const j = (i + 1) % n * 2, xj = P[j], zj = P[j + 1];
      const [ex, ez, L] = EL[i] = sdir(x, z, xj, zj);
      s += x * zj - xj * z;
      // Both vertices are sampled by the outer loop.
      for (let t = 1; t < 8; t++) gmin = min(gmin, ht(mix(x, xj, t / 8), mix(z, zj, t / 8)));
      if (L > bl) { bl = L; ax = ex; az = ez; }
    }
    // hideBuildings preserves ids by collapsing every corner to one point. Do not emit an invisible bollard.
    if (!bl) continue;
    const [a0, w0, a1, w1] = polyBB(P, ax, az);
    cx /= n; cz /= n;
    const bA = (x1 - x0) * (z1 - z0), bM = min(x1 - x0, z1 - z0);
    const [qx, qz] = b.mid || [cx, cz], rR = (a, b) => rnd(round(a), round(b)), hr = (a, b) => rR(qx * a, qz * b);
    const inP = (x, z, m) => inPoly(x, z, P, m);
    const cb = (pts, x, z, r, y, o) => coll.push(mkC(pts, x - r, z - r, x + r, z + r, y, { ...o, bx: x0, bz: z0 }));
    if (atCh(ST[0]) && structures.canopy(ST, P, x0, z0, x1, z1, gmax, s, PALETTE, AR, inP, isNear, coll,
      cap, wallB, sdir, wq, mix, ht, box, mkC, rect4)) continue;
    const palaceGate = atCh(PG0) && abs(cx + PG0[2]) < 2 && abs(cz + PG0[3]) < 2 &&
      abs(x1 - x0 - PG0[4]) < 1 && abs(z1 - z0 - PG0[5]) < 1;
    const fitted = roofParts?.[bIdx];
    const crown = fitted?.pieces;
    // The lobby GLB already supplies the window sills and fins.
    const cladLobby = isNear && fitted?.fitted && fitted.deck != null && fitted.glassLobby;
    const gc = ht(cx, cz), base = gmin - 1.2, datum = min(gsum / n, gc);
    const top = max(datum + (fitted?.deck ?? h), gmax + min(h, 2.6));
    if (walls?.(b, wallB, isNear && detB, coll, base, top, ht, box, quad, earcut, ax, az, a0, w0, a1, w1, I.roofPalette || [])) continue;
    const r = hr(3, 3), r2 = rR(qz * 5, qx * 2), norm = !palaceGate && !isFill, jt = x => .93 + x * .14;
    const ov = norm && (hitC(I.bldgColors, qx, qz) || SM?.look?.(b, cx, cz)), os = i => ov.slice(i, i + 3);
    // Registered new apartment towers (window patterns 9 and up) have flush walls and a roof of their own.
    // Halfway between codes 8 and 9. Even 2.08 % 1 can exceed .08 on a shop with piers.
    const est = ov?.[12] % 1 > .085;
    const era = ERA[b.q ?? bIdx] || 0;
    const glass = ov ? ov[12] == 4 : norm && procGlass(flags, k, eraNoCurtain(era) ? 0 : h, r2); // 높이 0: 절차적 유리 규칙(h ≥ 20, 40)만 끄고 데이터 유리 플래그는 그대로
    const pal = glass ? TB[0] : norm && eraPalette(TB[18], era, k) || (walls || TB[2])[k] || TB[2][0];
    const roofIdx = unpackRoofIndex(flags) & (walls ? 15 : 63), rp = roofIdx && I.roofPalette?.[roofIdx];
    const roofIsGiwa = palaceGate || (k == 2 && KC[0] >> roofIdx & 1);
    const gA = (a1 - a0) / 2, gB = (w1 - w0) / 2, wm = w0 + gB, gw = roofIsGiwa && !palaceGate && h <= 8 && abs(s) > 6.4 * gA * gB && gA >= gB && gB <= 5 && gB >= 1.5;
    const tw = (hr(17, 19) - .5) * -.04, tv0 = jt(r2), ac0 = ov && os(9);
    // Keep the bay spacing and storefront when the model replaces upper floors.
    const dm = ov?.[13] & ~fitted?.replaced;
    const wc = ov ? os(3) : lin(palaceGate ? PALETTE[4] : gw ? PALETTE[15].map(v => v - r * .05) : pal[fl(r * pal.length)].map((v, i) => clamp(v * tv0 + (i - 1) * tw, 0, 1)));
    const ovDet = ov && ov[12] < 4 ? (5 + ov[12]) * 1e3 : 0;
    const plainDet = ovDet || undefined; // a registered wall keeps its own material on its parapet and bands, where the colour alone would turn it into brick or cladding
    let rc = ov && ov[6] >= 0 ? os(6) : lin(palaceGate ? PALETTE[5] : rp ? rp.map(v => min(1, v * jt(hr(7, 7)))) : TB[3][k == 2 && r > .35 ? 1 + fl(rnd(round(cz), 7) * 2) : r > .7 ? 3 : 0]);
    const W = glass ? glassB : wallB, b0w = PROFILE[12][k];
    const bay = (dm >> 12 & 255) / 10 || (glass || k == 6 && h >= 12 ? 1.6 : b0w < 0 ? -b0w : b0w * (.8 + .35 * hr(13, 13)));
    const floor = glass ? 3.8 : PROFILE[3][k], h9 = h >= 9 && h < 20;
    // 단층(3 m 이상, 30 m2 넘는) 길가 건물도 1층 가게 앞면: 위층 창 한 줄만 있으면 반쯤 묻힌 건물처럼 보였다 (왕십리동, 2026-12-12)
    // A surveyed entrance across a broad pavement may be outside the road search.
    const trim = TB[20]?.[dm >>> 20], entrance = trim?.shopEdge;
    const open = RS?.includes(bIdx) || entrance >= 0;
    const shopOK = !walls && !palaceGate && isNear && (h >= 6.5 || h >= 3 && abs(s) > 30 || k == 3 && abs(s) > 60) && ((k & 3) > 1 || open);
    const detailFacade = isNear && !isFill && !roofIsGiwa && h >= 6 && top - base > 6, dfN = detailFacade && !glass;
    const facadeTop = detailFacade ? top - .9 : top, facadeH = facadeTop - gc;
    const rows = (dm >> 4 & 255) || max(1, round(facadeH / floor));
    const floorA = k == 2 && h < 6 && facadeH < 3.96 && facadeH > 2.4 ? floor : facadeH > floor * .6 ? facadeH / rows : floor;
    // Balconies would hide the shop signs of a mixed tower.
    const tower = k == 1 && h >= 15 && !open && !glass && !est;
    const slabW = tower && n >= 4 && gB > 2 && gA / gB >= 1.8 ? gB * 2 : 0;
    const balc = tower && detailFacade;
    // Resolve the plan before an instanced facade can skip the wall loop.
    if (!isNear && tower && !isFill) SM?.bal?.(coll, P, EL, s, slabW, ax, az);
    let hipRise = 0;
    const q4 = !glass && !isFill && n == 4, gable = q4 && k == 6 && isNear && h > 3 && h < 12;
    if ((gable || q4 && k == 2 && !roofIsGiwa && top - base > 6 && h9 && hr(5, 5) < .3) &&
      EL.every(([x,z,L],i) => { const prev=EL[i + 3 & 3]; return L>=4 && abs(x*prev[0]+z*prev[1])<=.17; }))
      hipRise = min(gable ? 2 : 2.4, min(EL[0][2], EL[1][2]) * (gable ? .15 : .3));
    if (k == 2 && h < 15 && !hipRise && !roofIsGiwa && (r * 9 % 1 < .28 || roofIdx < 3)) rc = lin(TB[3][roofIdx % 2 + 1]);
    SM?.pf(wc,cx,cz,glass,r,h,norm,ov,roofIsGiwa,rc,a1-a0,k);
    const skin = norm && !ov && !glass && !roofIsGiwa && SM?.skin?.(wc, cx, cz, k, h);
    const piloti = dfN && k == 2 && r2 < .5 && h9;
    if (skip?.[bIdx >> 3] >> (bIdx & 7) & 1) {
      if (norm && !(b.mid || ov || glass || gw || hipRise || balc || piloti || isNear && open)) { coll.push(mkC(P, x0, z0, x1, z1, top, { k, gw })); aroof.push(bIdx, max(1, rc.reduce((a, v) => a * 64 + round(min(1, v) ** (1 / 2.2) * 63), 0))); continue; }
      veto.push(bIdx);
    }
    const lr = est || !hipRise && (k == 2 || k == 1 && h < 15) && h < 20, para = dfN && !crown && !hipRise && h >= 9; // 옥상 난간: 평지붕 9 m 이상 상자 건물 모두 (사무실, 상가도, 2026-12-12)
    let proceduralFacade = hipRise ? gable ? FACADE_GABLE : FACADE_HIP : 0;

    const lightV = windowUvOffset(windowBuildingSeed(cx, cz), k != 1 && k != 2 && (glass || k == 3 || k == 7));
    const wallStart = wallB.p.length;
    let per = 0, win = 0, sh = 0, q0 = DQ.length, PG, SG, tops;
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
      const dx = xj - xi, dz = zj - zi, L = hypot(dx, dz);
      if (L < .05) continue;
      const ux = dx / L, uz = dz / L, ep = (t, o) => [xi + dx * t + nx * o, zi + dz * t + nz * o];
      const nx = s < 0 ? -uz : uz, nz = s < 0 ? ux : -ux;
      const moved = isNear && PROFILE[13].every(t => inB(...ep(t, -.2), P, h));
      if (moved) xi -= nx * .05, zi -= nz * .05, xj -= nx * .05, zj -= nz * .05;
      const shade = .9 + .1 * abs(nx);
      // 절차적 추정: 다세대/단독(k 2)의 창 한 칸도 안 되는 짧은 변(곡선,모따기 모서리를 쪼갠 1~1.5m 변, 1/4 표본 k 2 변 81만 중 약 12만)은 창 1칸이 변 폭에 눌려 실 같은 틈 창이 됨(survey 이화동 컷, A5az nit 1).
      //   그런 변은 창 칸 u를 정수로 끊지 않고 둘레 따라 이어서(per ~ per + L/bay), 이어진 짧은 변들(곡면 입면)에 창,벽돌이 끊김 없이 흐름
      // (bldg-d A5di) 짧은 변의 66%는 홀로 있는 모따기 모서리라 u를 정수 칸 끝(per)에서 시작하면 창(칸 u 0.17~0.83)이 모서리에서 잘림.
      //   → 정수 per에서 시작하는 짧은 변(홀로, 또는 이어진 곡면의 첫 변)은 칸 경계 가운데로(u0 = per − bays/2): 칸 경계 벽 ±0.17칸(±0.52m)만 보임. 이어진 곡면 변은 앞 변 끝 u를 그대로 이어감.
      //   짧은 변 문턱 0.5 → 0.34칸(1.03m): 그보다 긴 변(1.03~1.5m)은 가운데로 놓아도 양끝에 창 조각이 남으니 예전처럼 창 1칸(폭 0.68~0.98m, 틈 창 아님).
      //   per = u1(정수 칸 변 뒤 per 정수 유지, 예전 per += bays는 곡면 뒤 per가 소수로 남아 뒤 홀로 변 위치가 어긋남), 창 수(win)는 창 없는 짧은 변을 0으로(bays | 0)
      const bR = L / (k == 4 && nz < -.5 ? 1.6 : bay) * (gw + 1), bays = k == 2 && bR < .34 ? bR : max(1, round(bR)), u0 = bays % 1 ? per % 1 ? per : per - bays / 2 : round(per), u1 = per = u0 + bays;
      const edgeQuad = (B, a, b, o, y0, y1, c, ...r) => wq(B, ...ep(a, o), ...ep(b, o), y0, y1, nx, nz, c, ...r);
      const eq = (B, y0, y1, c, ...r) => wq(B, xi, zi, xj, zj, y0, y1, nx, nz, c, ...r);
      let lo = base;
      const pw = k == 2 && [2, 4].some(o => inB(...ep(.25, o)) && inB(...ep(.75, o)));
      // A short wall needs a unique tenant and a walkable landing, checked by add-street-shops.
      const pieces = trim?.[i];
      const compact = L < 2.6 && open && k == 3 && !fitted && TB[23]?.[[xi, zi, xj, zj]];
      if (shopOK && !rc.home && (L >= 3 || compact) && !pw) {
        const [mx, mz] = ep(.5, 0);
        // The road may belong to the next chunk (nbHit: classes up to 4), as on Itaewon-ro.
        const fr = (d, c = open ? 7 : k == 3 ? 6 : 4) => onRoad(...ep(.5, d), 2, c) || c > 3 && nbHit(...ep(.5, d), 2);
        if ((k != 2 || open || fr(4, 3) || fr(10, 3) || !RS && hr(11, 11) < .22) && (compact || entrance === i || RS?.includes(bIdx - ~i / 1e3) || fr(4) || fr(10) || fr(15, 4) ||
          // Beyond a wide pavement keep the road and obstruction tests.
          // On fitted podiums only open edges with measured shop mounts.
          h < 20 && (!fitted || fitted.shopEdges?.[i]) && fr(22, 4) &&
          ![4, 9, 14].some(d => inB(...ep(.5, d))))) {
          // Anchor the door to the street-facing wall. A large building's
          // centre can sit a storey above or below its downhill shops.
          // Keep up to 2.6 m of clearance under low roofs. Compress the
          // shop texture to fit the available height instead of clipping
          // the bottom of the doorway. Roof and collision bounds stay put.
          const b0 = clamp(SM?.sill?.(ep) ?? ht(mx, mz), base, max(gc, facadeTop - 2.6));
          const st = min(b0 + 4.2, top - .6, facadeTop), sb = max(1, round(L / 4.5));
          // Upper edge of each shop front, so that nothing is hung over its board (public/props/wall-units.js).
          (tops ||= {})[i] = st;
          // Old factories with real shops inside (data/real-shops.json) open onto the street.
          if (k == 6 && !open) {
            eq(wallB, base, st - 1.1, PALETTE[7]); eq(wallB, st - 1.1, st, PALETTE[8]);
            for (let f = 1; f < sb; f++) edgeQuad(wallB, f / sb - .18 / L, f / sb + .18 / L, .03, base, st - 1.1, PALETTE[9]);
          } else {
            // The sign planner reads this same quad. Keep just the wall index
            // and datum, not another copy of its window frames and ledges.
            if (detailFacade && pieces)
              (shopTrim ||= {})[shopB.p.length / 3] = [gc, dm >>> 20, i];
            eq(shopB, b0, st, lin(TB[1][fl(rR(mx, mz) * 7)]), undefined, u0 + sb, u0, lightV, 1 + lightV, L / sb / 500);
            const sa = max(1.6 / L, .5 - 6 / L);
            // 지방 벽돌 상가(scripts/patches/regional-walls.mjs r12Rg: 서울 상자 밖, 회청색 rb < −.075, 씨앗 해시 t45Sample(sd,−29,−31) < .6 = 씨앗 비트표 0x6578bc8,
            //   k=3은 lightV >> 10 = 씨앗 + 1이라 한 칸 민 표 0xcaf1790)로 셰이더가 벽돌로 바꾸는 건물엔 금속 층띠 생략
            if (k == 3 && L > 5.2 && r2 < .5 && !glass && !((abs(cx + 250) > 19050 || abs(cz - 700) > 15600) && wc[2] - wc[0] > .075 * (wc[0] + wc[1] + wc[2]) && 0xcaf1790 >> (lightV >> 10) & 1) && !seq(48).some(q => inB(...ep(sa + (1 - 2 * sa) * q / 48, .15)))) {
              (SG ||= []).push(i);
              // 추정한 상가 층띠. 창칸 경계와 층선에 맞추고 유리 글자(벽 앞 2cm)는 가리지 않는다.
              // 상호와 옥상 간판은 간판 모듈에서만 붙인다. 1층 상점과 실외기 여유 폭은 그대로 둔다.
              const a = ceil(sa * bays) / bays;
              if (rows > 2 && a < .5) {
                // 원점에서 131km 밖은 Float32 간격이 1.56cm 이상이다. 돌출을 늘리되
                // signs.js의 2층, 3층 창문 글자 높이와 겹치는 층띠는 생략한다.
                const far = max(abs(cx), abs(cz)) > 13e4, depth = far ? .06 : .015;
                const clear = max(st, ...[a, .5, 1 - a].map(t => ht(...ep(t, depth)) + 2.6));
                const metal = wc.map(v => (.14 + .34 * v) * shade);
                const section = AR[12].map(([y, d, k]) => [y, ...ep(a, d * depth), ...ep(1 - a, d * depth), mul(metal, k)]);
                for (let f = 2; f < 5 && f < rows; f++) {
                  const y = gc + f * floorA;
                  if (y - .12 <= clear || far && AR[13].some(d => abs(y - st - d) < .55)) continue;
                  const start = detB.p.length / 3;
                  for (const [dy, x, z, u, v, c] of section) {
                    const j = detB.v(x, y + dy, z, nx, 0, nz, c);
                    detB.v(u, y + dy, v, nx, 0, nz, c);
                    if (j > start) detB.q(j - 2, j - 1, j + 1, j);
                  }
                }
              }
            }
            eq(wallB, base, b0, mul(wc, shade), 2);
          }
          lo = st;
        }
      }
      const sideWall = pw || slabW > 0 && abs(dx * ax + dz * az) / L < .5 && L <= slabW * 1.25, nw = palaceGate || sideWall;
      const wf = skin ? skin[[3, 7, 12].some(d => onRoad(...ep(.5, d), 1)) ? 0 : 1] : wc;
      const c0 = mul(wf, shade * (sideWall ? .94 : 1));
      const uLo = nw ? sideWall && tower ? .08 + rows / 1e3 : sideWall && c0[0] - c0[2] > (c0[0] + c0[1] + c0[2]) / 8 ? -.06 : .06 : u0, uHi = nw ? sideWall && tower ? uLo + 4e-5 : .06 : u1;
      // Recessed walls need new heights at their shifted ends, especially on slopes.
      const gi = glass ? 0 : moved ? ht(xi, zi) : cornerY[i];
      const gj = glass ? 0 : moved ? ht(xj, zj) : cornerY[j];
      const gL = min(gi, gj) || gc;
      // A tall storefront can swallow an entire registered upper row.
      // Keep the recorded count when every remaining floor has room for
      // a window, including the short strip below a low parapet.
      const up = lo > base, row = round((lo - gc) / floorA);
      const fit = up && row > 1 && (dm >> 4 & 255) > 1 && facadeTop - lo >= (rows - 1) * 1.2;
      const aoY = gc + 3.2, ao = detailFacade && !up && aoY < facadeTop - .5;
      const pil = ao && piloti, lb = ao && glass && h >= 20;
      // geo.v copies RGB immediately. Reuse the two shades across the wall.
      const foot = ao && !lb ? mul(c0, .62) : c0;
      // The lobby shade boundary is not a storey. Keep the vertical
      // texture scale continuous even through the buried skirt.
      // A shop front ends anywhere in a storey: the row above it starts there, a little lower or taller, with whole windows.
      const wv = (j, y, color = c0) => W.v(j ? xj : xi, y, j ? zj : zi, nx, 0, nz, color, ovDet || (y - (j ? gj : gi)), cladLobby ? .06 : j ? uHi : uLo, (up && y == lo ? fit ? 1 : row : (y - gc) / floorA) + lightV);
      const A = pil || wv(0, lo, foot), Bv = pil || wv(1, lo, foot);
      let A2 = A, B2 = Bv;
      if (ao || up && !fit) {
        const y = min(up ? gc + (row + 1) * floorA : pil ? gL + 2.6 : lb ? gc + 1.8 * floorA : aoY, facadeTop); // uphill piloti edge: never above the top band (an upside-down facade quad lay on it, 0 cm)
        // On a slope the opening ends anywhere in a storey. Plain wall reaches up past the lintel of a window it would cut.
        const y2 = pil ? max(y, gc + floorA * (ceil((y - gc) / floorA - 1.2) + .92)) : y;
        A2 = wv(0, y2); B2 = wv(1, y2);
        if (pil) {
          proceduralFacade |= FACADE_PILOTI;
          const pc = mul(TB[12], shade), kc = mul(c0, .86);
          eq(W, y, y2, kc, 2, gj, gi);
          const cuts = L < 2.5 ? [L] : L > 9 ? [.8, L * .5 - .25, L * .5 + .25, L - .8, L] : [.8, L - .8, L];
          for (let c = 0, a, e = 0, j; e < 1; c++) {
            a = e; e = cuts[c] / L; j = c & 1 && [a, e].every(t => inP(...ep(t, -.8), .7)) && .8;
            edgeQuad(W, a, e, -j, lo, j ? facadeTop : y, c & 1 ? pc : kc, 2, ht(...ep(e, 0)), ht(...ep(a, 0)));
            if (j) for (const [t, sg] of [[a, 1], [e, -1]]) wq(W, ...ep(t, 0), ...ep(t, -j), lo, facadeTop, ux * sg, uz * sg, kc, 2);
          }
        } else W.q(A, Bv, B2, A2);
      }
      W.q(A2, B2, wv(1, facadeTop), wv(0, facadeTop));
      if (balc && !sideWall && L >= 6 && !SM?.back?.(nx, nz) && (m => seq(m).every(t => AR[4].every(o => !inB(...ep((.05 + t * (L - .1) / m) / L, o)))))(ceil(L * 2))) {
        const bc = mul(wc, 1.03 * shade), bu = mul(bc, .6), q = .2 / L, m2 = ceil(L / 2);
        const ge = max(...seq(m2).map(t => (t = ep(t / m2, .2), ht(...t) + (onRoad(...t, .1, 4) ? 2.5 : 2.2))));
        let lb = 0, lt = 0;
        for (let f = 1; f < rows; f++) {
          const y0 = gc + f * floorA, y1 = y0 + 1.2;
          if (y1 > facadeTop - .2) break;
          if (y0 < ge) continue;
          lb ||= y1; lt = y1;
          edgeQuad(detB, q, 1 - q, .2, y0, y1, bc, 2, u1, u0, f + .1);
          edgeQuad(glassB, 0, 1, .1, y1, min(y0 + floorA - .35, facadeTop), PALETTE[10], undefined, round(L / 1.6), 0, .2, .96);
          quad(detB, [ep(q, 0), ep(1 - q, 0), ep(1 - q, .2), ep(q, .2)].map(([x, z]) => [x, y0, z]), 0, -1, 0, bu, 2);
        }
        if (lb) {
          const sx = nx * .6, sz = nz * .6, pts = [xi, zi, xj, zj, xj + sx, zj + sz, xi + sx, zi + sz];
          coll.push(mkC(pts, ...polyBB(pts), lt, { lb, ledge: floorA }));
          SM?.piers2?.(edgeQuad, detB, L, u0, u1, lb - 1.2, facadeTop, bc);
        }
      }
      if (detailFacade) {
        const cc = mul(dm & 1 ? ac0 : glass ? TB[11] : wf, shade);
        eq(wallB, facadeTop, top, cc, plainDet);
        if (dm) {
          const ac = mul(ac0, shade), ew = (a, b, o, y0, y1) => edgeQuad(wallB, a, b, o, y0, y1, ac, plainDet);
          // Registered near-only entrance trim, baked in worker-tables. No shop signs or extra colliders.
          if (pieces) for (const [t, o, y, w, h, d, c] of pieces) {
            if (d) {
              const [x, z] = ep(t, o);
              dbox(x, gc + y, z, w, h, d, c, ux, uz, undefined, 1);
            } else edgeQuad(detB, t - w / L / 2, t + w / L / 2, o, gc + y, gc + y + h, c);
          }
          if (dm & 1) ew(0, 1, 0, top, top + 1.35);
          if (dm & 2 && h >= 18 && L >= 4) for (const f of AR[3]) { const y = gc + facadeH * f; if (y > gc + 5 && y + 1.1 < facadeTop) ew(0, 1, .05, y, y + 1.05); }
          if (dm & 4 && L >= 6) { const w = .55 / L, y = max(lo, gc + 4.2); for (const a of [0, 1 - w]) ew(a, a + w, .05, y, top); }
        }
        if (para) L < 1.2 && sh++, PROFILE[11].every(t => AR[6].every(o => inP(...ep(t, o)))) && eachPt(P, (x, z) => {
          x -= xi; z -= zi;
          const d = -x * nx - z * nz, t = x * ux + z * uz;
          return d < 1e-3 || d > .15 || t < 0 || t > L;
        }) && DQ.push([PROFILE[10].map(t => ep(t, -.05)), () => {
          const pts = AR[1].flatMap((t, i) => ep(t, i < 2 ? .01 : -.15)), t1 = top + 1, qP = [xi, zi, xj, zj, ...AR[5].flatMap(t => ep(t, -.15))];
          wq(detB, ...pts.slice(0, 4), top - .1, t1, nx, nz, cc, plainDet);
          wq(detB, ...pts.slice(4), top, t1, -nx, -nz, cc, plainDet);
          quad(detB, AR[2].map(i => [pts[i], t1, pts[i + 1]]), 0, 1, 0, mul(cc, 1.1 / shade));
          PG ? PG.pts.push(...qP) : coll.push(PG = mkC(qP, x0, z0, x1, z1, t1, { bx: x0, bz: z0, in: 1 }));
        }, top]);
      }
      win += nw ? 0 : bays | 0;
    }
    if (isNear && dm & 8 && inP(cx, cz, 4)) {
      const w = min(bM * .44, 14);
      dbox(cx, top + .7, cz, w, 2.2, .55, wc, ax, az);
      dbox(cx, top + 2.9, cz, w + .4, .35, .75, ac0, ax, az);
      for (const f of AR[7]) dbox(cx + ax * w * f, top, cz + az * w * f, .3, .7, .3, ac0);
    }
    if (sh >= n * .4) DQ.length = q0;
    if (!gw) {
      const roof = caps?.[bIdx];
      cap(roof?.[0] || P, top, 1, rc, roofIsGiwa ? -noWallDetail : noWallDetail, roof?.[1]);
    }

    if (crown) structures.spans(fitted, x0, z0, datum, wallB, rc, isNear && coll, cap, sdir, wq, mkC, polyBB);

    // A fitted plant room already has an aligned footprint in the landmark.
    const core = isNear && !fitted && !isFill && !est && !hipRise && bA > 250 && h >= 12 && n >= 4;
    if (core) {
      const oc = wc.map((v, i) => v * (i > 1 ? .9 : .88));
      if (slabW > 0) {
        const len = gA * 2, cores = max(1, round(len / 24)), cd = slabW * .55;
        for (let c = 0; c < cores; c++) {
          const a = a0 + len * (c + .5) / cores, ox = a * ax - wm * az, oz = a * az + wm * ax;
          if (inP(ox, oz, min(3, cd * .5))) dbox(ox, top, oz, 6, 3.2, cd, oc, ax, az);
        }
      } else if (inP(cx, cz, bM * .16)) box(wallB, cx, top, cz, bM * .22, 3, bM * .22, oc);
    }

    // Water tanks, stair houses and air conditioners: public/structs/roof-gear.js
    if (isNear && !fitted && !isFill && !roofIsGiwa && lr && h >= 6 && abs(s) >= 80) SM?.roof?.({ est, P, cx, cz, side: bM, n, k, h, axis: EL[0], top, wall: wc, core, hr, rnd: rR,
      inP, inOther: inB, rect4, eachPt, box: dbox, solid: cb, wq, B: detB });

    let ridge;
    const Q = gw ? rect4((a0 + gA) * ax - wm * az, (a0 + gA) * az + wm * ax, gA + .6, gB + .6, ax, az) : P;
    if (gw) hipRise = gB * .6;
    if (hipRise) {
      const [ax, az, bx, bz, qx, qz, dx2, dz2] = !gw && EL[0][2] < EL[1][2] ? [...Q.slice(2), ...Q.slice(0, 2)] : Q;
      const yb = top - gw * .18, [ux, uz, LL] = sdir(ax, az, bx, bz);
      const run = hypot(qx - bx, qz - bz) * .5, ins = gable ? 0 : min(run, LL * .5 - .1);
      const mx = (ax + bx + qx + dx2) * .25, mz = (az + bz + qz + dz2) * .25, ry = top + hipRise, hl = LL * .5 - ins;
      const R = gable ? [[(ax + dx2) * .5, ry, (az + dz2) * .5], [(bx + qx) * .5, ry, (bz + qz) * .5]] : [[mx - ux * hl, ry, mz - uz * hl], [mx + ux * hl, ry, mz + uz * hl]];
      ridge = [R[0][0], R[0][2], R[1][0], R[1][2], hipRise, run, ins];
      const hc = gable ? TB[13][r * 2 | 0] : rc;
      const face = (pts, wall) => {
        const [[x0,,z0],[x1,,z1]] = pts;
        let [ez, ex] = sdir(x0, z0, x1, z1);
        if (((x0 + x1) * .5 - mx) * ex - ((z0 + z1) * .5 - mz) * ez < 0) ex = -ex; else ez = -ez;
        if (wall) return quad(wallB, pts, ex, 0, ez, wc);
        // The giwa underside shares the same vertices. Reverse the
        // unit normal and shade it from below without fitting it twice.
        const len = hypot(ex * hipRise, run, ez * hipRise);
        const nx = ex * hipRise / len, ny = run / len, nz = ez * hipRise / len;
        quad(wallB, pts, nx, ny, nz, mul(hc, .82 + .18 * ny), gw ? -noWallDetail : undefined);
        if (gw) quad(wallB, pts, -nx, -ny, -nz, mul(PALETTE[6], .82 - .18 * ny));
      };
      const y = yb + gw * .3, K = [[ax, y, az], [bx, y, bz], [qx, y, qz], [dx2, y, dz2]];
      if (gw) {
        for (let i = 0; i < 4; i++) { const a = K[i], e = K[i + 1 & 3], m = [(a[0] + e[0]) / 2, yb, (a[2] + e[2]) / 2], p = R[i + 1 >> 1 & 1], o = R[+(i < 2)], c = p.map((v, j) => (v + o[j]) / 2); face([a, m, c, p]); face([m, e, o, c]); } // odd i: p === o, so half of each quad has zero area; geo t() drops zero-area triangles
        box(wallB, mx, ry - .1, mz, hl * 2 + .3, .3, .3, PALETTE[0], ux, uz); box(wallB, mx, ry + .2, mz, hl * 2 + .4, .12, .22, mul(hc, .7), ux, uz);
      } else {
        face([K[0], K[1], R[1], R[0]]); face([K[2], K[3], R[0], R[1]]); face([K[1], K[2], R[1]], gable); face([K[3], K[0], R[0]], gable);
      }
    }

    coll.push(mkC(P, x0, z0, x1, z1, top + hipRise, { ridge, k, est, gw, win: win * rows, proceduralFacade, sg: SG, tops, open, fl: !glass && rows, pil: piloti }));
    if (tops && k == 3 && !(ov || fitted)) wallB.floors(wallStart, gc, coll.at(-1));
    if (isNear && fitted) structures.mark(coll.at(-1), fitted);
  }

  const [giAdd, giAt] = grid25();
  for (const b of coll) giAdd(b.x0, b.z0, b.x1, b.z1, b);
  for (const [T, f, Y] of DQ) if (!T.some(([x, z]) => giAt(x, z).some(b => b.top > Y && inPoly(x, z, b.pts)))) f();

  const rbts = [], sk = (p, s = .25) => round(p[0] * s) + ',' + round(p[1] * s), RY = TB[5], R0 = RY[0] + .02;
  const tryRbt = (pts, list) => {
    const n = pts.length, w = max(...list.map(r => r.w));
    if (n < 6) return;
    let cx = 0, cz = 0, rMin = INF, rMax = 0, rSum = 0;
    for (const [x, z] of pts) cx += x, cz += z;
    cx /= n; cz /= n;
    for (const [x, z] of pts) { const d = hypot(x - cx, z - cz); rMin = min(rMin, d); rMax = max(rMax, d); rSum += d; }
    const rAvg = rSum / n, inR = rAvg - w * .5;
    if (rAvg < 7 || rAvg > 55 || rMin / (rMax || 1) < .72) return;
    for (const r of list) r.t = [cx, cz];
    rbts.push([cx, cz, rAvg + w * .5 + 2]);
    const R = inR + 1.2;
    if (isNear && inR >= 2.2 && !coll.some(b => overlaps(cx, cz, R, b.x0, b.z0, b.x1, b.z1))) {
      const r1 = max(.8, inR - .55), pt = (i, r, a = i * PI / 16) => [cx + Mcos(a) * r, cz + Msin(a) * r];
      extrude(seq(32).map(i => pt(i, inR)), R0, PROFILE[0], TB[7]);
      const ctr = roadB.v(cx, ht(cx, cz) + R0 + min(.85, .38 + r1 * .04), cz, 0, 1, 0, TB[10], -1);
      for (let i = 0; i <= 32; i++) {
        const [x, z] = pt(i, r1), v = roadB.v(x, ht(x, z) + R0 + .24, z, 0, 1, 0, mul(TB[10], .88), -1);
        if (i) roadB.t(ctr, v, v - 1);
      }
    }
  };
  const oe = {};
  for (const r of ways) {
    const P = r.pts, n = P.length;
    if (r.b || n < 2) continue;
    if (r.c <= 5 && n >= 6 && dst(P[0], P[n - 1]) < 20) { tryRbt(P, [r]); if (r.t) continue; }
    if (isNear && r.c <= 4 && r.o) {
      const k0 = sk(P[0], .5), k1 = sk(P[n - 1], .5);
      if (k0 !== k1) (oe[k0] ||= []).push([r, k1]);
    }
  }
  for (const k0 in oe) for (const e0 of oe[k0]) {
    if (e0[0].t) continue;
    const st = [[e0]]; let steps = 0;
    while (st.length && ++steps < 400) {
      const cur = st.pop(), last = cur.at(-1);
      if (last[1] === k0 && cur[1]) {
        tryRbt(cur.flatMap(e => e[0].pts.slice(0, -1)), cur.map(e => e[0]));
        if (e0[0].t) break;
        continue;
      }
      if (cur.length < 12) for (const nx of oe[last[1]] || [])
        if (!nx[0].t && !cur.some(x => x[0] === nx[0])) st.push([...cur, nx]);
    }
  }

  const [, TIER_H, DEFAULT_BRIDGE_H] = PROFILE, brE = {}, isLandBr = r => r.b && r.c <= 5 && r.pts.length > 1;
  for (const r of ways) if (isLandBr(r)) {
    const exp = r.x = r.f >= RFLAG_EXPLICIT, tier = r.l = r.f >> RFLAG_LAYER_SHIFT & 3;
    const dh = r.dh = exp ? tier == 3 ? 0 : TIER_H[tier] : DEFAULT_BRIDGE_H[r.c] ?? 5.8;
    if (dh) for (const p of [r.pts[0], r.pts.at(-1)]) { const e = brE[sk(p)] ||= [0, 99]; e[0]++; e[1] = min(e[1], dh); }
  }

  // A balcony is a landing surface above the street. Test the underside
  // (1.2 m below lb) for 2 m of walking clearance over the raised paving.
  // Trees and the ramp classifier still use the whole plan view.
  const hitsBldg = (x, z, pavement) => giAt(x, z).some(b => inPoly(x, z, b.pts) &&
    (pavement == null || !b.ledge || b.lb - 1.2 < ht(x, z) + pavement + 2));
  const jAt = (x, z, wi, ux, uz, edge=false) => {
    let d = 18; _cross = 9;
    for (const [rx, rz, rr] of rbts) d = min(d, hypot(rx - x, rz - z) - rr);
    const me=ways[wi];
    for (const g of gAt(x,z)) {
      const i=g[7],c=g[8];
      if (g[9] || i===wi) continue;
      // An access zebra interrupts only the facing kerb line. Beyond
      // either end the through lanes and opposite kerb must continue.
      if (c>4 && !(edge && SM?.entrance(ways[i],g,x,z))) continue;
      const dt=abs(ux*g[5]+uz*g[6]), o=ways[i],w=g[4];
      const over=o.y>me.y || o.y===me.y && i>wi;
      if (dt>=.85 && !over) continue;
      const sd=edgeDist(x,z,g);
      // 고속,도시고속 일방 램프가 얕게(약 60도 안) 합류,분기하는 곳은 교차로가 아니므로 위에 그려지는 쪽 차선은 그대로 둔다
      if (dt < .85) { if (!(dt > .5 && c < 2 && me.c < 2 && o.o && me.o && !over) && sd - w - 1.5 < d) { d = sd - w - 1.5; _cross = c; } }
      // 나란히 겹친 차도는 위에 그려지는 쪽(ry 큰 쪽)만 차선을 남긴다: 둘 다 지우면 올림픽대로 합류부처럼 넓은 민짜 아스팔트가 된다
      else if (_st > .02 && _st < .98 && sd < w + 1.2) d = min(d, (sd - w) * 4);
    }
    return SM?.cross?.(x,z,ux,uz,d) ?? d;
  };
  const datumAt = (x, z) => {
    const ov = I.overview, use = ov && sampleT(ov, x, z) != null;
    let s = 0;
    for (let a = -30; a <= 30; a += 30) for (let b = -30; b <= 30; b += 30) s += use ? sampleT(ov, x + a, z + b, 0, 1) : ht(x + a, z + b);
    return s / 9;
  };
  const roadStep = isNear ? 3 : 12, sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t), elevList = [], [eAdd, eAt] = grid25();
  // 지도 꼭짓점이 몰린 곳에서도 일정한 거리로 상판을 고른다. 양 끝의 접속 높이는 고정한다.
  const smoothDeck = (ys, dist, length, low, a) => {
    const n = a ? a.length - 1 : ceil(length / 3);
    if (!a) {
      a = [ys[0]];
      for (let i = 1, j = 1; i < n; i++) {
        const s = length * i / n;
        while (dist[j] < s) j++;
        a[i] = mix(ys[j - 1], ys[j], (s - dist[j - 1]) / (dist[j] - dist[j - 1]));
      }
      a.push(ys.at(-1));
      for (let k = low ? 16 : 160; k--; ) {
        let prev = a[0];
        for (let i = 1; i < n; i++) {
          const y = a[i];
          a[i] = .25 * (prev + a[i + 1]) + .5 * y;
          prev = y;
        }
      }
    }
    for (let i = 0; i < ys.length; i++) {
      const u = dist[i] / length * n, j = min(n - 1, fl(u));
      ys[i] = mix(a[j], a[j + 1], u - j);
    }
  };
  function profileFor(r, P, grade) {
    const c = r.c;
    let tot = 0;
    const dist=P.map((_,i)=>i ? tot+=sl(P,i) : 0), last=P.length-1;
    const exp = r.x, tier = r.l;
    const E = [], ends = [0, last];
    // 높이 상한 0인 교대는 주변 평균 지형 대신 접속 차로와 같은 지면에서 시작한다.
    const endC = ends.map((idx, e) => {
      const p=P[idx], k=sk(p), cap=grade?.[e], joint=brE[k];
      const hy=hanHit ? hanHit.end(P,idx) : null;
      E[e] = cap ?? SM?.e(k) ?? PROFILE[17]?.[k];
      return [cap!=null ? cap>0 : exp ? hy != null || E[e] !== 0 && !!(r.f & RFLAG_CONT0 << e) : fromCenter(p) > 228 || joint?.[0] > 1, hy, joint?.[1]];
    });
    const [[c0],[c1]] = endC, isLow = exp ? tier == 3 && !c0 && !c1 : c && !(c0 && c1) && tot <= 45 && !grade?.some(Boolean);
    if (c0 || c1 || tot >= (exp ? isLow ? 6 : 4 : 22)) {
      // 서울 개략 지형은 경계 밖의 전국 지형과 수십 m 다를 수 있다.
      // 전국 교량도 차량과 같이 소유 타일의 지표를 기준으로 삼는다.
      const g = P.map(p => ht(...p)), d0 = exp || hanHit ? P.map(p => datumAt(...p)) : g, dy = RY[isLow ? c : 0], wf = isLow ? 5.05 : 8.05;
      // 램프 끝 높이 상한(public/data/deck-ends.json, scripts/build-deck-ends.mjs): 땅 끝에서 다리 줄기를 따라 잰 거리 x 기울기
      const deckH = isLow ? .45 : min(r.dh || .45, SM?.cap(E,tot,hanHit) ?? 99);
      const eh = endC.map(([on, hy, height], e) => !on || isLow ? 0 : hy != null ?
        max(0, hy - d0[ends[e]] - dy) : E[e] ?? height ?? deckH);
      const rampL = min(140, tot * (c0 != c1 ? .95 : .48)) || 1, minCl = min(deckH, 4.5);
      const ys = P.map((p, i) => {
        const u = dist[i] / (tot || 1), wtr = ht(...p, 1) == 3;
        if (isLow) { const y = mix(g[0], g[last], u) + dy + deckH * Msin(PI * u); return max(y, wtr ? wf : g[i] + dy); }
        const w0 = sm(dist[i] / rampL), w1 = sm((tot - dist[i]) / rampL), env = min(c0 ? 1 : w0, c1 ? 1 : w1);
        const b0 = c0 ? d0[i] : mix(g[0], d0[i], w0), base = c1 ? b0 : mix(g[last], b0, w1);
        const y = max(base + dy + deckH + (eh[0] - deckH) * (1 - w0) + (eh[1] - deckH) * (1 - w1), g[i] + dy + minCl * env);
        return wtr ? max(y, mix(g[i], wf, env)) : y;
      });
      ends.forEach((i, e) => {
        const on = endC[e][0];
        ys[i] = max((on && !isLow ? d0[i] : g[i]) + dy + eh[e], on && ht(...P[i], 1) == 3 ? wf : -INF);
      });
      if (!isLow) SM?.g(ys,dist,g,hanHit && P);
      // 갈라지기 전 차로 폭이 겹친 곳은 같은 높이 표본을 차량과 충돌 면에 함께 쓴다.
      if (tot) smoothDeck(ys, dist, tot, isLow, PROFILE[17]?.[sk(P[0], 1) + '/' + sk(P[last], 1)]);
      survey?.fitRiverApproach(surveyed,P,ys,dist,g,dy);
      SM?.h(P,ys,r,crossing);
      walls?.span?.(crossing,P,ys,r,endC,ribbon,TB[6]);
      return [ys, endC, isLow];
    }
  }
  const extPt = (a, b, e) => { const t = e / (dst(a, b) || 1); return [...lp(a, b, -t), t]; };
  // 입체 도로 구조물(public/structs/road-structs.js, 번들 밖): 육교,계단,터널 입구를 그리고, 걸을 수 있는 상판,계단 길은 아래 roadSegs의 ways.filter에 더한다
  const coverage = survey?.streetMask(ch, hd, SM, surveyed);
  if (coverage) hd = coverage.hd;
  SM?.(ch, roadB, isNear && ways, hd, nbHit.at, segDist, gAt, crossing);
  const node = {};
  // Complete portal cuts and ramp inserts before ranking overlaps.
  ways.forEach((r,wi)=>{
    let L=0;
    if (r.c<=5) for (let i=1;i<r.pts.length;i++) L+=sl(r.pts,i);
    r.y=r.t ? R0 : RY[r.c]+(r.c<=5 ? min(.0025,L*KC[4])+((wi*7)&15)*KC[5] : 0);
  });
  for (let wi = 0; wi < ways.length; wi++) {
    const r = ways[wi];
    if (!isNear && r.c > 3 && r.c != 8) continue;
    const {c, w, pts} = r, P = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], segL = dst(a, b), m = max(1, ceil(segL / (r.t ? 2.2 : roadStep)));
      if (r.t && m > 1) {
        const [rcx, rcz] = r.t, A = p => Math.atan2(p[1] - rcz, p[0] - rcx), a0 = A(a), r0 = dst(a, r.t), r1 = dst(b, r.t);
        let da = A(b) - a0;
        if (da > PI) da -= KC[3]; else if (da < -PI) da += KC[3];
        for (let k = 1; k <= m; k++) { const t = k / m, ang = a0 + da * t, rad = mix(r0, r1, t); P.push([rcx + Mcos(ang) * rad, rcz + Msin(ang) * rad]); }
      } else for (let k = 1; k <= m; k++) P.push(lp(a, b, k / m));
    }
    if (!P[1]) continue;
    // Use the dedicated survey markings on ground streets inside the mapped area.
    // Bridges and tunnels still need their own lane markings above or below it.
    const rCode = c <= 4 && w >= 5 ?
      (r.b || r.t || !coverage?.covers(P) ?
        min(round(w * 5), 200) * 16 + (r.o | r.u | (r.t ? 4 : 0) | (!(c + r.u) || r.b) * 8) : 0) :
      c == 6 && r.u ? w / 50 : 0; // 비트: 버스 2 = 중앙, 2|4 = 가로변(회전교차로와 겹치지 않음). 등급 6의 버스 비트 = 초가 마을 흙길 (korea-stream.js folkLanes): 산책로처럼 가장자리가 녹는 길
    const rCol = lin(c == 6 && rCode ? [.8, .7, .6] : TB[4][c != 7 ? c : atCh(TR0) && pts.every(([x, z]) => overlaps(x, z, 0, TR0[2], TR0[4], TR0[3], TR0[5])) ? 6 : pts.every(([x, z]) => ht(x, z, 1) % 6 != 1 || ht(x, z) < 15) ? 5 : c]); // 숲(cover 1, 7) 밖 보행로(도시, DDP,여의도공원 같은 도심 공원)와 강변 둔치(해발 15m 미만)는 흙색 대신 포장색, 산길만 흙
    const ry = r.y;

    if (isLandBr(r)) {
      const deck = profileFor(r, P, SM?.deck(r,P,hd?.paint));
      if (deck) {
        const [ys, endC, isLow] = deck, last = P.length - 1;
        if (isNear) { r.pts = P; r.ys = ys; }
        for (let i = 0; i < last; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1]; eAdd(ax, az, bx, bz, [ax, az, bx, bz, ys[i], ys[i + 1], w * .5, wi], w * .5 + 3); }
        const vp = P.slice(), vy = ys.slice();
        if (!isLow && !P.taper) [0, last].forEach((a, e) => {
          if (!endC[e][0] || endC[e][1] != null) return;
          const b = e ? last - 1 : 1, q = extPt(P[a], P[b], min(w * .06, .75)), k = e ? vp.length : 0;
          vp.splice(k, 0, q); vy.splice(k, 0, ys[a] + (ys[a] - ys[b]) * q[2]);
        });
        vp.arc=(P.arc||0)-dst(vp[0],P[0]);
        elevList.push([vp, vy, w, isLow, wi, rCol, rCode]);
        continue;
      }
    }

    if (isNear && c <= 4 && !r.b && !r.t) {
      const norms = P.map((_, i) => segN(P, i));
      const ji = (x, z, i) => jAt(x, z, wi, norms[i][1], -norms[i][0], x!==P[i][0] || z!==P[i][1]);
      const jk = [], jc = P.map(([px, pz], i) => { const d = ji(px, pz, i); jk[i] = _cross; return d; });
      // Small streets are drawn paler than main roads. Over the last 8 m a street takes the tone of the larger road it meets,
      // so its end does not lie on the main road as a pale patch.
      const near = (x, z, i) => {
        let d = jc[i], k = jk[i];
        if (x!==P[i][0] || z!==P[i][1]) { const e = ji(x, z, i); if (e < d) { d = e; k = _cross; } }
        if (k < c) _tone += (lin(TB[4][k])[0] - _tone) * clamp(1 - d / 8, 0, 1);
        return clamp((d + 6) / 24, 0, 1);
      };
      const rp = P.slice(), ext = min(w * .28, 2.2);
      for (const [a, b] of [[0, 1], [P.length - 1, P.length - 2]]) {
        const d = street(...P[a], .5, wi) ? ext : fromCenter(P[a]) > 249.2 ? .35 : 0;
        if (d) rp[a] = extPt(P[a], P[b], d);
      }
      ribbon(rp, w, ry, rCol, rCode + (SM?.paint?.(rp,P,r) || 0), rCode ? near : 0);
      // 고속화도로(c0)와, 끝이 고속화도로에 닿고 건물 없는 일방 램프(c1, c2)에는 보도를 깔지 않는다: 비탈을 따라 흰 띠(벽처럼 보임)가 생기던 것 (성수JC 2026-12-12)
      const hw = w * .5, noSw = !c || r.f>=REGIONAL_ROUTED && r.f<RFLAG_EXPLICIT || (r.o && c <= 2 && [P[0], P.at(-1)].some(p => onRoad(...p, 3, 0)) && !P.some((p, i) => i % 3 == 0 && [1, -1].some(s => [8, 16].some(d => hitsBldg(p[0] + norms[i][0] * s * (hw + d), p[1] + norms[i][1] * s * (hw + d))))));
      // Only ordinary ground approaches contribute estimated zebras.
      if (noSw) continue;
      const blocksWalk = (x,z) => hitsBldg(x,z,ry + .13);
      pts.forEach((p,i)=>(node[sk(p,2)] ||= [p,[]])[1].push([wi,i]));
      const swFull = PROFILE[5][c], runs = [], offsets = [], cands = [swFull, min(swFull, 1.8)];
      for (const s of [1, -1]) {
        let q = [], qLen = 0, qW = 0;
        const flush = () => {
          if (q.length > 1 && qLen >= 3 || SM && q.prev && q.next) {
            // 교차로 귀퉁이: 곡선 연석과 보도를 깔고 띠 끝을 곡선 시작점까지 줄인다 (public/structs/sidewalk-corners.js)
            q = SM?.sw(q, s, qW, hw, ry, rCol, wi, street, blocksWalk, nbHit) || q;
            const start = roadB.p.length, e = AR[11].map(([a, b]) => [s * (hw + a), b]);
            ribbon(q, qW, ry + .13, TB[6], 1, 0, s * (hw + qW * .5), s);
            extrude(q, ry, s > 0 ? e : e.reverse(), TB[7]);
            if ((c == 1 || c == 2) && s > 0 && qW === swFull) runs.push(q), offsets.push(start);
          }
          q = []; qLen = qW = 0;
        };
        for (let i = 0; i < P.length; i++) {
          const [px, pz] = P[i], [nx, nz] = norms[i], pt = d => [px + nx * s * d, pz + nz * s * d];
          let wOk = 0;
          const med = r.o && s < 0 && c <= 3 && gAt(...pt(hw + 7)).some(g => g[7] !== wi && !g[9] && g[8] <= 3 && abs(nz * g[5] - nx * g[6]) > .85 && edgeDist(...pt(hw + 7),g) < g[4] + 8);
          // 이웃 청크의 차도(nbBufs) 위에는 보도를 깔지 않는다: 청크 경계 교차로에서 보도 띠가 차로를 가로지르던 문제
          const own = [px, pz, nz, -nx, hw];
          if (surveyed(px,pz)) { flush();continue; }
          const free = (p,q) => !(street(...p,q) || nbHit(...p,q,own) || SM?.z(...p));
          if (!med && max(jc[i], SM && ji(...pt(hw), i)) >= 1 && free(pt(hw + .5),.1)) {
            const ok = sw => !blocksWalk(...pt(hw + sw)) && [pt(hw + sw * .5), pt(hw + sw)].every(p => free(p,.35) && ji(...p, i) >= .5);
            wOk = SM?.band(r, P, i, s, cands, ok) ?? cands.find(ok); // band: public/structs/footways
          }
          if (wOk) {
            // The narrower strip can meet its neighbours once their
            // kerb corners have been trimmed. A blocked row ends it.
            if (qW && qW !== wOk) {
              const narrow=qW>wOk;
              if(!narrow)q.next=P[i];
              flush();
              if(narrow)q.prev=P[i-1];
            }
            qW = wOk;
            if (q.length) qLen += dst(P[i], q.at(-1));
            q.push(P[i]);
          } else flush();
        }
        flush();
      }
      if (runs.length) { r.s = runs; r.so = offsets; }
    } else if (c===7 && survey?.pathPaint(ch,pts,r,P,w,ry,ribbon,lin,dst)) {
      // The surveyed path already emitted its surface and edge markings.
    } else if (isNear && c == 6 && !rCode && (w >= 4 || pts.some(p => ht(...p, 1) % 6 == 0))) ribbon(P, w, ry, rCol, 1, 0, 0, 1, 3); // 보행가(명동 등)는 아스팔트 대신 보도블록, 연석,점자 띠 없이. 좁은 길은 도시 바닥(cover 0, 6)에 닿을 때만, 풀밭 안의 길은 그대로
    else { // 길가 보행로는 보도블록 (road-structs besideRoad): 차도를 건너는 곳만 나눠 그대로 둔다
      const e = c > 6 ? pts.some(p => ht(...p, 1)) && w / 50 : isNear || c < 3 ? rCode : 0; // 산책로: det 0 안에 폭(w*.02)을 실어 셰이더가 가장자리를 잔디에 녹임
      for (const s of isNear && c > 6 && SM?.fw?.(P, ry, r.u) || [P]) ribbon(s, w, ry, ...s.p || [rCol, e]);
    }
  }
  // 교량의 실 렌더 높이가 정해진 뒤 방호벽을 만든다. 다른 층은 그대로 두고
  // 진입로가 차체 높이 안에서 만나는 부분만 연다. 도로 충돌도 같은 메시를 쓴다.
  SM?.bank?.(roadB);
  if (isNear) SM?.barriers(roadB, ways, nbHit, ramps, profileFor, grid25, eAt);
  for (const [P, ys, w, lowBr, wi, rCol, rCode] of elevList) {
    const r=ways[wi];
    ribbon(P, w, ys, rCol, rCode, r.zebra?.mask);
    const hw = w * .5, bw = hw * .64, d1 = lowBr ? -.58 : -1.38;
    if (!r.zebra) extrude(P, ys, [[hw, 0], [hw, -.48], [bw, d1], [-bw, d1], [-hw, -.48], [-hw, 0]], r.g || TB[8]);
    // 난간,방음벽은 그리지 않는다 (차로를 막거나 꼬이는 버그가 잦아 빼기로 함)
    // 바다를 건너는 긴 다리(public/structs/sea-decks.js)는 상판이 높아 중간 거리에서도 교각을 그린다
    if (lowBr || r.piers) continue;
    SM?.piers(roadB, P, ys, w, wi, isNear && eAt, hanHit, street); // 교각: 입체 구조물 모듈(public/structs)
  }

  // 횡단보도,정지선 노면 판(det 2): 교차로 팔마다, 그리고 길 중간 실제 횡단보도(xw: 판 시작점 x, z, 방향 ux, uz, 반폭, 등급)
  const pad = (p0x, p0z, dx, dz, hw, dy, dLen, lanes=0, stop=0) => {
    if (surveyed(p0x,p0z)) return;
    const col=[hw / 30, lanes, stop];
    const nxC = hw > 7 ? 4 : 2;
    for (let iz = 0; iz <= 3; iz++) for (let ix = 0; ix <= nxC; ix++) {
      const wv = dLen * iz / 3, u = -hw + 2 * hw * ix / nxC, vx = p0x + dx * wv + dz * u, vz = p0z + dz * wv - dx * u;
      const v = roadB.v(vx, ht(vx, vz) + dy, vz, 0, 1, 0, col, 2, u, wv);
      if (iz && ix) { const a = v - nxC - 2; roadB.q(a, a + 1, v, v - 1); }
    }
    SM?.zx(p0x, p0z, dx, dz, hw, dy, dLen, 4 * (nxC + 1)); // 곡선 연석 귀퉁이에 닿는 횡단보도는 연석까지 늘린다
  };
  for (let i = 0; i < xw?.length; i += 6) { const [x, z, dx, dz, hw, c] = xw.subarray(i, i + 6); pad(x, z, dx, dz, hw, RY[c] + .022, 3.6); }
  for (const k in node) {
    const [[jx, jz], arms] = node[k], dirs = [];
    if(arms.length<2)continue;
    for (const [wi, i] of arms) {
      const P = ways[wi].pts, hw = ways[wi].w * .5;
      for (const d of [-1, 1]) {
        const p = P[i + d]; if (!p) continue;
        dirs.push([...sdir(jx, jz, ...p), wi, hw, d]);
      }
    }
    // A bend alone is not a junction. Each estimated crossing must
    // face a transverse arm. Surveyed mid-block crossings are separate.
    if (dirs.length < 3 || SM?.xw?.(jx, jz, dirs, ways, xw, hd, segDist)) continue;
    for (const [dx, dz, len, wi, hw, dir] of dirs) {
      const r = ways[wi]; if (r.w < 6) continue;
      let chW = 0;
      for (const [vx, vz, , wj, hwj] of dirs) if (wj != wi && abs(dx * vx + dz * vz) < .85) chW = max(chW,hwj);
      if(!chW)continue;
      const at = clamp(chW + 2, 6, 22.5), dLen = min(12.2, len - at - 1);
      if (dLen < 3.6) continue;
      const p0x = jx + dx * at, p0z = jz + dz * at, pt = t => [p0x + dx * t, p0z + dz * t], m = pt(1.8);
      if (street(...m, .4, wi) || jAt(...m, wi, dx, dz) < .2) continue;
      pad(p0x, p0z, dx, dz, hw, r.y + .022, dLen, r.o + (r.lanes || 0), +((!r.o || dir < 0) && dLen >= 6 && jAt(...pt(7.5), wi, dx, dz) >= 4));
    }
  }

  // Mid 청크도 40%(숲 25%) 밀도로 원래 수종을 유지한다: 가까운 반경 밖에서 숲이 직선으로 끊기지 않게
  const trees = [[], []], tb = bounds();
  let halo;
  if (activeTiles.length) {
    const { cell = 10, x0: gX0 = hcx0, z0: gZ0 = hcz0 } = I.grid || {}, fi = (v, o) => fl((v - o) / cell);
    for (let j = fi(hcz0, gZ0), j1 = fi(hcz0 + 500, gZ0); j <= j1; j++) for (let i = fi(hcx0, gX0), i1 = fi(hcx0 + 500, gX0); i <= i1; i++) {
      const gx = gX0 + i * cell, gz = gZ0 + j * cell, cv = ht(gx, gz, 1), f1 = cv < 2;
      // PROFILE[4] = stems per cell. Above 1 the cell is sown again with
      // another hash, each round lower: canopy oaks first, then the young.
      for (let u = i, n = PROFILE[isNear ? 4 : 18][cv]; rnd(u, j) < n--; u += 99) {
      // [BLDG-C] jitter ±7 m (was ±4.5 m inside the 10 m cell): trees cross cell borders, so a forest slope no longer reads as a planted grid (gpu-a shots-1215-j
      // Hwangnyeongsan, Yudalsan). Shrubs, rocks and grass tufts under them: public/props/hill-cover.js
      const x = gx + (rnd(j, u) - .5) * 14, z = gz + (rnd(u + 7, j) - .5) * 14, y = ht(x, z);
      // 수관이 차도에 걸리지 않게: 소나무 원뿔 밑면 0.28h, 느티,은행 구 0.38h (streamer-shaders tGeo)
      // Jeju below 600 m stays green all winter: black pine and evergreen broadleaf, few oaks (estimate).
      // Red pine keeps in stands, mostly on dry south slopes, with a few strays. Oak has the rest (estimate).
      const pine = f1 && rnd(u + 1, j) * 2 + Msin(x * .02 + 2 * Msin(z * .02)) + (y - ht(x, z + 40)) * .05 > (z > 43e4 && y < 600 ? .3 : 1.75),
        th = 5 * rnd(u, j + 1) + (f1 ? 12 - (u - i) / 40 : 6.5), cr = th * (pine ? .28 : .38);
      if (surveyed(x,z) || fl((x - hcx0) / 500) || fl((z - hcz0) / 500) || hitC(I.treeClear, x, z) || SM?.airTree?.(x,z) || onRoad(x, z, cr) ||
          (halo ||= segHits(I.haloRoads || [], 12, [hcx0, hcz0]))(x, z, cr) || hitsBldg(x, z) ||
          y > 560 && (u + j) % 3) continue;
      // Jitter can cross the 5 m half-cell. Check the trunk at its rendered
      // Float32 position, not just the wooded seed. Keep water clearance too.
      // Cover is an unsigned byte. Exclude 3, 4, 8, 9, 11, 13, 14 and
      // 16 through 31. Check 33 separately to avoid wrapping to bit 1.
      const treeExclusions = 0xffff6b18;
      const ground = ht(Math.fround(x), Math.fround(z), 1);
      if (ground < 32 && (treeExclusions >>> ground & 1) || ground === 33 ||
          ht(x - 4, z, 1) === 3 || ht(x + 4, z, 1) === 3 || ht(x, z - 4, 1) === 3 || ht(x, z + 4, 1) === 3) continue;
      const rot = rnd(u + 7, j) * 99, c = Mcos(rot) * th, sn = Msin(rot) * th;
      trees[+!pine].push(c, 0, -sn, 0, 0, th, 0, 0, sn, 0, c, 0, x, y, z, 1);
      [x - th, y - 4, z - th, x + th, y + 20, z + th].forEach((v, j) => tb[j] = (j < 3 ? min : max)(tb[j], v));
    } }
  }

  const transfers = [], nz = a => a.length ? a : null;
  // Positions and trees are lists. Typed attributes need only their used prefix,
  // preserving Uint32 for indices and a separate transferable buffer for each.
  const mk = (v, n) => {
    const a = n ? v.slice(0, n) : new Float32Array(v);
    transfers.push(a.buffer);
    return a;
  };
  const pk = b => b.k(mk), [trees0Mats, trees1Mats] = trees.map(a => nz(a) && mk(a));
  const treeBs = trees0Mats || trees1Mats ? bMid(tb) : null;
  treeBs?.push(hypot(...treeBs.map((c,i) => tb[i+3] - c)));

  const road = pk(roadB);
  // Finalise road surfaces even when no HD tile is available.
  SM?.hd(road,hd,transfers,activeTiles,quadFlip,onRoad,hitsBldg);
  const roadSegs = isNear ? ways.filter(w => w.c <= 7).map(({ c, w, f, b: bridge, pts, ys, s: sidewalkRuns, so, o }) => ({
    c, w, f, o, bridge, pts, ys, sidewalkRuns, sidewalkSide: 1,
    sidewalkSurfaces: so?.map((start, i) => road.pos.subarray(start, start + sidewalkRuns[i].length * 6)),
  })) : null;

  return [{
    tx: ch.tx, tz: ch.tz, lod,
    wall: pk(wallB), det: pk(detB), glass: pk(glassB), shop: pk(shopB), shopTrim, road,
    archVeto: nz(veto), archRoof: nz(aroof), trees0Mats, trees1Mats, treeBs, coll: isNear ? coll : null, roadSegs,
  }, transfers];
}

// The road rules read their tables before they are done. Safari answers a second import() of such a module while the first still
// waits, with nothing in it yet: the builder died without a word and the page stayed at 77 %. So there is one import for all.
let rules;
self.onmessage = async ({ data: m }) => {
  const { type: tp, id, key } = m;
  if (m.sm) rules ||= import(/* @vite-ignore */ m.sm);
  m.also?.map(u => fetch(u)); // 'warm': the road rules, before the tables are here
  if (tp == 'init') {
    // A full init belongs to one world. A later init cannot inherit roads,
    // colour edits or tree clearings from a previous private session.
    I = m;
    SM = null;
    if (m.tables) { TB = m.tables; PALETTE = TB[16]; PROFILE = TB[17]; KC = PROFILE[14]; AR = PROFILE[16]; }
    // m.sm: road-structs.js 모듈 URL(streamer가 넘김, 데이터 있을 때만)
    return m.sm ? rules.then(x => { finish = x.finish; SM = x.mk(I, box, ht); }) : self.postMessage({ type: 'ready' }); // mk가 ready를 보낸다
  }
  if (tp != 'build') return;
  try {
    // Only KP chunks carry this URL. Await before binding the job's DEM.
    if (m.walls) m.walls = (await import(/* @vite-ignore */ m.walls)).default;
    const { tx, tz } = m.ch = decodeChunk(m.buffer), [x,z] = PROFILE[6][0];
    const near = SM?.near?.(tx, tz, m); if (near) await near; // walls of a shopping street on their way (public/props-ext/street-areas.js)
    if (m.roofParts || tx === x && tz === z) m.structures = await import(/* @vite-ignore */ new URL('./station-spans.js', import.meta.url));
    const buffers=[m.demBuf, ...(m.extraDemBufs || [])].filter(Boolean);
    const maskHan=I.hanBridges?.some(b=>overlaps(tx*500+250,tz*500+250,370,b.x0,b.z0,b.x1b,b.z1b));
    // Keep the import cached, and enable river work only for this job.
    survey = maskHan || buffers.some(b => b.byteLength > 33091)
      ? riverModule ??= await import(/* @vite-ignore */ new URL('./survey-surface.js', import.meta.url))
      : null;
    activeTiles=buffers.map(b=>survey?survey.tile(b,decodeBaseTile,m.low):decodeBaseTile(b,1));
    ht.low = activeTiles.low = m.low; // the river banks as drawn
    const [res, tr] = buildChunkMesh(m, maskHan && survey.bridgeHit(I, overlaps, segN));
    if (I.ready) finish?.(res, tr);
    self.postMessage({ type: 'built', id, key, ...res }, tr);
  } catch ({ message }) {
    self.postMessage({ type: 'error', id, key, message });
  }
  // The files of this job are copies the page made for it, and the answer has gone: emptied here they leave at once instead of
  // waiting in every worker for its next big clean up (75 MB over all workers in a flight). Only in a real worker, where a
  // message is always this worker's own copy.
  self.WorkerGlobalScope && Object.values(m).flat().map(b => b?.transfer?.(0));
};
