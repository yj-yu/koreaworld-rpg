// 지방 유적 히어로: 고분(풀 덮인 봉분)과 바다 누각(누각 + 다리). 모양,높이,색은 절차적 추정(실측 아님), 자리,윤곽은 OSM(ODbL, public/props/heritage-data.js)
// [gpu-a shots-1214-e 경주 1] 35.8385,129.2120 대릉원: 봉분 자리가 넓은 맨 땅(풀 봉분 없음)
//   고분 TUMULI: 윤곽 타원(같은 넓이, 2차 모멘트 축) 위 봉분 = 단위 돔(반경 r의 높이 (1 − r²)^DOME, 모양과 풀빛은 tumuli-look.js) × [a, 높이, b], 바닥 = 테두리 8점,가운데 지반 최저 − SINK,
//     꼭대기 = 가운데 지반 + h. 가운데 또는 0.6 반경 8점이 건물 안이거나 길(등급 ≤ 6) 위면 뺌. 풀색 × 0.96 ~ 1.04(해시). 메시 tumuli(DC +1), 가까운 봉분만 충돌체(coll.extra)
// [gpu-a shots-1214-e 포항 4] 36.0570,129.3780에서 90°: 영일대(바다 누각)가 안 보임. 워커는 OSM 건물(높이 12 m)을 창 있는 회색 상자로 그림
//   PAVILIONS: OSM 바닥 사각(긴 변 = 축) 위 2층 누각(돌 기단, 붉은 기둥, 2층 마루,난간, 단청 띠, 겹 기와 지붕 상자) + OSM 다리 선 따라 나무 다리(물가 쪽 낮게,
//     누각 기단 높이까지 기울기, 기둥 8 m마다, 난간, 가로등 12 m마다). world-static heroLandmarks 'pohang-yeongildae'(kr, est) 배제가 워커 상자를 지움
//   밤: 처마 밑 등,다리 가로등 머리 = 밤 층(Lambert 발광 = GLOW × 길 가로등 streetlight-pools uGlow, 셰이더 문자열 없음). 메시 sea-pavilions(DC +1), 밤 +1
// [gpu-a shots-1214-h 수원 2] 화성행궁(히어로 GLB)이 20시에 어두움: 궁궐 등 기둥 lanternSteps(public/props/palace-lanterns-data.js, scripts/bake-palace-lanterns.mjs: 전각 변 가운데 바깥 1.8 m)
//   등마다 돌 받침(0.5 × 0.3 × 0.5) + 나무 기둥(0.12 × 1.7) + 등 머리(lh, 0.36 × 0.44 × 0.36, 밤 층 sea-pavilion-lamps가 그림) + 지붕 갓(0.56 × 0.08 × 0.56). 건물 안,길(등급 ≤ 6) 위면 뺌
//   누각과 같은 상자 메시(sea-pavilions),같은 밤 층(새 메시 없음). 누각 없는 청크엔 누각 항목 그대로 없음
// 번들 밖 모듈(public/props, totalJS 밖): public/props/hanok-lanes.js create가 같이 만듦(번들 그대로)
import { TUMULI, PAVILIONS } from './heritage-data.js';
import { PALACE_LANTERNS } from './palace-lanterns-data.js';
// 궁궐 전각 창호 판,처마 등(public/props/palace-night.js): 아래 create가 전각 벽 가운데 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { make as makePalaceNight, NEAR_ON as PN_ON, NEAR_OFF as PN_OFF } from './palace-night.js';
import { SOFT, moundGeometry, moundMaterial, moundSolids } from './tumuli-look.js';
export const DOME = SOFT, SINK = 0.3, PLINTH = 1.2;
export function make(L) {
  const { THREE, createStreetProps, mergeParts, hash, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, cos: Mcos, sin: Msin, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRASS = lin([0.4, 0.5, 0.25]), STONE = lin([0.66, 0.64, 0.6]), RED = lin([0.56, 0.18, 0.13]), TIMBER = lin([0.5, 0.33, 0.2]), WALL = lin([0.86, 0.82, 0.72]),
    LATT = lin([0.72, 0.58, 0.4]), DAN = lin([0.2, 0.44, 0.38]), GIWA = lin([0.196, 0.212, 0.235]), LAMPC = lin([0.92, 0.88, 0.78]), LED = [1, 0.72, 0.45], GLOW = 6;
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const D2R = PI / 180;
  // 고분 한 청크 → [{ x, y, z, yaw, s: [a, 높이, b], col }], 기록 tumuliSteps.last = { tumuli, skipped }
  function* tumuliSteps({ tx, tz, bAt, rd, H, T = TUMULI }) {
    const out = [], st = { tumuli: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (const [x, z, a, b, yd, h] of T) {
      if (Mfloor(x / 500) !== tx || Mfloor(z / 500) !== tz) continue;
      yield;
      const yaw = yd * D2R, c = Mcos(yaw), s = Msin(yaw), at = (u, v, k) => [x + (c * u * a + s * v * b) * k, z + (-s * u * a + c * v * b) * k];
      const R8 = Array.from({ length: 8 }, (_, i) => [Mcos(i * PI / 4), Msin(i * PI / 4)]);
      if (inB(x, z) || rd(x, z, 0.3, 6) || R8.some(([u, v]) => { const [px, pz] = at(u, v, 0.6); return inB(px, pz) || rd(px, pz, 0.3, 6); })) { st.skipped++; continue; }
      const g = H(x, z);
      let lo = g;
      for (const [u, v] of R8) lo = Mmin(lo, H(...at(u, v, 1)));
      const y = lo - SINK, f = 0.96 + 0.08 * hash(Mround(x), Mround(z));
      out.push({ x, y, z, yaw, s: [a, g + h - y, b], col: GRASS.map(v => v * f), tum: 1 });
      st.tumuli++;
    }
    tumuliSteps.last = st;
    return out;
  }
  // 누각 + 다리 → [{ x, y, z, yaw, p, s, col, lh? }], 기록 pavilionSteps.last = { pavilions, columns, bridge, lamps }
  function* pavilionSteps({ tx, tz, H, P = PAVILIONS }) {
    const out = [], st = { pavilions: 0, columns: 0, bridge: 0, lamps: 0 };
    for (const [, R, B] of P) {
      let cx = 0, cz = 0; for (let i = 0; i < R.length; i += 2) { cx += R[i]; cz += R[i + 1]; } cx /= R.length / 2; cz /= R.length / 2;
      if (Mfloor(cx / 500) !== tx || Mfloor(cz / 500) !== tz) continue;
      yield;
      // 긴 변 = 축 u, 길이 Lg, 폭 W
      const e = []; for (let i = 0; i < R.length; i += 2) { const j = (i + 2) % R.length; e.push([R[j] - R[i], R[j + 1] - R[i + 1]]); }
      const lens = e.map(([a, b]) => Mhypot(a, b)), il = lens.indexOf(Mmax(...lens)), Lg = (lens[il] + lens[(il + 2) % 4]) / 2, W = (lens[(il + 1) % 4] + lens[(il + 3) % 4]) / 2;
      const ux = e[il][0] / lens[il], uz = e[il][1] / lens[il], yaw = Matan2(-uz, ux), nx = -uz, nz = ux;
      const at = (lx, lz) => [cx + ux * lx + nx * lz, cz + uz * lx + nz * lz];
      const box = (lx, y, lz, s, col, lh) => { const [x, z] = at(lx, lz); out.push(lh ? { x, y, z, yaw, s, col, lh: 1 } : { x, y, z, yaw, s, col }); };
      let gmin = Infinity; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) gmin = Mmin(gmin, H(...at(a * (Lg / 2 + 1), b * (W / 2 + 1))));
      const g = H(cx, cz), D = g + PLINTH;
      box(0, (D + gmin - SINK) / 2, 0, [Lg + 2, D - gmin + SINK, W + 2], STONE);
      const nL = Mmax(2, Mround(Lg / 3.3) + 1), cols = [];
      for (let i = 0; i < nL; i++) { const lx = -Lg / 2 + 0.5 + (Lg - 1) * i / (nL - 1); cols.push([lx, -(W / 2 - 0.5)], [lx, W / 2 - 0.5]); }
      for (let k = 1; k < Mround(W / 3.3); k++) { const lz = -(W / 2 - 0.5) + (W - 1) * k / Mround(W / 3.3); cols.push([-(Lg / 2 - 0.5), lz], [Lg / 2 - 0.5, lz]); }
      for (const [lx, lz] of cols) { box(lx, D + 2.1, lz, [0.45, 4.2, 0.45], RED); box(lx, D + 6.3, lz, [0.4, 3.4, 0.4], RED); st.columns += 2; }
      box(0, D + 1.9, 0, [Lg * 0.4, 3.8, W * 0.35], WALL);
      box(0, D + 4.4, 0, [Lg + 0.6, 0.45, W + 0.6], TIMBER);
      for (const s of [-1, 1]) { box(0, D + 5.1, s * (W / 2 + 0.25), [Lg + 0.6, 0.9, 0.1], RED); box(s * (Lg / 2 + 0.25), D + 5.1, 0, [0.1, 0.9, W + 0.6], RED); }
      box(0, D + 6.1, 0, [Lg - 1.6, 2.6, W - 1.6], LATT);
      box(0, D + 8.1, 0, [Lg + 0.4, 0.5, W + 0.4], DAN);
      box(0, D + 8.55, 0, [Lg + 4.4, 0.3, W + 4.4], GIWA); box(0, D + 9.1, 0, [Lg + 2.4, 0.9, W + 2.4], GIWA);
      box(0, D + 9.9, 0, [Lg - 2, 0.9, Mmax(1, W - 3)], GIWA); box(0, D + 10.6, 0, [Lg - 5, 0.7, Mmax(0.8, W - 6.5)], GIWA); box(0, D + 11.1, 0, [Lg - 6, 0.5, 0.7], GIWA);
      // 처마 밑 등(3 m마다, 둘레)
      for (const s of [-1, 1]) {
        for (let lx = -Lg / 2; lx <= Lg / 2 + 1e-6; lx += Lg / Mround(Lg / 3)) { box(lx, D + 8.25, s * (W / 2 + 1.4), [0.8, 0.14, 0.14], LAMPC, 1); st.lamps++; }
        for (let lz = -W / 2 + W / Mround(W / 3); lz < W / 2 - 1e-6; lz += W / Mround(W / 3)) { box(s * (Lg / 2 + 1.4), D + 8.25, lz, [0.14, 0.14, 0.8], LAMPC, 1); st.lamps++; }
      }
      st.pavilions++;
      // 다리: B 첫 점(물가) → 끝(누각 쪽), 높이 물가 지반 + 0.35 → D, 4 m 조각
      const [ax, az] = [B[0], B[1]], [bx, bz] = [B.at(-2), B.at(-1)], BL = Mhypot(bx - ax, bz - az), bux = (bx - ax) / BL, buz = (bz - az) / BL, byaw = Matan2(-buz, bux), bnx = -buz, bnz = bux;
      const y0 = H(ax, az) + 0.35, yAt = t => y0 + (D - y0) * t, n = Math.ceil(BL / 4), pit = Matan2(D - y0, BL);
      const bp = (t, lz) => [ax + bux * BL * t + bnx * lz, az + buz * BL * t + bnz * lz];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, [x, z] = bp(t, 0), len = BL / n / Mcos(pit);
        out.push({ x, y: yAt(t) - 0.18, z, yaw: byaw, p: pit, s: [len + 0.05, 0.35, 3], col: TIMBER });
        for (const s of [-1, 1]) { const [rx, rz] = bp(t, s * 1.45); out.push({ x: rx, y: yAt(t) + 0.95, z: rz, yaw: byaw, p: pit, s: [len + 0.05, 0.09, 0.09], col: RED }); }
        st.bridge++;
      }
      for (let d = 2; d < BL - 0.5; d += 2) for (const s of [-1, 1]) { const t = d / BL, [x, z] = bp(t, s * 1.45); out.push({ x, y: yAt(t) + 0.5, z, yaw: byaw, s: [0.1, 1.0, 0.1], col: RED }); }
      for (let d = 8; d < BL - 2; d += 8) { const t = d / BL, [x, z] = bp(t, 0), gy = H(x, z), top = yAt(t) - 0.35; if (top - gy > 0.2) out.push({ x, y: (top + gy - SINK) / 2, z, yaw: byaw, s: [0.8, top - gy + SINK, 2.4], col: STONE }); }
      let k = 0;
      for (let d = 6; d < BL - 3; d += 12) {
        const t = d / BL, s = k++ % 2 ? 1 : -1, [x, z] = bp(t, s * 1.6), y = yAt(t);
        out.push({ x, y: y + 1.3, z, yaw: byaw, s: [0.12, 2.6, 0.12], col: TIMBER });
        out.push({ x, y: y + 2.75, z, yaw: byaw, s: [0.3, 0.4, 0.3], col: LAMPC, lh: 1 });
        st.lamps++;
      }
    }
    pavilionSteps.last = st;
    return out;
  }
  // 궁궐 등 기둥 한 청크 → [{ x, y, z, yaw, s, col, lh? }], 기록 lanternSteps.last = { lanterns, skipped }
  function* lanternSteps({ tx, tz, bAt, rd, H, P = PALACE_LANTERNS }) {
    const out = [], st = { lanterns: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (const [, pts] of P) for (const [x, z] of pts) {
      if (Mfloor(x / 500) !== tx || Mfloor(z / 500) !== tz) continue;
      yield;
      if (inB(x, z) || rd(x, z, 0.3, 6)) { st.skipped++; continue; }
      const g = H(x, z);
      out.push({ x, y: g + 0.15 - SINK / 2, z, yaw: 0, s: [0.5, 0.3 + SINK, 0.5], col: STONE });
      out.push({ x, y: g + 0.3 + 0.85, z, yaw: 0, s: [0.12, 1.7, 0.12], col: TIMBER });
      out.push({ x, y: g + 2.22, z, yaw: 0, s: [0.36, 0.44, 0.36], col: LAMPC, lh: 1 });
      out.push({ x, y: g + 2.48, z, yaw: 0, s: [0.56, 0.08, 0.56], col: GIWA });
      st.lanterns++;
    }
    lanternSteps.last = st;
    return out;
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const { scene } = o;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(AZ, it.p)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, it.lh ? S.set(1e-4, 1e-4, 1e-4) : S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    let mounds = [], solidT = 0; const solids = new Map();
    // 봉분 둘레 막기: 가까운 봉분만 (사람은 왕릉에 오를 수 없다)
    const guard = p => {
      const ex = o.coll?.extra; if (!ex || !p) return;
      for (const [it, B] of solids) if (!mounds.includes(it) || Mhypot(it.x - p.x, it.z - p.z) > it.s[0] + 160) { solids.delete(it); for (const q of B) { const i = ex.indexOf(q); if (i >= 0) ex.splice(i, 1); } }
      for (const it of mounds) if (!solids.has(it) && Mhypot(it.x - p.x, it.z - p.z) < it.s[0] + 110) { const B = moundSolids(it); solids.set(it, B); ex.push(...B); }
    };
    const tum = createStreetProps({
      ...o, geometry: mergeParts([[moundGeometry(THREE), [1, 1, 1]]]), material: moundMaterial(THREE), maxCount: 400, radius: [700, 450], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* tumuliSteps(ctx) : []; }, write, onRebuild: placed => { mounds = placed; },
    });
    tum.mesh.name = 'tumuli';
    let lit = [], dirty = false;
    const pav = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 1200, radius: [1500, 900], move: 60, target: 'coll', col: true,
      // 누각 항목 뒤에 궁궐 등 기둥(없으면 누각 배열 그대로)
      compute: function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return []; const a = yield* pavilionSteps(ctx), b = yield* lanternSteps(ctx); return b.length ? [...a, ...b] : a; }, write,
      onRebuild: placed => { lit = placed.filter(it => it.lh); dirty = true; },
    });
    pav.mesh.name = 'sea-pavilions';
    // 밤 층: 등 머리(Lambert 발광 × uGlow)
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...LAMPC), emissive: new THREE.Color(...LED), emissiveIntensity: 0 }), hg = new THREE.BoxGeometry(1, 1, 1);
    const heads = new THREE.InstancedMesh(hg, hm, 200);
    heads.name = 'sea-pavilion-lamps'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    let src = null;
    const night = () => {
      if (!src) src = scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (dirty && gl > 0.01) {
        heads.count = 0;
        for (const it of lit) { if (heads.count >= 200) break; Q.setFromAxisAngle(UP, it.yaw); heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); }
        heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere(); dirty = false;
      }
      hm.emissiveIntensity = GLOW * gl;
      heads.visible = heads.count > 0 && gl > 0.01 && lit.length > 0;
    };
    const PN = makePalaceNight(L), pc = PN.centres();
    let pn = null;
    const palace = p => {
      const d = p ? Mmin(Infinity, ...pc.map(c => Math.hypot(p.x - c.x, p.z - c.z))) : Infinity;
      if (!pn && d < PN_ON) pn = PN.create(o); else if (pn && d > PN_OFF) { pn.dispose(); pn = null; }
    };
    // 경주 옛 도심(gyeongju-sites.js: 대릉원 담, 첨성대 둘레, 월지)은 가까이 갔을 때만 받는다
    let gj = null, gjWait = false;
    const gyeongju = (t, p) => {
      if (!p || !isKr(o, Mfloor(p.x / 500), Mfloor(p.z / 500))) return;
      const d = Mhypot(p.x - 197700, p.z - 192000);
      if (!gj && !gjWait && d < 2200) { gjWait = true; import('./gyeongju-sites.js').then(m => { if (!gone) gj = m.create(o, THREE); }, () => {}).finally(() => { gjWait = false; }); }
      else if (gj && d > 3000) { gj.dispose(); gj = null; }
      gj?.update(t, p);
    };
    let gone = false;
    return {
      get gyeongju() { return gj; }, get tumuli() { return tum; }, get pavilions() { return pav; }, get heads() { return heads; }, get palaceNight() { return pn; },
      get busy() { return tum.busy || pav.busy || !!pn?.busy; },
      update(t, p) { tum.update(t, p); if (++solidT % 20 === 1) guard(p); gyeongju(t, p); pav.update(t, p); night(); palace(p); pn?.update(t, p); },
      dispose() { gone = true; gj?.dispose(); gj = null; mounds = []; guard({ x: 0, z: 0 }); tum.dispose(); pav.dispose(); scene.remove(heads); hg.dispose(); hm.dispose(); pn?.dispose(); pn = null; },
    };
  };
  return { tumuliSteps, pavilionSteps, lanternSteps, tumuli: o => run(tumuliSteps(o)), pavilion: o => run(pavilionSteps(o)), lanterns: o => run(lanternSteps(o)), create };
}
