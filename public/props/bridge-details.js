// 지방 강 다리 상판 세부: 콘크리트 난간(워커 0.36 × 0.98m) 위 강철 손스침과 상판 가로등(밤 머리 발광 + 상판 빛 웅덩이). 절차적 추정(실측 아님: 다리별 난간,등 모양 자료 없음)
// 대상: 이 청크 roadSegs 중 워커가 들어 올린 상판(bridge && ys: 워커 elevList와 같은 조건, ys = 상판 세계 높이, traffic도 그대로 씀), 등급 1 ~ 5
//   고속도로(등급 0)는 워커가 3.05m 방음벽을 세우므로 뺌. 교각,코핑(높이 1.5m),받침은 이미 워커 구조물 모듈(public/structs/road-structs.js piers)이 그림: 바꾸지 않음
// 틈: 워커 난간 openFn처럼 다른 상판(bridge && ys) 중심선이 그 반폭 + 0.25 안이고 높이 차 < 3.4m인 가장자리 점은 뺌(합류,분기 자리에 난간 없음)
// 손스침: 가장자리 안쪽 0.18m(난간 윗면 가운데), 난간 위 0.45m 윗대(0.06), 0.22m 가운데대(0.04), 점마다 기둥(0.05). 점 사이 기울기(p)대로 기울임
// 가로등: 등급 ≤ 3 = 난간 위 10m 기둥 + 안쪽 2.2m 팔 + 머리, 30m마다 양쪽(한쪽은 15m 어긋남). 등급 4 ~ 5 = 6m 기둥 + 1m 팔, 24m마다 한쪽(+)
//   상판 양 끝 6m 안, 틈 자리(±1m)는 뺌. 머리 항목 lh = 1(밤 층), 웅덩이 = 상판 위(가로 폭에 맞게 줄임, 앞뒤 높이 차 0.3m 넘으면 없음)
// 메시: 단위 상자 bridge-details 1개(DC +1) + 밤에만 머리 bridge-lamp-heads, 웅덩이 bridge-light-pools(길 가로등 웅덩이 재질 같이 씀). 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// [gpu-a shots-1214-a 광안리 1] 바다 현수교 히어로(광안대교, public/props/sea-bridges.js)도 이 층이 같이 그림(번들 그대로)
import { cullBoxes } from '../props-ext/view-cull.js';
import { make as makeSeaBridges } from './sea-bridges.js';
export function make(L) {
  const { THREE, createStreetProps, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, max: Mmax, min: Mmin, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const STEEL = lin([0.56, 0.6, 0.62]), POLE = lin([0.5, 0.52, 0.55]), HEAD = lin([0.96, 0.93, 0.82]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const MAX = 16000, LMAX = 800, LED = [1, 0.82, 0.64], GLOW = 9, PX = 8, PZ = 6, IN = 0.18, PAR = 0.98;
  const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, t = l2 ? Mmax(0, Mmin(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0; return [Mhypot(x - s[0] - dx * t, z - s[1] - dz * t), s[4] + (s[5] - s[4]) * t]; };
  // 다른 상판 조각 [ax, az, bx, bz, ya, yb, 반폭, 길, x0, x1, z0, z1]
  const elevSegs = roads => {
    const out = [];
    for (const r of roads) if (r.bridge && r.ys && (r.f & 193) !== 65 && r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], m = r.w / 2 + 0.3;
      out.push([ax, az, bx, bz, r.ys[i - 1], r.ys[i], r.w / 2, r, Mmin(ax, bx) - m, Mmax(ax, bx) + m, Mmin(az, bz) - m, Mmax(az, bz) + m]);
    }
    return out;
  };
  const openAt = (E, r, x, z, y) => E.some(s => s[7] !== r && x >= s[8] && x <= s[9] && z >= s[10] && z <= s[11] && (([d, sy]) => d < s[6] + 0.25 && Mabs(sy - y) < 3.4)(segD(x, z, s)));
  // 반환 [{ x, y(가운데), z, yaw, p(기울기), s, col, di(own 안 상판 번호), lh, pool }], 기록 placeSteps.last = { decks, rails, posts, lamps, pools, gaps }
  function* placeSteps({ own, roads }) {
    const out = [], stat = { decks: 0, rails: 0, posts: 0, lamps: 0, pools: 0, gaps: 0 }, E = elevSegs(roads || own || []);
    let di = -1;
    const box = (x, y, z, yaw, s, col, p = 0, extra) => out.push({ x, y, z, yaw, p, s, col, di, ...extra });
    for (const [ri, r] of (own || []).entries()) {
      di = ri;
      if (!r.bridge || !r.ys || (r.f & 193) === 65 || !(r.c >= 1 && r.c <= 5) || !(r.pts?.length > 1)) continue;
      yield;
      stat.decks++;
      const P = r.pts, Y = r.ys, n = P.length, hw = r.w / 2, eo = hw - IN, dist = [0];
      for (let i = 1; i < n; i++) dist.push(dist[i - 1] + Mhypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const tot = dist[n - 1];
      // 점마다 방향(앞뒤 점), 수직 n
      const nrm = P.map((_, i) => { const a = P[Mmax(0, i - 1)], b = P[Mmin(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Mhypot(dx, dz) || 1; return [dx / l, dz / l]; });
      const edge = (i, s) => [P[i][0] - nrm[i][1] * s * eo, P[i][1] + nrm[i][0] * s * eo];
      for (const s of [1, -1]) {
        const ok = P.map((_, i) => { const o = !openAt(E, r, ...edge(i, s), Y[i]); if (!o) stat.gaps++; return o; });
        for (let i = 0; i < n; i++) {
          if (!ok[i]) continue;
          const [ex, ez] = edge(i, s), yaw = Matan2(-nrm[i][1], nrm[i][0]);
          box(ex, Y[i] + PAR + 0.225, ez, yaw, [0.05, 0.45, 0.05], STEEL); stat.posts++;
          if (i + 1 >= n || !ok[i + 1]) continue;
          const [fx, fz] = edge(i + 1, s), dx = fx - ex, dz = fz - ez, L = Mhypot(dx, dz);
          if (L < 0.05) continue;
          const dy = Y[i + 1] - Y[i], p = Matan2(dy, L), sy = Matan2(-dz, dx), len = Mhypot(L, dy) + 0.04, mx = (ex + fx) / 2, mz = (ez + fz) / 2, my = (Y[i] + Y[i + 1]) / 2;
          box(mx, my + PAR + 0.45, mz, sy, [len, 0.06, 0.06], STEEL, p);
          box(mx, my + PAR + 0.22, mz, sy, [len, 0.04, 0.04], STEEL, p);
          stat.rails++;
        }
        // 가로등
        const big = r.c <= 3, SP = big ? 30 : 24, PH = big ? 10 : 6, ARM = big ? 2.2 : 1;
        if (!big && s < 0) continue;
        const at = d => { let i = 1; while (i < n - 1 && dist[i] < d) i++; const t = (d - dist[i - 1]) / ((dist[i] - dist[i - 1]) || 1); return { i: i - 1, x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, y: Y[i - 1] + (Y[i] - Y[i - 1]) * t }; };
        for (let d = (big && s < 0 ? SP / 2 : SP); d <= tot - 6; d += SP) {
          if (d < 6) continue;
          const a = at(d), A = P[a.i], B = P[a.i + 1], sl = Mhypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / sl, uz = (B[1] - A[1]) / sl, nx = -uz * s, nz = ux * s;
          const near = [a.i, a.i + 1].filter(k => k < n);
          if (!near.every(k => ok[k])) continue;
          const bx = a.x + nx * eo, bz = a.z + nz * eo, top = a.y + PAR + PH, yaw = Matan2(-uz, ux);
          box(bx, a.y + PAR + PH / 2, bz, yaw, [0.22, PH, 0.22], POLE);
          box(a.x + nx * (eo - ARM / 2), top - 0.1, a.z + nz * (eo - ARM / 2), yaw, [0.12, 0.12, ARM], POLE);
          const hx = a.x + nx * (eo - ARM), hz = a.z + nz * (eo - ARM);
          // 웅덩이: 상판 가로 폭 안(가운데 쪽으로 당김), 앞뒤 ±PX,k 높이 차 0.3m 넘으면 없음
          const k = Mmin(1, r.w * 0.95 / (2 * PZ)), po = Mmax(0, hw - PZ * k), ya = at(Mmax(0, d - PX * k)).y, yb = at(Mmin(tot, d + PX * k)).y;
          const pool = Mabs(yb - ya) <= 0.3 && Mabs(Mmax(ya, yb) - a.y) <= 0.3 ? { x: a.x + nx * po, y: Mmax(ya, yb, a.y) + 0.12, z: a.z + nz * po, yaw, k } : null;
          box(hx, top - 0.25, hz, yaw, [big ? 0.7 : 0.45, 0.18, big ? 0.35 : 0.28], HEAD, 0, { lh: 1, pool });
          stat.lamps++; if (pool) stat.pools++;
        }
      }
    }
    placeSteps.last = stat;
    return out;
  }
  // 밤 층: promenades.js와 같은 머리 발광 + 길 가로등 웅덩이 재질
  const nightLayer = o => {
    const { scene } = o;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...HEAD), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const hg = new THREE.BoxGeometry(1, 1, 1);
    const heads = new THREE.InstancedMesh(hg, hm, LMAX);
    heads.name = 'bridge-lamp-heads'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, lit = [], dirty = false;
    const glow = () => src?.material?.uniforms?.uGlow?.value || 0;
    const fill = () => {
      heads.count = 0;
      for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y - 0.02, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(it.s[0] * 0.9, 0.16, it.s[2] * 0.9))); }
      heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere();
      if (pools) {
        pools.count = 0;
        for (const it of lit) { const p = it.pool; if (p && pools.count < LMAX) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(PX * p.k, 1, PZ * p.k))); }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
      }
      dirty = false;
    };
    return {
      heads, get pools() { return pools; },
      set(placed) { lit = placed.filter(it => it.lh); dirty = true; },
      update() {
        if (!src) {
          src = scene.getObjectByName?.('streetlight-pools') || null;
          if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'bridge-light-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
        }
        const gl = glow();
        if (dirty && gl > 0.01) fill();
        hm.emissiveIntensity = GLOW * gl;
        heads.visible = heads.count > 0 && gl > 0.01;
        if (pools) pools.visible = pools.count > 0 && gl > 0.01;
      },
      dispose() { scene.remove(heads); hg.dispose(); hm.dispose(); if (pools) { scene.remove(pools); pools.dispose?.(); } pg.dispose(); },
    };
  };
  const create = o => {
    const sea = makeSeaBridges(L).create(o), night = nightLayer(o), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), c = new THREE.Color();
    let view;
    const inner = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: MAX, radius: [600, 360], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
      // 기울기 p: 길 방향(로컬 x)을 위로(먼저 로컬 z축으로 p, 그다음 y축 yaw: q = yaw × p). L.THREE에 Euler 없음
      write: (it, i, mesh) => { mesh.setMatrixAt(i, m4.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(AY, it.yaw).multiply(qp.setFromAxisAngle(AZ, it.p || 0)), sc.set(...it.s))); mesh.setColorAt(i, c.setRGB(...it.col)); },
      onRebuild: placed => { view?.changed(); night.set(placed); },
    });
    inner.mesh.name = 'bridge-details';
    return {
      get items() { return inner.items; }, get busy() { return inner.busy; }, get mesh() { return inner.mesh; }, get night() { return night; }, get sea() { return sea; },
      update(t, p) {
        inner.update(t, p);
        // warm() removes its own draw hook on first use. Install ours afterwards.
        if (!view && inner.mesh.frustumCulled) view = cullBoxes(o.scene, inner.mesh);
        night.update(); sea.update(p);
      },
      dispose() { view?.dispose(); inner.dispose(); night.dispose(); sea.dispose(); },
    };
  };
  return { elevSegs, placeSteps, place: o => run(placeSteps(o)), create };
}
