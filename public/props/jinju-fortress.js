// [BLDG-D] 진주성(진주 남강 북쪽 언덕 성곽, gpu-a shots-1214-n 진주 1,2: 35.1890,128.0790 성벽,촉석루,성문 하나 없이 잔디 공원뿐, 35.1885,128.0805 성 남쪽이 강물)
//   절차적 추정(실측 아님): 성곽 고리,성문,누각 자리,크기는 모두 추정. 남쪽 성벽 선은 런타임 지형 물 칸(남강) 가장자리 안쪽을 따라 둠(물 칸 자료 = 강, 성벽이 강가에서 솟음)
//   성벽: 고리 변을 4 m 이하 조각, 조각마다 돌 벽(두께 WALL_T, 바깥 면 땅 − SINK ~ 높은 쪽 지반 + WALL_H) + 윗면 덮개돌 + 바깥 쪽 여장(1.1 m 판, 2.6 m마다 2.0 m, 틈 0.6 m)
//     생략: 조각 가운데가 워커 건물 안이거나 차도(등급 ≤ 5) 반폭 + 0.5 m 안(길이 성을 지나는 곳 = 열린 문 자리)
//   공북문과 촉석문: 돌 홍예의 단면을 계단형으로 근사. 양쪽에서 들여다볼 수 있는 통로와 그 위의 열린 문루.
//   https://www.yudeung.com/tourism/jinjuseong (성벽과 아치형 성문). 통로 너비, 높이와 문루 비례는 추정.
//   촉석루 5 x 4칸 https://encykorea.aks.ac.kr/Article/E0057087, 서장대 3 x 2칸 https://www.yna.co.kr/view/AKR20170616054000805
// 밤: 처마 밑 등 머리 = 밤 층(Lambert 발광 = GLOW × 길 가로등 streetlight-pools uGlow, heritage-sites와 같은 값). 메시 jinju-fortress(DC +1, 충돌), 밤 jinju-fortress-lamps(+1)
// 번들 밖 모듈(public/props, totalJS 밖): public/props/river-parks.js create가 같이 만듦(번들 그대로). 지방 청크(manifest에 없는 청크)만
import { cullBoxes } from '../props-ext/view-cull.js';

