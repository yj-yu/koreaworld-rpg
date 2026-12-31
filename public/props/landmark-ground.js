// 지방 한옥 마을 히어로 GLB(palace-kr-hanok-*: 전주, 교촌, 황남, 하회) 집마다 런타임 지형에 앉힘
// 까닭(gpu-a shots-1213-i 1, 하회 36.5391,128.518): 이 GLB는 집마다 만든 쪽 지형(10 m DEM 타일)의 높이에 올라가 있어 모델 안 집 바닥이 가운데 기준 −10 ~ +8 m로 흩어지고,
//   src/landmarks/index.js는 모델 전체를 한 높이(사전 표본 landmarkDemY, 가까이 가면 가운데 한 점 heightAt 한 번)에 둔다.
//   런타임 지형이 그 DEM과 다르면(DEM 타일 없을 때 2 km 개관 평균 등: 하회 가운데 75 m 대 DEM 84 m) 집들이 여러 높이 층으로 떠 보임
// 방법: 적재 때(prepare) 메시 삼각형 이음(인덱스) 조각마다 가운데 xz에 가장 가까운 coll 다각형(집, landmarks-meta.json)을 정하고, 집 바닥 = 다각형 안 꼭짓점 가장 낮은 y(그룹 좌표)
//   맞춤(conform): 집마다 다각형 꼭짓점,가운데 heightAt 최저 − 0.4 m에 바닥이 오게 조각을 그룹 y로 통째로 옮김(모양 그대로). 충돌 상자 윗면 = 그룹 y + h + 옮긴 양
//   지형 표본 합이 바뀔 때만 다시 씀(타일이 나중에 바뀌어도 따라감). 원래 위치는 Float32 사본으로 보관
// src/landmarks/index.js가 처음 쓸 때 URL로 받음(번들 밖, totalJS 밖). 새 재질 없음, 그리기 수 그대로
// [gpu-a shots-1214-h 수원 1] 궁궐 히어로 기울기 맞춤(meta fitTilt: 수원 화성행궁 palace-kr-hwaseong-haenggung): 37.282023,127.014018 담이 지형 밑, 기와 갓만 땅 위
//   이 GLB는 만든 쪽 지형이 동쪽 ~ 서쪽으로 4 ~ 5 m 기울어(동쪽 전각,담 바닥이 런타임 지형 2 ~ 3 m 밑, 서쪽은 1.5 m 위) 런타임 지형(거의 평평)과 어긋남
//   집 맞춤(다각형마다 옮김)은 이 GLB에서 못 씀: meta coll 다각형과 모델 전각이 맞지 않아 지붕만 든 다각형(바닥 = 지붕 처마)이 5 m 내려가 지붕이 땅에 놓임
//   방법(fitTilt): 다각형 가운데,바닥(다각형 안 최저 꼭짓점)으로 만든 쪽 지면 평면 D(그룹 좌표, 2시그마 반복 제외 최소제곱),
//     런타임 다각형 지형 최저(lowGround)로 평면 R(세계 높이)을 맞추고, 꼭짓점마다 그룹 y += (R(x, z) − SINK − 그룹 y) / 배율 − D(x, z)
//     평면 차라 모델이 아주 조금 기울 뿐(전각 모양 그대로), 다각형 충돌 윗면도 가운데 차만큼. 지형 표본 합이 바뀔 때만 다시 씀
import { bounds, copyRow, orderOf } from '../lib/corner-rows.js';
export const SINK = 0.4;
// 거리 소품 맞춤(prepareProps): 조각 묶는 틈 PGAP m, 소품 바닥은 지형 최저 − PSINK m, 상자 충돌은 소품에서 PBOX m 안이면 같이 옮김
export const PGAP = 0.15, PSINK = 0.05, PBOX = 1.5;
export const FIT_ID = /^palace-(?:kr-hanok-|hanok-(?:bukchon|namsangol))/;
// Fine parts of a village (userData.strips, scripts/bukchon) follow the standard part in the index, sorted in strips. Those within
// `reach` (60 m unless the village says otherwise) of the camera on both axes are copied right behind the standard part, so house and fine parts are one draw and the rest never goes to the card.
// dx, dz: model centre minus camera, metres.
export function nearStrips(o, dx, dz) {
  const G = o.geometry, u = o.userData, { z, p0, w, at, most, reach: R = 60 } = u.strips, S = at[0], E = at[at.length - 1], p = z ? -dz : -dx, q = z ? -dx : -dz;
  if (!u.all) {
    o.updateMatrix?.(); const old = G.index, all = old.array.slice(), P = G.attributes.position, m = o.matrix.elements, side = new Float32Array((E - S) / 3);
    // The triangles of each strip in the order in which they lie along it, so that one piece of it is one run
    for (let t = 0; t < side.length; t++) for (let j = 0; j < 3; j++) { const i = all[S + 3 * t + j]; side[t] += (z ? m[0] * P.getX(i) + m[12] : m[10] * P.getZ(i) + m[14]) / 3; }
    u.side = new Float32Array(side.length);
    for (let k = 0; k + 1 < at.length; k++) {
      const a = (at[k] - S) / 3, order = Array.from({ length: (at[k + 1] - at[k]) / 3 }, (_, i) => a + i).sort((i, j) => side[i] - side[j]);
      order.forEach((t, i) => { u.side[a + i] = side[t]; all.set(old.array.subarray(S + 3 * t, S + 3 * t + 3), at[k] + 3 * i); });
    }
    G.dispose(); u.all = all;
    G.setIndex(new old.constructor(all.slice(0, S + most), 1));
    // Rafters and hip ridges sit under or on a roof that casts the shadow already
    o.onBeforeShadow = () => G.setDrawRange(0, u.std ?? S);
    o.onBeforeRender = () => G.setDrawRange(0, u.n);
  }
  const a = Math.max(0, Math.floor((p - R - p0) / w)), b = Math.min(at.length - 2, Math.floor((p + R - p0) / w)), c = Math.round(q / 4) * 4, ix = G.index;
  if (u.a !== a || u.b !== b || u.c !== c) {
    u.a = a; u.b = b; u.c = c; const from = u.std ?? S; let n = from;
    // first triangle of strip k that lies at v or beyond it
    const find = (k, v) => { let l = (at[k] - S) / 3, h = (at[k + 1] - S) / 3; while (l < h) { const m = l + h >> 1; if (u.side[m] < v) l = m + 1; else h = m; } return S + 3 * l; };
    for (let k = a; k <= b; k++) { const f = find(k, c - R - 2), t = find(k, c + R + 2); if (t > f) { ix.array.set(u.all.subarray(f, t), n); n += t - f; } }
    if (n > from) { ix.addUpdateRange(from, n - from); ix.needsUpdate = true; }
    u.n = n;
  }
  G.setDrawRange(0, u.n);
}
// A village in its plain forms (userData.levels, scripts/bukchon): each cell of houses is drawn whole near the camera and in a plainer form from
// `d` metres on. The chosen forms are copied to the front of the index, the fine parts of nearStrips follow, so it stays one draw. dx, dz as above.
const STEP = 16, WAIT = 400;
let turn = 0; // when a village last changed: one at a time, for the sake of the upload
export function levels(o, dx, dz, now = performance.now()) {
  const G = o.geometry, u = o.userData, { std, far, box } = u.levels, n = std.length - 1;
  if (!u.all) {
    const old = G.index; u.all = old.array.slice(); G.dispose();
    G.setIndex(new old.constructor(u.all.slice(0, u.standardCount), 1));
    o.onBeforeShadow = o.onBeforeRender = () => G.setDrawRange(0, u.n);
    u.n = u.standardCount;
  }
  if (Math.hypot(dx - u.lx, dz - u.lz) < STEP || now - turn < WAIT) return;
  u.lx = dx; u.lz = dz;
  let changed = false; u.form ||= new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    const d = Math.hypot(Math.max(box[c * 4] + dx, 0, -dx - box[c * 4 + 2]), Math.max(box[c * 4 + 1] + dz, 0, -dz - box[c * 4 + 3]));
    let f = 0; while (f < far.length && d > far[f].d) f++;
    if (u.form[c] !== f) { u.form[c] = f; changed = true; }
  }
  if (!changed) return;
  turn = now; const ix = G.index; let m = 0;
  for (let c = 0; c < n; c++) { const { at } = u.form[c] ? far[u.form[c] - 1] : { at: std }; ix.array.set(u.all.subarray(at[c], at[c + 1]), m); m += at[c + 1] - at[c]; }
  ix.addUpdateRange(0, m); ix.needsUpdate = true; u.std = u.n = m; u.a = NaN; // the fine parts are laid behind it again
}
function village(o, dx, dz) {
  const u = o.userData;
  if (u.strips && !u.all) nearStrips(o, dx, dz); // it makes room for the fine parts
  if (u.levels) levels(o, dx, dz);
  if (u.strips) nearStrips(o, dx, dz);
}
// Kept as long as the model stands: only the coordinates that move with the ground (nearly always y alone), and piece numbers in 16 bits.
const axes = (orig, dv) => [dv.x, dv.y, dv.z].map((step, k) => step && [k, step, Float32Array.from({ length: orig.length / 3 }, (_, i) => orig[i * 3 + k])]).filter(Boolean);
const narrow = (cid, count) => count < 65536 ? Uint16Array.from(cid) : cid;

