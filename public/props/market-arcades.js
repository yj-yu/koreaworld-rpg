// 지방 전통시장 아케이드: 시장 골목 위 긴 반투명 아치 지붕(폴리카보네이트 판 + 철골 아치 갈비 + 양옆 보). 절차적 추정(실측 아님: 아케이드 범위,높이 데이터 없음)
// 시장 자리(MARKETS + MARKETS_BIG, 가운데,반경 추정): 저장소 표지 이름(Overture 상가 점, 공백 없앤 이름에 시장 이름이 든 점 2개+, 예: '…서문 시장점')의 평균 둘레로 고르고,
//   전주 남부시장은 표지 1개 + public/journey/night-market.js 좌표(35.8124,127.1468)가 맞아서 넣음. 칠성,국제,양동,대전 중앙은 정류장 이름,food-data 근거로 MARKETS_BIG에 따로 둠, 울산,강릉 중앙시장은 근거가 없어 뺌
// 골목: 이웃 3×3 길(ctx.roads) 중 등급 3~5, 폭 ≤ 8m, 다리 아님, 선분 가운데가 이 청크이고 시장 원 안. 3m마다 양옆으로 반폭 + 0.5 ~ + 6m 안(0.5m 간격)에 건물이 둘 다 있으면 한 칸
//   칸 = 양옆 건물 면 사이(가운데 = 두 면 가운데, 폭 = 두 면 사이 − 0.2m). 이어진 칸 3개+(9m+) = 한 줄, 줄 높이(처마) = min(양옆 건물 옥상 최저 − 0.6, 지반 최고 + 7.5), 지반 최고 + 4.2 미만이면 생략
//   (낮은 단층 가게 위에 뜨지 않게, 옛 시장 2층 앞 높이)
// 지붕: 단위 반원통 띠(가로 x −0.5~0.5에서 y = 1 − 4x², 세로 z −0.5~0.5), 크기 = [폭, 솟음 = min(폭, 6) × 0.18, 3.06](칸끼리 0.06 겹침), 반투명 우윳빛(opacity 0.5, 깊이 쓰기 없음, 양면)
//   철골(불투명): 칸마다 아치 갈비 6토막(지붕 곡선 따라) + 양 처마 보(0.12 × 0.12)
// 메시 2개(DC +2, 빈 동안은 숨김): 0 지붕 판(반투명), 1 철골 상자. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 속초 중앙시장(추정, 이 목록 밖 따로): public/props/sokcho-market.js, 아래 create가 같이 만듦(이 placeSteps,buildVault를 넘김)
import { make as makeSokcho } from './sokcho-market.js';
// 포항 죽도시장 원(같은 층 두 번째 자리)
import { JUKDO } from './sokcho-market.js';
// 대구 서문시장 원(같은 층 세 번째 자리, 시장 건물 앞면)
import { SEOMUN } from './sokcho-market.js';
// 울산 성남동 젊음의거리(네 번째 자리, 지붕 그림, 상가 면,젊음의거리 띠로 자름)
import { SEONGNAM } from './sokcho-market.js';
import { SEONGNAM as SEONGNAM_DATA } from './ulsan-sites-data.js';
// 제주 동문시장,칠성로(다섯째,여섯째 자리, 지붕 그림, 감귤,생선 좌판)
import { DONGMUN, CHILSEONG } from './sokcho-market.js';
import { DONGMUN as DONGMUN_DATA, CHILSEONG as CHILSEONG_DATA } from './jeju-market-data.js';
// Optional stall profile: canopy and merchandise colours, lamp length (m).
export const MARKETS = [
  ['daegu-seomun', 35.86943, 128.57991, 170],
  ['busan-paldo', 35.1694653, 129.1169461, 125, { display: 'snacks', cloth: 0x913733, goods: [0xf2ce69, 0xf8ebd2, 0xbf3926, 0x7b983d], lamp: 1.05 }],
  ['jeonju-nambu', 35.8124, 127.1468, 140],
  ['busan-bupyeong', 35.10137, 129.02456, 180],
  ['busan-yongho', 35.1169191, 129.1122202, 149, { display: 'produce', cloth: 0x158379, goods: [0x699b37, 0x42733e, 0xe78a28, 0xdee7a5], lamp: 2.45 }],
  ['cheongju-yukgeori', 36.62826, 127.49053, 150],
  ['pohang-jukdo', 36.03523, 129.36826, 200],
  ['busan-chungmu', 35.0947289, 129.0232556, 133, { display: 'fish', cloth: 0x235e95, goods: [0xadcbd3, 0xe7ece9, 0x829998, 0xbd7950], lamp: 0.65 }],
  ['suwon-paldalmun', 37.27658, 127.01885, 180],
];
// 큰 지방 시장 더(추정): [id, 위도, 경도, 반경 m, 근거 이름 줄기]. 근거 = 저장소 OSM via Overture 가게 표지(public/korea m_)나 버스 정류장 이름(bs_)에 시장 이름,
//   그리고 public/journey/food-data.js 시장 좌표(칠성, 대전 중앙). 골목은 위와 같이 OSM 길(등급 3~5, 폭 ≤ 8m) 중 양옆 건물이 붙은 곳만
//   국제시장: '…국제시장점' 표지 1개(가운데에서 약 150m)뿐이라 근거 약함, 부평 원(180m)과 겹치지 않게 동쪽으로(가운데 사이 약 470m)
//   양동시장: 양동시장역 정류장 묶음(지하철역 이름) 서쪽 둘레, 대전 중앙시장: 표지 1 + 중앙시장 정류장 3 + food-data, 칠성시장: 칠성시장앞 정류장 + food-data
export const MARKETS_BIG = [
  ['busan-gukje', 35.1022, 129.0298, 230, '국제시장'],
  ['gwangju-yangdong', 35.1545, 126.901, 180, '양동시장'],
  ['daejeon-jungang', 36.329, 127.433, 200, '중앙시장'],
  ['daegu-chilseong', 35.8748, 128.6054, 170, '칠성시장'],
];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const circlesOf = o => { const O = o.manifest?.origin; return O ? [...MARKETS, ...MARKETS_BIG].map(([id, la, lo, r, profile]) => ({ id, stall: profile?.goods ? profile : null, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r })) : []; };
  const STEP = 3, RISE = 0.18, ROWS = 3;
  const rise = span => Mmin(span, 6) * RISE;
  // 반환 [{ t: 0 지붕 / 1 철골, x, y, z, yaw, s, pt(철골 기울기) }]. 항목 키 r은 공용 street-props의 항목별 설치 반경이라 쓰지 않음, 기록 placeSteps.last = { lanes: [{ id, n, span, y }] }
  function* placeSteps({ tx, tz, roads = [], bAt, H, mk }) {
    const out = [], lanes = [], C0 = 500;
    const inB = (x, z) => bAt(x, z).filter(o => isBldg(o) && pip(x, z, o.pts));
    for (const [mi, m] of mk.entries()) {
      if (m.x + m.r < tx * C0 - 60 || m.x - m.r > (tx + 1) * C0 + 60 || m.z + m.r < tz * C0 - 60 || m.z - m.r > (tz + 1) * C0 + 60) continue;
      for (const rw of roads) {
        if (rw.c < 3 || rw.c > 5 || !(rw.w <= 8) || rw.bridge || !(rw.pts?.length > 1)) continue;
        for (let i = 1; i < rw.pts.length; i++) {
          const [ax, az] = rw.pts[i - 1], [bx, bz] = rw.pts[i], l = Mhypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
          if (l < STEP * ROWS || Mfloor(mx / C0) !== tx || Mfloor(mz / C0) !== tz || Mhypot(mx - m.x, mz - m.z) > m.r) continue;
          // 원 두 개가 겹치는 곳 골목은 앞 시장 하나만(두 번 안 놓음)
          if (mk.some((q, j) => j < mi && Mhypot(mx - q.x, mz - q.z) <= q.r)) continue;
          yield;
          const ex = (bx - ax) / l, ez = (bz - az) / l, nx = -ez, nz = ex, hw = rw.w / 2, yaw = Matan2(-ez, ex), n = Mfloor(l / STEP);
          // 칸: 양옆 건물 면 거리 dl(+n 쪽),dr(−n 쪽)과 그 건물 옥상
          const cell = [];
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) * STEP + (l - n * STEP) / 2, px = ax + ex * t, pz = az + ez * t;
            // 면 = 0.5m마다 처음 건물 안인 점 d, 그 0.6m 바깥(처마 끝 + 0.5)도 건물 안이어야 함(얇은 건물 조각 위로 처마가 넘어가지 않게)
            const side = s => { for (let d = hw + 0.5; d <= hw + 6 + 1e-9; d += 0.5) { const hit = inB(px + nx * d * s, pz + nz * d * s); if (hit.length) { const h2 = inB(px + nx * (d + 0.6) * s, pz + nz * (d + 0.6) * s); return h2.length ? [d, Mmin(...hit.map(o => o.top), ...h2.map(o => o.top))] : null; } } return null; };
            // 긴 선분은 가운데만 원 안일 수 있음: 원 밖(+4m) 칸은 비움
            if (Mhypot(px - m.x, pz - m.z) > m.r + 4) { cell.push(null); continue; }
            const a = side(1), b = a && side(-1);
            cell.push(a && b ? { t, px, pz, dl: a[0], dr: b[0], top: Mmin(a[1], b[1]), g: H(px, pz) } : null);
          }
          for (let k = 0; k < n;) {
            if (!cell[k]) { k++; continue; }
            let e = k; while (e + 1 < n && cell[e + 1]) e++;
            const run = cell.slice(k, e + 1);
            k = e + 1;
            if (run.length < ROWS) continue;
            const gmax = Mmax(...run.map(c => c.g)), y = Mmin(Mmin(...run.map(c => c.top)) - 0.6, gmax + 7.5);
            if (y < gmax + 4.2) continue;
            let spanMax = 0;
            for (const c of run) {
              const span = c.dl + c.dr - 0.2, off = (c.dl - c.dr) / 2, cx = c.px + nx * off, cz = c.pz + nz * off, rs = rise(span);
              spanMax = Mmax(spanMax, span);
              // 지붕 띠 로컬 x(아치 가로) = 골목 가로가 되게 yaw + 90°
              out.push({ t: 0, stall: m.stall, x: cx, y, z: cz, yaw: yaw + Math.PI / 2, s: [span, rs, STEP + 0.06] });
              // 아치 갈비: 지붕 곡선 y = rs(1 − 4u²)을 6토막 직선으로. yaw에서 상자 로컬 z = 골목 가로(n), 로컬 x축으로 −r 돌려 z를 기울임
              for (let j = 0; j < 6; j++) {
                const u0 = -0.5 + j / 6, u1 = u0 + 1 / 6, y0 = rs * (1 - 4 * u0 * u0), y1 = rs * (1 - 4 * u1 * u1), um = (u0 + u1) / 2, dx = span / 6, dy = y1 - y0;
                out.push({ t: 1, x: cx + nx * span * um, y: y + (y0 + y1) / 2, z: cz + nz * span * um, yaw, s: [0.1, 0.1, Mhypot(dx, dy) + 0.02], pt: Matan2(dy, dx) });
              }
              for (const sd of [-0.5, 0.5]) out.push({ t: 1, x: cx + nx * span * sd, y: y - 0.06, z: cz + nz * span * sd, yaw, s: [STEP + 0.06, 0.12, 0.12] });
            }
            lanes.push({ id: m.id, n: run.length, span: spanMax, y });
          }
        }
      }
    }
    placeSteps.last = { lanes };
    return out;
  }
  // 단위 반원통 띠: x −0.5~0.5, y = 1 − 4x², z −0.5~0.5(L.THREE에 BufferGeometry가 없어 PlaneGeometry를 그릇으로)
  function buildVault() {
    const NU = 10, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) { const x = -0.5 + i / NU, y = 1 - 4 * x * x; pos.push(x, y, -0.5, x, y, 0.5); }
    for (let i = 0; i < NU; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.PlaneGeometry(1, 1);
    g.deleteAttribute('uv');
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const MAX = [2500, 20000], NEAR_ON = 2000, NEAR_OFF = 3000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    const steel = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(...[0.42, 0.44, 0.46].map(v => v ** 2.2)) }), MAX[1]);
    steel.name = 'market-arcades-steel'; steel.count = 0; steel.visible = false; steel.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(steel); warm(steel);
    const mk = circlesOf(o);
    let all;
    const api = createStreetProps({
      ...o, geometry: buildVault(), material: new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(...[0.9, 0.91, 0.86].map(v => v ** 2.2)), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
      compact: true, maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', shadow: false,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, mk }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw); if (it.pt) Q.multiply(QR.setFromAxisAngle(RX, -it.pt));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        }
        all.forEach((m, t) => { m.count = n[t]; m.visible = n[t] > 0; m.instanceMatrix.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); });
      },
      onDispose: () => { o.scene.remove(steel); steel.dispose(); steel.geometry.dispose(); steel.material.dispose(); },
    });
    api.mesh.name = 'market-arcades';
    api.meshes = all = [api.mesh, steel];
    // 속초 층은 시장 원 가운데 NEAR_ON m 안에 들면 만들고 NEAR_OFF m 밖이면 해제(다른 곳에선 메시,DC 없음)
    const SKM = makeSokcho(L, { placeSteps, buildVault }), O = o.manifest?.origin, skc = O ? SKM.circleOf(O) : null, up = api.update, dp = api.dispose;
    let sk = null;
    api.update = (t, p) => {
      up(t, p);
      const d = skc && p ? Mhypot(p.x - skc.x, p.z - skc.z) : Infinity;
      if (!sk && d < NEAR_ON) sk = SKM.create(o); else if (sk && d > NEAR_OFF) { sk.dispose(); sk = null; }
      sk?.update(t, p);
    };
    Object.defineProperty(api, 'sokcho', { get: () => sk });
    api.dispose = () => { dp(); sk?.dispose(); sk = null; };
    // [BLDG-D 87] 포항 죽도시장 좌판,문(public/props/sokcho-market.js 같은 층, 지붕은 위 MARKETS 'pohang-jukdo'가 그림): 같은 NEAR_ON,NEAR_OFF
    const JKM = makeSokcho(L, { placeSteps, buildVault }, JUKDO, { roofs: false, label: '죽도시장', name: 'jukdo-market' }), jkc = O ? JKM.circleOf(O) : null, up2 = api.update, dp2 = api.dispose;
    let jk = null;
    api.update = (t, p) => {
      up2(t, p);
      const d = jkc && p ? Mhypot(p.x - jkc.x, p.z - jkc.z) : Infinity;
      if (!jk && d < NEAR_ON) jk = JKM.create(o); else if (jk && d > NEAR_OFF) { jk.dispose(); jk = null; }
      jk?.update(t, p);
    };
    Object.defineProperty(api, 'jukdo', { get: () => jk });
    api.dispose = () => { dp2(); jk?.dispose(); jk = null; };
    // [BLDG-D 89] 대구 서문시장 건물 앞면,좌판,이름 판(같은 층, halls: true, 지붕은 MARKETS 'daegu-seomun', 문은 market-gates.js): 같은 NEAR_ON,NEAR_OFF
    const SMM = makeSokcho(L, { placeSteps, buildVault }, SEOMUN, { roofs: false, label: '서문시장', name: 'seomun-market', halls: true, gates: false }), smc = O ? SMM.circleOf(O) : null, up3 = api.update, dp3 = api.dispose;
    let sm = null;
    api.update = (t, p) => {
      up3(t, p);
      const d = smc && p ? Mhypot(p.x - smc.x, p.z - smc.z) : Infinity;
      if (!sm && d < NEAR_ON) sm = SMM.create(o); else if (sm && d > NEAR_OFF) { sm.dispose(); sm = null; }
      sm?.update(t, p);
    };
    Object.defineProperty(api, 'seomun', { get: () => sm });
    api.dispose = () => { dp3(); sm?.dispose(); sm = null; };
    // [BLDG-D 90] 울산 성남동 젊음의거리 아케이드,좌판,문(같은 층, 지붕도 그림, clip = 상가 면 안 또는 젊음의거리 선 arcPad m 안): 같은 NEAR_ON,NEAR_OFF
    const sgClip = (x, z) => SEONGNAM_DATA.retail.some(R => pip(x, z, R)) || SEONGNAM_DATA.youth.some(Y => { for (let i = 0; i + 3 < Y.length; i += 2) { const ax = Y[i], az = Y[i + 1], dx = Y[i + 2] - ax, dz = Y[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Mhypot(x - ax - t * dx, z - az - t * dz) < SEONGNAM_DATA.arcPad) return true; } return false; });
    const SGM = makeSokcho(L, { placeSteps, buildVault }, SEONGNAM, { label: '젊음의거리', name: 'seongnam-market', clip: sgClip }), sgc = O ? SGM.circleOf(O) : null, up4 = api.update, dp4 = api.dispose;
    let sg = null;
    api.update = (t, p) => {
      up4(t, p);
      const d = sgc && p ? Mhypot(p.x - sgc.x, p.z - sgc.z) : Infinity;
      if (!sg && d < NEAR_ON) sg = SGM.create(o); else if (sg && d > NEAR_OFF) { sg.dispose(); sg = null; }
      sg?.update(t, p);
    };
    Object.defineProperty(api, 'seongnam', { get: () => sg });
    api.dispose = () => { dp4(); sg?.dispose(); sg = null; };
    // [BLDG-D 93] 제주 동문시장(시장 블록 안이거나 블록 변 pad m 안 = 골목) + 칠성로(길 선 pad m 안, 동문 clip 밖: 같은 칸 두 번 없음): 같은 NEAR_ON,NEAR_OFF
    const segIn = (x, z, Y, pad, closed) => { const n = Y.length >> 1; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, ax = Y[2 * i], az = Y[2 * i + 1], dx = Y[2 * j] - ax, dz = Y[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Mhypot(x - ax - t * dx, z - az - t * dz) < pad) return true; } return false; };
    const dmClip = (x, z) => DONGMUN_DATA.rings.some(R => pip(x, z, R) || segIn(x, z, R, DONGMUN_DATA.pad, true));
    const csClip = (x, z) => !dmClip(x, z) && CHILSEONG_DATA.lines.some(Y => segIn(x, z, Y, CHILSEONG_DATA.pad, false));
    for (const [key, site, opt] of [['dongmun', DONGMUN, { label: '동문시장', name: 'dongmun-market', halls: true, goods: 'jeju', clip: dmClip }], ['chilseong', CHILSEONG, { label: '칠성로', name: 'chilseong-market', goods: 'jeju', clip: csClip }]]) {
      const JM = makeSokcho(L, { placeSteps, buildVault }, site, opt), jc = O ? JM.circleOf(O) : null, upJ = api.update, dpJ = api.dispose;
      let jm = null;
      api.update = (t, p) => {
        upJ(t, p);
        const d = jc && p ? Mhypot(p.x - jc.x, p.z - jc.z) : Infinity;
        if (!jm && d < NEAR_ON) jm = JM.create(o); else if (jm && d > NEAR_OFF) { jm.dispose(); jm = null; }
        jm?.update(t, p);
      };
      Object.defineProperty(api, key, { get: () => jm });
      api.dispose = () => { dpJ(); jm?.dispose(); jm = null; };
    }
    return api;
  };
  return { circlesOf, placeSteps, place: o => run(placeSteps(o)), buildVault, create };
}