export const FORTS = [{
  id: 'jinjuseong',
  // 성곽 고리(위도, 경도) 시계 방향, 북서 → 북 → 동 → 남(강가) → 서. 북쪽 변은 지금 공원(잔디 덮개) 북쪽 끝 안쪽(그 밖은 시가지 길,건물). 남쪽 점은 런타임 물 칸(남강) 가장자리에서 약 12 m 안쪽(경도 0.0005마다 물 칸 시작 위도를 보고 둠)
  ring: [[35.1897, 128.0757], [35.1902, 128.0770], [35.1903, 128.0790], [35.1903, 128.0810], [35.1900, 128.0820], [35.18935, 128.0827], [35.18908, 128.0814],
    [35.18885, 128.0803], [35.18838, 128.0790], [35.1879, 128.0776], [35.1884, 128.0760]],
  gates: [['gongbuk', 35.1903, 128.0800], ['chokseok', 35.1895, 128.0833]],
  // [id, 위도, 경도, 길이, 폭, 기단 높이]: 긴 변은 가장 가까운 성벽 변과 나란히
  pavilions: [['chokseokru', 35.18944, 128.08181, 17, 11, 1.2], ['seojangdae', 35.18930, 128.07650, 9, 7, 0.8], ['bukjangdae', 35.18990, 128.07790, 9, 7, 0.8]],
}];
export const WALL_H = 5.5, WALL_T = 2.4, SINK = 1.5, PIECE = 4, CREN = 2.6, CREN_W = 2.0, CREN_H = 1.1, GATE_L = 14, GATE_W = 9, GATE_TALL = 1, GLOW = 6;
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, round: Mround, ceil: Mceil } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const WALLC = lin([0.6, 0.58, 0.53]), CAP = lin([0.42, 0.41, 0.39]), STONE = lin([0.66, 0.64, 0.6]), RED = lin([0.56, 0.18, 0.13]), TIMBER = lin([0.5, 0.33, 0.2]),
    DAN = lin([0.2, 0.44, 0.38]), GIWA = lin([0.196, 0.212, 0.235]), LAMPC = lin([0.92, 0.88, 0.78]), LED = [1, 0.72, 0.45];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 위도,경도 → 세계 (manifest origin)
  const fortsOf = (O, F = FORTS) => F.map(f => {
    const xz = ([la, lo]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
    const R = f.ring.map(xz);
    let a2 = 0; for (let i = 0; i < R.length; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % R.length]; a2 += ax * bz - bx * az; }
    const edges = R.map((p, i) => { const q = R[(i + 1) % R.length], l = Mhypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, sg = a2 > 0 ? 1 : -1; return { ax: p[0], az: p[1], bx: q[0], bz: q[1], l, ux, uz, nx: uz * sg, nz: -ux * sg }; });
    const near = (x, z) => { let best = null, bd = Infinity; for (const e of edges) { const t = Mmax(0, Mmin(e.l, (x - e.ax) * e.ux + (z - e.az) * e.uz)), d = Mhypot(e.ax + e.ux * t - x, e.az + e.uz * t - z); if (d < bd) { bd = d; best = { e, t, d }; } } return best; };
    const gates = f.gates.map(([id, la, lo]) => { const [x, z] = xz([la, lo]), n = near(x, z); return { id, x: n.e.ax + n.e.ux * n.t, z: n.e.az + n.e.uz * n.t, e: n.e }; });
    const pavs = f.pavilions.map(([id, la, lo, Lg, W, pl]) => { const [x, z] = xz([la, lo]), n = near(x, z); return { id, x, z, Lg, W, pl, ux: n.e.ux, uz: n.e.uz }; });
    return { id: f.id, ring: R.flat(), edges, gates, pavs };
  });
  // 누각(heritage-sites pavilionSteps 복제, 바닥 높이 D를 받음): 가운데 (cx, cz), 축 u, 길이 Lg, 폭 W → out
  const pavilion = (out, st, cx, cz, ux, uz, Lg, W, D, gate = false) => {
    const yaw = Matan2(-uz, ux), nx = -uz, nz = ux;
    const box = (lx, y, lz, s, col, lh) => { const x = cx + ux * lx + nx * lz, z = cz + uz * lx + nz * lz; out.push(lh ? { x, y, z, yaw, s, col, lh: 1 } : { x, y, z, yaw, s, col }); };
    const bays = Lg === 17 ? 5 : 3, depth = Lg === 17 ? 4 : 2;
    const floor = D + (gate ? 0.24 : Lg === 17 ? 4.4 : 2.4);
    const post = (x, z) => {
      if (!gate) {
        const h = floor - D - 0.2;
        box(x, D + h / 2, z, [0.46, h, 0.46], Lg === 17 ? STONE : RED);
        st.columns++;
      }
      box(x, floor + 1.85, z, [0.38, 3.3, 0.38], RED);
      st.columns++;
    };
    for (const side of [-1, 1]) {
      for (let i = 0; i <= bays; i++) post((Lg - 1) * (i / bays - 0.5), side * (W - 1) / 2);
      for (let i = 1; i < depth; i++) post(side * (Lg - 1) / 2, (W - 1) * (i / depth - 0.5));
      box(0, floor + 1, side * (W - 1) / 2, [Lg, 0.14, 0.18], TIMBER);
      box(side * (Lg - 1) / 2, floor + 1, 0, [0.18, 0.14, W], TIMBER);
    }
    box(0, floor, 0, [Lg + 0.6, 0.45, W + 0.6], TIMBER);
    const roof = floor + 3.7;
    box(0, roof, 0, [Lg + 0.4, 0.5, W + 0.4], DAN);
    box(0, roof + 0.45, 0, [Lg + 4.4, 0.3, W + 4.4], GIWA); box(0, roof + 1, 0, [Lg + 2.4, 0.9, W + 2.4], GIWA);
    box(0, roof + 1.8, 0, [Lg - 2, 0.9, Mmax(1, W - 3)], GIWA); box(0, roof + 2.5, 0, [Mmax(1, Lg - 5), 0.7, Mmax(0.8, W - 6.5)], GIWA); box(0, roof + 3, 0, [Mmax(1, Lg - 6), 0.5, 0.7], GIWA);
    for (const s of [-1, 1]) {
      for (let lx = -Lg / 2; lx <= Lg / 2 + 1e-6; lx += Lg / Mround(Lg / 3)) { box(lx, roof + 0.15, s * (W / 2 + 1.4), [0.8, 0.14, 0.14], LAMPC, 1); st.lamps++; }
      for (let lz = -W / 2 + W / Mround(W / 3); lz < W / 2 - 1e-6; lz += W / Mround(W / 3)) { box(s * (Lg / 2 + 1.4), roof + 0.15, lz, [0.14, 0.14, 0.8], LAMPC, 1); st.lamps++; }
    }
    st.pavilions++;
  };
  // 한 청크 → [{ x, y, z, yaw, s, col, lh? }], 기록 placeSteps.last = { pieces, skipped, crenels, gates, pavilions, columns, lamps, segs: [{ x, z, nx, nz, g, top, out }] }
  function* placeSteps({ tx, tz, bAt, rd, H, forts }) {
    const out = [], st = { pieces: 0, skipped: 0, crenels: 0, gates: 0, pavilions: 0, columns: 0, lamps: 0, segs: [] };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const own = (x, z) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
    for (const F of forts) {
      const nearGate = (x, z) => F.gates.some(g => Mhypot(g.x - x, g.z - z) < GATE_L / 2 + 0.5);
      for (const e of F.edges) {
        const n = Mceil(e.l / PIECE), len = e.l / n, yaw = Matan2(-e.uz, e.ux);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) * len, x = e.ax + e.ux * t, z = e.az + e.uz * t;
          if (!own(x, z)) continue;
          if (i % 16 === 0) yield;
          if (nearGate(x, z)) continue;
          if (inB(x, z) || rd(x, z, 0.5, 5)) { st.skipped++; continue; }
          // 바닥 = 조각 네 모서리 + 바깥 면 최저, 위 = 안팎 최고 + WALL_H
          let lo = Infinity, hi = -Infinity;
          for (const a of [-len / 2, 0, len / 2]) for (const d of [-WALL_T / 2 - 0.5, WALL_T / 2 + 0.5]) { const h = H(x + e.ux * a + e.nx * d, z + e.uz * a + e.nz * d); lo = Mmin(lo, h); hi = Mmax(hi, h); }
          const top = hi + WALL_H, bot = lo - SINK;
          out.push({ x, y: (top + bot) / 2, z, yaw, s: [len + 0.05, top - bot, WALL_T], col: WALLC });
          out.push({ x, y: top + 0.075, z, yaw, s: [len + 0.05, 0.15, WALL_T + 0.1], col: CAP });
          st.pieces++; st.segs.push({ x, z, nx: e.nx, nz: e.nz, g: lo, top, out: H(x + e.nx * (WALL_T / 2 + 0.5), z + e.nz * (WALL_T / 2 + 0.5)) });
          // 여장: 조각 안 호 길이 기준 2.6 m 격자(조각,청크와 무관한 자리)
          for (let s0 = Mceil((t - len / 2) / CREN) * CREN; s0 < t + len / 2 - 1e-6; s0 += CREN) {
            const cx = e.ax + e.ux * (s0 + CREN / 2), cz = e.az + e.uz * (s0 + CREN / 2), d = WALL_T / 2 - 0.25;
            if (Mhypot(cx - x, cz - z) > len / 2 + CREN / 2) continue;
            out.push({ x: cx + e.nx * d, y: top + 0.15 + CREN_H / 2, z: cz + e.nz * d, yaw, s: [CREN_W, CREN_H, 0.5], col: WALLC });
            st.crenels++;
          }
        }
      }
      // Both arch spring lines clear the highest sampled ground.
      for (const g of F.gates) {
        if (!own(g.x, g.z)) continue;
        yield;
        const { e } = g, yaw = Matan2(-e.uz, e.ux);
        let lo = Infinity, hi = -Infinity;
        for (const a of [-GATE_L / 2, 0, GATE_L / 2]) for (const d of [-GATE_W / 2, GATE_W / 2]) { const h = H(g.x + e.ux * a + e.nx * d, g.z + e.uz * a + e.nz * d); lo = Mmin(lo, h); hi = Mmax(hi, h); }
        const top = hi + WALL_H + GATE_TALL;
        const masonry = (x, width, y0, y1, col) => {
          out.push({ x: g.x + e.ux * x, y: (y0 + y1) / 2, z: g.z + e.uz * x,
            yaw, s: [width, y1 - y0, GATE_W], col });
        };
        const radius = 2, spring = hi + 2.2;
        for (const side of [-1, 1]) {
          const pier = (inner, bottom, ceiling, colour) =>
            masonry(side * (inner + GATE_L / 2) / 2, GATE_L / 2 - inner, bottom, ceiling, colour);
          pier(radius, lo - SINK, spring, STONE);
          for (let i = 0; i < 5; i++) {
            const h = radius * (i + 0.5) / 5;
            pier(Math.sqrt(radius ** 2 - h ** 2), spring + i * radius / 5,
              spring + (i + 1) * radius / 5, i % 2 ? STONE : WALLC);
          }
        }
        masonry(0, GATE_L, spring + radius, top, STONE);
        pavilion(out, st, g.x, g.z, e.ux, e.uz, 10, 6, top, true);
        st.gates++;
      }
      for (const p of F.pavs) {
        if (!own(p.x, p.z)) continue;
        yield;
        const yaw = Matan2(-p.uz, p.ux), nx = -p.uz, nz = p.ux;
        let lo = Infinity;
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) lo = Mmin(lo, H(p.x + p.ux * a * (p.Lg / 2 + 1) + nx * b * (p.W / 2 + 1), p.z + p.uz * a * (p.Lg / 2 + 1) + nz * b * (p.W / 2 + 1)));
        const start = out.length, D = H(p.x, p.z) + p.pl;
        out.push({ x: p.x, y: (D + lo - SINK) / 2, z: p.z, yaw, s: [p.Lg + 2, D - lo + SINK, p.W + 2], col: STONE });
        pavilion(out, st, p.x, p.z, p.ux, p.uz, p.Lg, p.W, D);
        if (p.id === 'chokseokru') for (let i = start; i < out.length; i++) out[i].fallback = true;
      }
    }
    placeSteps.last = st;
    return out;
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const { scene } = o, forts = fortsOf(o.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 });
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    // Match the anchor in contributions/assets/jinju-jinjuseong-chokseoknu.json.
    // Suppress only this pavilion when the GLB joins the landmark root. Its
    // camera visibility is not a load signal. Keep the proxy for offline play.
    const heroName = 'lm-near-jinju-jinjuseong-chokseoknu';
    let view, lit = [], dirty = false, fallback = [], root = null, detailed = false;
    const write = (it, i, m) => {
      Q.setFromAxisAngle(UP, it.yaw);
      const hidden = it.lh || (it.fallback && detailed);
      m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, hidden ? S.set(1e-4, 1e-4, 1e-4) : S.set(...it.s)));
      m.setColorAt(i, CC.setRGB(...it.col));
    };
    const refresh = () => {
      const loaded = !!root?.children.some(obj => obj.name === heroName);
      if (loaded === detailed) return;
      detailed = loaded;
      dirty = true;
      for (const i of fallback) write(inner.items[i], i, inner.mesh);
      view?.changed(); // the pavilion can load or leave between placement passes
      inner.mesh.instanceMatrix.clearUpdateRanges();
      inner.mesh.instanceMatrix.needsUpdate = true;
    };
    const changed = event => { if (event.child.name === heroName) refresh(); };
    const watch = group => {
      if (group === root) return;
      for (const event of ['childadded', 'childremoved']) {
        root?.removeEventListener(event, changed);
        group?.addEventListener(event, changed);
      }
      root = group;
      refresh();
    };
    const inner = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: 6000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeSteps({ ...ctx, forts }) : []; },
      // 등 머리(lh)는 상자 메시에선 0 크기(자리만), 밤 층이 그림
      write,
      onRebuild: placed => {
        view?.changed();
        lit = placed.filter(it => it.lh);
        dirty = true;
        fallback = [];
        placed.forEach((it, i) => { if (it.fallback) fallback.push(i); });
      },
    });
    inner.mesh.name = 'jinju-fortress';
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...LAMPC), emissive: new THREE.Color(...LED), emissiveIntensity: 0 }), hg = new THREE.BoxGeometry(1, 1, 1);
    const heads = new THREE.InstancedMesh(hg, hm, 400);
    heads.name = 'jinju-fortress-lamps'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    let src = null;
    const night = () => {
      if (!src) src = scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (dirty && gl > 0.01) {
        heads.count = 0;
        for (const it of lit) { if (it.fallback && detailed) continue; if (heads.count >= 400) break; Q.setFromAxisAngle(UP, it.yaw); heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); }
        heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere(); dirty = false;
      }
      hm.emissiveIntensity = GLOW * gl;
      heads.visible = heads.count > 0 && gl > 0.01 && lit.length > 0;
    };
    return {
      get items() { return inner.items; }, get busy() { return inner.busy; }, mesh: inner.mesh, heads, forts,
      update(t, p) {
        inner.update(t, p);
        // Wait for warm() to release its render hook and for a fortress to be in range.
        if (!view && inner.mesh.frustumCulled && inner.mesh.count) view = cullBoxes(scene, inner.mesh);
        if (!fallback.length) watch(null);
        else if (!root?.parent) watch(scene.children.find(c => c.name === 'seoul-hero-landmarks') || null);
        night();
      },
      dispose() { fallback = []; watch(null); view?.dispose(); inner.dispose(); scene.remove(heads); hg.dispose(); hm.dispose(); },
    };
  };
  return { FORTS, fortsOf, placeSteps, place: o => run(placeSteps(o)), create };
}