// The box and the ball round a fitted mesh, from its own list of corners
function enclose(THREE, g, row, n) {
  const b = bounds(row, n, 3);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...b.center), b.radius);
}

const PART = 16383; // vertices of a plain loop between two yields of prepareSteps
export function make(THREE) {
  const { min: Mmin, hypot: Mhypot, cos: Mcos, sin: Msin, round: Mround } = Math;
  const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  const polyD = (x, z, P) => { if (inPoly(x, z, P)) return 0; let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Mmin(d, segD(x, z, P[j][0], P[j][1], P[i][0], P[i][1])); return d; };
  // Piece to house: the polygon with the smallest polyD, the lowest index among equals, as a plain scan over all polygons gives.
  //   Bukchon has 1,500 polygons and 30,000 pieces in each of four models; measuring every polygon's box for every piece cost 2 s
  //   on arrival at Jongno. The boxes go into a grid once. A piece looks at the cells round it, ring by ring, until it meets a polygon;
  //   the smallest polyD among those is an upper bound, and since the distance to a polygon's box is never more than its polyD, every
  //   polygon that could do better has a box inside the square of that size (taken a little wider than the bound). Same polyD, same floats.
  function polyFinder(coll) {
    const nb = coll.length, bx0 = new Float64Array(nb), bx1 = new Float64Array(nb), bz0 = new Float64Array(nb), bz1 = new Float64Array(nb);
    let X0 = Infinity, X1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
    coll.forEach((c, b) => { let a = Infinity, A = -Infinity, q = Infinity, Q = -Infinity; for (const [x, z] of c.pts) { if (x < a) a = x; if (x > A) A = x; if (z < q) q = z; if (z > Q) Q = z; } bx0[b] = a; bx1[b] = A; bz0[b] = q; bz1[b] = Q; if (a < X0) X0 = a; if (A > X1) X1 = A; if (q < Z0) Z0 = q; if (Q > Z1) Z1 = Q; });
    const W = X1 - X0, H = Z1 - Z0, cs = Math.max(Math.sqrt(W * H / nb) * 1.5, 1e-3);
    const gx = Mmin(128, Math.max(1, Math.ceil(W / cs))) || 1, gz = Mmin(128, Math.max(1, Math.ceil(H / cs))) || 1, sx = gx / (W || 1), sz = gz / (H || 1);
    const cx_ = x => Mmin(gx - 1, Math.max(0, Math.floor((x - X0) * sx))), cz_ = z => Mmin(gz - 1, Math.max(0, Math.floor((z - Z0) * sz)));
    const start = new Int32Array(gx * gz + 1);
    const each = f => { for (let b = 0; b < nb; b++) { const i1 = cx_(bx1[b]), j0 = cz_(bz0[b]), j1 = cz_(bz1[b]); for (let i = cx_(bx0[b]); i <= i1; i++) for (let j = j0; j <= j1; j++) f(j * gx + i, b); } };
    each(c => { start[c + 1]++; });
    for (let c = 0; c < gx * gz; c++) start[c + 1] += start[c];
    const list = new Int32Array(start[gx * gz]), fill = start.slice(0, gx * gz);
    each((c, b) => { list[fill[c]++] = b; });
    const seen = new Int32Array(nb); let turn = 0, best = 0, bd = Infinity, px = 0, pz = 0;
    const cell = c => { for (let k = start[c]; k < start[c + 1]; k++) {
      const b = list[k]; if (seen[b] === turn) continue; seen[b] = turn;
      const dx = Math.max(bx0[b] - px, 0, px - bx1[b]), dz = Math.max(bz0[b] - pz, 0, pz - bz1[b]); if (!(Math.sqrt(dx * dx + dz * dz) * (1 - 1e-9) - 1e-6 <= bd)) continue; // its box is already farther than the best
      const d = polyD(px, pz, coll[b].pts); if (d < bd || (d === bd && b < best)) { bd = d; best = b; }
    } };
    return (x, z) => {
      if (++turn > 2e9) { seen.fill(0); turn = 1; }
      best = 0; bd = Infinity; px = x; pz = z;
      const ci = cx_(x), cj = cz_(z);
      if (!(ci >= 0 && cj >= 0)) return 0; // no place (NaN): as the plain scan answers
      for (let r = 0, R = Math.max(gx, gz); r < R && bd === Infinity; r++) {
        const i0 = Math.max(0, ci - r), i1 = Mmin(gx - 1, ci + r), j0 = Math.max(0, cj - r), j1 = Mmin(gz - 1, cj + r);
        for (let j = j0; j <= j1; j++) {
          if (j === cj - r || j === cj + r) for (let i = i0; i <= i1; i++) cell(j * gx + i);
          else { if (ci - r >= 0) cell(j * gx + ci - r); if (ci + r < gx) cell(j * gx + ci + r); }
        }
      }
      if (bd === Infinity) return 0;
      const reach = bd * (1 + 1e-6) + 1e-4, i1 = cx_(x + reach), j0 = cz_(z - reach), j1 = cz_(z + reach);
      for (let i = cx_(x - reach); i <= i1; i++) for (let j = j0; j <= j1; j++) cell(j * gx + i);
      return best;
    };
  }
  // e: 히어로 항목({ x, z, ry, scale, coll: [{ pts: [[lx, lz]], h }] }), meshes: nearGroup 자식 메시(행렬 = 그룹 좌표)
  // prepare in steps (a generator yields between meshes, every 256 pieces and every 16,384 vertices of the plain loops: a Bukchon
  // mesh has 170,000 vertices and was 65 to 80 ms in one step), so the landmark manager can spread a hanok village fit
  // over frames (130 to 190 ms in one task at Gyeongju on a fast laptop); prepare runs it to the end, same result
  function prepare(e, meshes) { const it = prepareSteps(e, meshes); let r; while (!(r = it.next()).done); return r.value; }
  function* prepareSteps(e, meshes) {
    if (e.fitProps) return prepareProps(e, meshes);
    const coll = (e.coll || []).filter(c => c && !Array.isArray(c) && c.pts?.length >= 3);
    if (coll.length < 2) return null;
    const nb = coll.length, base = new Float64Array(nb).fill(Infinity), anyLow = new Float64Array(nb).fill(Infinity), V = new THREE.Vector3();
    const parts = [];
    const nearestPoly = polyFinder(coll);
    for (const o of meshes) {
      const g = o.geometry, pa = g?.attributes?.position; if (!pa) continue;
      o.updateMatrix();
      const M = o.matrix, n = pa.count, orig = new Float32Array(n * 3);
      for (let i = 0; i < n; i += PART + 1) { copyRow(pa, i, Mmin(n, i + PART + 1), 3, orig, i * 3); if (i + PART < n) yield; }
      // 그룹 y 1만큼 옮기는 메시 좌표 방향(M 선형부 역)
      const L = new THREE.Matrix3().setFromMatrix4(M).invert(), dv = new THREE.Vector3(0, 1, 0).applyMatrix3(L);
      // 그룹 좌표 꼭짓점(Float64: 그려지는 꼭짓점과 같은 값). 기단 옆면이 coll 다각형 변 위에 놓이는 집(하회 2 집 26)은 Float32 반올림이면 '다각형 안'
      // 판정이 그려지는 꼭짓점과 갈려 바닥이 2.5 m 떴음(GLB 양자화 격자가 바뀌며 드러남)
      const gp = new Float64Array(n * 3);
      for (let i = 0; i < n; i++) { V.fromArray(orig, i * 3).applyMatrix4(M); gp[i * 3] = V.x; gp[i * 3 + 1] = V.y; gp[i * 3 + 2] = V.z; if ((i & PART) === PART) yield; }
      // 삼각형 이음 조각(union-find)
      const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
      const root = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
      const idx = g.index, order = orderOf(idx), cornerOf = t => order ? order[t] : idx.getX(t);
      if (idx) for (let t = 0, k = 0; t + 2 < idx.count; t += 3) { const a = root(cornerOf(t)), b = root(cornerOf(t + 1)), c = root(cornerOf(t + 2)); par[b] = a; par[root(c)] = a; if ((++k & PART) === 0) yield; }
      else for (let t = 0; t + 2 < n; t += 3) { par[t + 1] = t; par[t + 2] = t; }
      const cid = new Int32Array(n), sums = new Map();
      for (let i = 0; i < n; i++) { const r = root(i); let s = sums.get(r); if (!s) sums.set(r, s = [0, 0, 0, sums.size]); s[0] += gp[i * 3]; s[1] += gp[i * 3 + 2]; s[2]++; cid[i] = s[3]; if ((i & PART) === PART) yield; }
      // 조각 → 집: 가운데가 든 다각형, 아니면 가장 가까운 다각형
      const own = new Int32Array(sums.size);
      let np = 0;
      for (const [, s] of sums) { own[s[3]] = nearestPoly(s[0] / s[2], s[1] / s[2]); if ((++np & 255) === 0) yield; }
      for (let i = 0; i < n; i++) { const b = own[cid[i]], y = gp[i * 3 + 1]; if (y < anyLow[b]) anyLow[b] = y; if (y < base[b] && inPoly(gp[i * 3], gp[i * 3 + 2], coll[b].pts)) base[b] = y; if ((i & PART) === PART) yield; }
      const arr = new Float32Array(orig);
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      yield;
      parts.push({ g, arr, dv, axes: axes(orig, dv), own, cid: narrow(cid, sums.size), n, ...(e.fitTilt ? { gxz: Float32Array.from({ length: n * 2 }, (_, k) => gp[(k >> 1) * 3 + (k & 1 ? 2 : 0)]) } : {}) });
    }
    for (let b = 0; b < nb; b++) if (base[b] === Infinity) base[b] = anyLow[b];
    if (e.fitTilt) {
      const cen = coll.map(c => [c.pts.reduce((a, q) => a + q[0], 0) / c.pts.length, c.pts.reduce((a, q) => a + q[1], 0) / c.pts.length]);
      return { coll, base, parts, delta: new Float64Array(nb), sig: NaN, conform: conformTilt, cen, D: fitPlane(cen.map(([x, z], b) => [x, z, base[b]])) };
    }
    const fine = meshes.filter(o => o.userData?.strips || o.userData?.levels);
    return { coll, base, parts, delta: new Float64Array(nb), sig: NaN, conform, strips: fine.length ? (dx, dz) => fine.forEach(o => village(o, dx, dz)) : null };
  }
  // [gpu-a shots-1213-z 1] 거리 소품 히어로(meta fitProps: 전주 한옥마을 jeonju-hanok-street, 화분,등,의자 395개가 ±400 m에 흩어진 GLB)
  //   이 GLB도 소품마다 만든 쪽 지형 높이에 올라가 있는데 모델 전체를 가운데 한 높이에 둬서 소품 바닥이 지형 위 −6 ~ +22 m(화분 35.817676,127.150383은 10 m 위)
  //   방법: 면 조각(삼각형 이음)을 xz,y 상자가 PGAP m 안에서 겹치면 한 소품으로 묶고(메시 둘에 걸친 등 기둥도 하나), 소품 = 상자 네 꼭짓점,가운데 heightAt 최저 − PSINK에 바닥
  //   상자 충돌(coll [x0, x1, z0, z1, h])은 가운데가 든(없으면 가장 가까운) 소품과 같이 윗면을 옮김. 나머지는 집 맞춤과 같은 conform
  function prepareProps(e, meshes) {
    const P = [], V = new THREE.Vector3(), parts = [];
    for (const o of meshes) {
      const g = o.geometry, pa = g?.attributes?.position; if (!pa) continue;
      o.updateMatrix();
      const M = o.matrix, n = pa.count, orig = new Float32Array(n * 3);
      copyRow(pa, 0, n, 3, orig);
      const L = new THREE.Matrix3().setFromMatrix4(M).invert(), dv = new THREE.Vector3(0, 1, 0).applyMatrix3(L);
      const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
      const root = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
      const idx = g.index, order = orderOf(idx), cornerOf = t => order ? order[t] : idx.getX(t);
      if (idx) for (let t = 0; t + 2 < idx.count; t += 3) { const a = root(cornerOf(t)), b = root(cornerOf(t + 1)), c = root(cornerOf(t + 2)); par[b] = a; par[root(c)] = a; }
      else for (let t = 0; t + 2 < n; t += 3) { par[t + 1] = t; par[t + 2] = t; }
      const cid = new Int32Array(n), map = new Map();
      for (let i = 0; i < n; i++) {
        V.fromArray(orig, i * 3).applyMatrix4(M);
        const r = root(i); let k = map.get(r);
        if (k === undefined) { map.set(r, k = P.length); P.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); }
        const b = P[k]; cid[i] = k;
        if (V.x < b[0]) b[0] = V.x; if (V.y < b[1]) b[1] = V.y; if (V.z < b[2]) b[2] = V.z; if (V.x > b[3]) b[3] = V.x; if (V.y > b[4]) b[4] = V.y; if (V.z > b[5]) b[5] = V.z;
      }
      const arr = new Float32Array(orig);
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      parts.push({ g, arr, dv, axes: axes(orig, dv), cid, n });
    }
    if (P.length < 2) return null;
    // 조각 묶기(2 m 격자)
    const N = P.length, par = new Int32Array(N); for (let i = 0; i < N; i++) par[i] = i;
    const root = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const grid = new Map(), E = PGAP, C = 2, fl = Math.floor;
    for (let i = 0; i < N; i++) {
      const p = P[i];
      for (let a = fl((p[0] - E) / C); a <= fl((p[3] + E) / C); a++) for (let b = fl((p[2] - E) / C); b <= fl((p[5] + E) / C); b++) {
        const k = a * 131071 + b; let Lc = grid.get(k); if (!Lc) grid.set(k, Lc = []);
        for (const j of Lc) { const q = P[j]; if (p[0] - E <= q[3] && q[0] - E <= p[3] && p[2] - E <= q[5] && q[2] - E <= p[5] && p[1] - E <= q[4] && q[1] - E <= p[4]) par[root(i)] = root(j); }
        Lc.push(i);
      }
    }
    const objOf = new Int32Array(N), oi = new Map(), B = [];
    for (let i = 0; i < N; i++) { const r = root(i); let k = oi.get(r); if (k === undefined) { oi.set(r, k = B.length); B.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); } objOf[i] = k; const b = B[k], p = P[i]; for (let c = 0; c < 3; c++) { if (p[c] < b[c]) b[c] = p[c]; if (p[c + 3] > b[c + 3]) b[c + 3] = p[c + 3]; } }
    const coll = B.map(b => ({ pts: [[b[0], b[2]], [b[3], b[2]], [b[3], b[5]], [b[0], b[5]]] }));
    const base = Float64Array.from(B, b => b[1] + (PSINK - SINK) / (e.scale || 1));
    for (const p of parts) { p.own = objOf; p.cid = narrow(p.cid, N); }
    // 상자 충돌 → 소품
    const boxOwn = (e.coll || []).map(c => {
      if (!Array.isArray(c)) return -1;
      const cx = (c[0] + c[1]) / 2, cz = (c[2] + c[3]) / 2; let best = -1, bd = Infinity;
      B.forEach((b, k) => { const d = Mhypot(Math.max(b[0] - cx, 0, cx - b[3]), Math.max(b[2] - cz, 0, cz - b[5])); if (d < bd) { bd = d; best = k; } });
      return bd <= PBOX ? best : -1;
    });
    return { coll, base, parts, delta: new Float64Array(B.length), sig: NaN, conform, boxOwn, props: B.length };
  }
  // 평면 y = P0 + P1 x + P2 z, 최소제곱(3 × 3 크라메르), 남은 오차 2시그마(최소 0.5 m) 밖 점은 빼고 다시(6번)
  function fitPlane(pts) {
    let use = pts.map(() => true), P = [0, 0, 0];
    for (let it = 0; it < 6; it++) {
      const S = [0, 0, 0, 0, 0, 0, 0, 0, 0], r = [0, 0, 0];
      pts.forEach(([x, z, y], k) => { if (!use[k]) return; const v = [1, x, z]; for (let a = 0; a < 3; a++) { r[a] += v[a] * y; for (let b = 0; b < 3; b++) S[a * 3 + b] += v[a] * v[b]; } });
      const det = m => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]), d0 = det(S);
      if (Math.abs(d0) < 1e-9) { const n = use.filter(Boolean).length || 1; P = [pts.reduce((a, q, k) => a + (use[k] ? q[2] : 0), 0) / n, 0, 0]; break; }
      P = [0, 1, 2].map(c => det(S.map((v, i) => (i % 3 === c ? r[(i / 3) | 0] : v))) / d0);
      const res = pts.map(([x, z, y]) => y - (P[0] + P[1] * x + P[2] * z)), n = use.filter(Boolean).length, sd = Math.sqrt(res.reduce((a, v, k) => a + (use[k] ? v * v : 0), 0) / n);
      const nu = res.map(v => Math.abs(v) <= Math.max(0.5, 2 * sd));
      if (nu.filter(Boolean).length < 3 || nu.every((u, k) => u === use[k])) break;
      use = nu;
    }
    return P;
  }
  // fitTilt 맞춤(F = prepare 결과): 꼭짓점마다 평면 차만큼. delta[b] = 다각형 가운데의 옮긴 양(그룹 단위, 충돌 윗면과 시험용)
  function conformTilt(e, heightAt, gy, fps, baseY) {
    const F = this, s = e.scale || 1, nb = F.coll.length, g = new Float64Array(nb);
    let sig = gy * 7.1;
    for (let b = 0; b < nb; b++) { g[b] = lowGround(e, F.coll[b], heightAt); sig += Mround(g[b] * 20) * (b + 1); }
    if (sig === F.sig) return false;
    F.sig = sig;
    const Rp = fitPlane(F.cen.map(([x, z], b) => [x, z, g[b]])), D = F.D;
    const d = (x, z) => (Rp[0] + Rp[1] * x + Rp[2] * z - SINK - gy) / s - (D[0] + D[1] * x + D[2] * z);
    F.R = Rp;
    for (let b = 0; b < nb; b++) F.delta[b] = d(F.cen[b][0], F.cen[b][1]);
    for (const p of F.parts) {
      const { arr, axes, n, gxz } = p;
      for (let i = 0; i < n; i++) { const dd = d(gxz[i * 2], gxz[i * 2 + 1]); for (const [k, step, from] of axes) arr[i * 3 + k] = from[i] + step * dd; }
      const pa = p.g.attributes.position; pa.needsUpdate = true;
      enclose(THREE, p.g, arr, n);
    }
    if (fps) F.coll.forEach((c, b) => { const fp = fps[e.coll.indexOf(c)]; if (fp) fp.top = baseY + (c.h ?? e.h) + F.delta[b] * s; });
    return true;
  }
  // 집 다각형 세계 좌표 표본(꼭짓점 + 가운데)의 heightAt 최저
  function lowGround(e, c, heightAt) {
    const ry = e.ry || 0, cs = Mcos(ry), sn = Msin(ry), s = e.scale || 1;
    let lo = Infinity, cx = 0, cz = 0;
    for (const [lx, lz] of c.pts) { cx += lx; cz += lz; lo = Mmin(lo, heightAt(e.x + (lx * cs + lz * sn) * s, e.z + (-lx * sn + lz * cs) * s)); }
    cx /= c.pts.length; cz /= c.pts.length;
    return Mmin(lo, heightAt(e.x + (cx * cs + cz * sn) * s, e.z + (-cx * sn + cz * cs) * s));
  }
  // F = prepare 결과, gy = 그룹 y(nearGroup.position.y), fps = 항목 충돌 상자(coll 순서), baseY = 충돌 기준(e.y). 다시 쓰면 true
  function conform(e, heightAt, gy, fps, baseY) {
    const F = this, s = e.scale || 1, nb = F.coll.length, g = new Float64Array(nb);
    let sig = gy * 7.1;
    for (let b = 0; b < nb; b++) { g[b] = lowGround(e, F.coll[b], heightAt); sig += Mround(g[b] * 20) * (b + 1); }
    if (sig === F.sig) return false;
    F.sig = sig;
    for (let b = 0; b < nb; b++) F.delta[b] = (g[b] - SINK - gy) / s - F.base[b];
    for (const p of F.parts) {
      const { arr, axes, own, cid, n } = p;
      for (let i = 0; i < n; i++) { const d = F.delta[own[cid[i]]]; for (const [k, step, from] of axes) arr[i * 3 + k] = from[i] + step * d; }
      const pa = p.g.attributes.position; pa.needsUpdate = true;
      enclose(THREE, p.g, arr, n);
    }
    if (fps && F.boxOwn) F.boxOwn.forEach((b, k) => { const fp = fps[k]; if (fp && b >= 0) fp.top = baseY + (e.coll[k][4] ?? e.h) + F.delta[b] * s; });
    else if (fps) F.coll.forEach((c, b) => { const fp = fps[e.coll.indexOf(c)]; if (fp) fp.top = baseY + (c.h ?? e.h) + F.delta[b] * s; });
    return true;
  }
  return { prepare, prepareSteps, lowGround, fitPlane, polyFinder };
}
