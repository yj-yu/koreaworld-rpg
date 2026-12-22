// [BLDG-D] 지방 KTX 역 건물 껍질(gpu-a shots-1214-t 경주 gj0,gj1 0°,270° 35.7980,129.1390: 역 자리에 길이 200 m 넘는 붉은 벽돌 6층 일반 건물,
//   같은 창이 끝없이 되풀이되고 1층은 '신관,수선' 간판 띠; 울산 us0,us1: 철로를 따라 긴 회색 3층 일반 건물). 절차적 추정(실측 아님: 역 입면 데이터 없음)
// 까닭: bldg-a station-halls(public/props-ext/station-halls.js, 자료 station-halls.json)는 덮개 cov ≥ COV_MK(0.5)인 역(그 자리에 지방 청크 건물이 이미 있음)은
//   건물 덩어리를 그리지 않고 앞 유리 띠,차양,지붕 띠,앞마당만 더함. 그래서 나머지 벽은 워커 일반 건물 입면(벽돌,반복 창,1층 간판 띠)으로 남음. 워커는 고치지 않음
// 자리: station-halls.json 줄 [이름, cx, cz, 다각형, fi, h, est, over, cov, ...] 중 cov ≥ COV_MK이고 SKIP(히어로 랜드마크 역)이 아닌 역마다, 지방 청크 충돌 건물(건물,다각형 있음,
//   받침,탱크,턱 아님) 가운데 그 역 가운데(cx, cz)나 역 다각형 정점의 반 이상을 품은 건물(그 건물이 든 청크가 그림, 한 번만)
// 그 건물 변마다(길이 1 m 이상, 로컬 u = 변, n = 바깥):
//   벽 판: 밝은 콘크리트(bldg-a C_WALL) 바깥 OUT m, 지반 − 0.2 ~ 건물 꼭대기(top), 두께 0.08(벽에서 0.01 ~ 0.09 m: bldg-a 소품은 모두 0.1 m 이상 바깥,
//     차양 0.1, 앞 유리 띠 0.12, 지붕 띠 0.15 m)
//   창 띠: 짙은 유리(bldg-a C_BAND) 높이 1.4 m, 지반 + 2.2 + 4.5 k(꼭대기 − 1.5 m 아래까지), 변 양끝 0.4 m 안쪽, 바깥 OUT + 0.045(두께 0.01, 벽에서 0.09 ~ 0.1 m), 밤 발광
//   1층 띠(길이 6 m 이상 변): 짙은 유리 지반 + 0.3 ~ + 2.9, 변 양끝 1 m 안쪽(대합실 유리벽 추정), 밤 발광
//   지반 g = 변 양끝 지반의 최솟값
// 메시 2개(DC +2, 빈 동안 숨김): 0 벽 판(Lambert + instanceColor), 1 유리 띠(Lambert 짙은 유리, 발광 = GLOW × 길 가로등 streetlight-pools uGlow). 충돌체 없음(건물 그대로)
// 지방 청크(manifest에 없는 청크)만. 번들 밖 모듈(public/props, totalJS 밖): public/props/small-parks.js create가 역 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
// 히어로 랜드마크 역(그 GLB가 역을 그림): bldg-a V77 줄 r[14] = 랜드마크 id(아니면 0)면 뺌, r[14]가 없는 예전(V75) 자료는 이름으로 뺌
export const SKIP = ['부산역', '대전역', '동대구역', '광주송정역', '강릉', '전주'];
export const COV_MK = 0.5, OUT = 0.05, BAND = 4.5, GLOW = 1.6, NEAR_ON = 2000, NEAR_OFF = 3000;
// 역 자료(bldg-a station-halls.json) 한 번 받기: 못 받으면 빈 목록
let rowsP = null;
export const loadRows = () => rowsP ||= (async () => { try { const r = await fetch(new URL('../props-ext/station-halls.json', import.meta.url)); const j = r?.ok ? await r.json() : null; return Array.isArray(j?.s) ? j.s : []; } catch { return []; } })();
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math;
  // [BLDG-D 87] gpu-a shots-1214-y 목포 ms0 90° 20시: 흰 역 건물 가로 띠 창이 순백으로 탐(발광 1.6 × 흰 LED > 1). 발광색을 일반 건물 노란 창 정도의 어두운 호박색으로:
  //   밤 최대(uGlow 1) 발광 = GLOW × LED ≈ (0.54, 0.42, 0.22), 세 채널 모두 1 밑
  const WALL = [0.78, 0.77, 0.74], GLASS = [0.24, 0.27, 0.3], LED = [0.34, 0.26, 0.14];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 껍질을 입힐 역: cov ≥ COV_MK 줄만 [{ name, x, z, P }]
  const hallsOf = rows => (rows || []).filter(r => Array.isArray(r?.[3]) && r[3].length >= 6 && (r[8] ?? 0) >= COV_MK && !r[14] && !(r.length < 15 && SKIP.includes(r[0]))).map(r => ({ name: r[0], x: r[1], z: r[2], P: r[3] }));
  // 그 역의 청크 건물인가: 역 가운데를 품거나 역 다각형 정점의 반 이상을 품음
  const owns = (b, h) => { if (pip(h.x, h.z, b.pts)) return true; let k = 0; const n = h.P.length >> 1; for (let i = 0; i < n; i++) if (pip(h.P[i * 2], h.P[i * 2 + 1], b.pts)) k++; return k * 2 >= n; };
  // 반환 [{ t: 0 벽 판 / 1 유리 띠, x, y, z, yaw, s, col? }], 기록 placeSteps.last = { halls: [이름], buildings, edges, bands }
  function placeSteps({ coll = [], H, halls = [] }) {
    const out = [], rec = { halls: [], buildings: 0, edges: 0, bands: 0 };
    if (!halls.length) { placeSteps.last = rec; return out; }
    for (const b of coll) {
      if (!isBldg(b) || !b.pts || b.bx || b.tank || b.ledge || b.in) continue;
      const h = halls.find(q => b.x1 >= Mmin(...q.P.filter((_, i) => !(i & 1))) - 5 && b.x0 <= Mmax(...q.P.filter((_, i) => !(i & 1))) + 5 && b.z1 >= Mmin(...q.P.filter((_, i) => i & 1)) - 5 && b.z0 <= Mmax(...q.P.filter((_, i) => i & 1)) + 5 && owns(b, q));
      if (!h) continue;
      rec.halls.push(h.name); rec.buildings++;
      const P = b.pts, n = P.length >> 1, top = b.top;
      let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; } cx /= n; cz /= n;
      for (let i = 0; i < n; i++) {
        const ax = P[i * 2], az = P[i * 2 + 1], bx = P[((i + 1) % n) * 2], bz = P[((i + 1) % n) * 2 + 1], len = Mhypot(bx - ax, bz - az);
        if (len < 1) continue;
        const ux = (bx - ax) / len, uz = (bz - az) / len;
        let nx = uz, nz = -ux;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        // 바깥: 변 가운데 0.3 m 바깥이 건물 밖인 쪽
        if (pip(mx + nx * 0.3, mz + nz * 0.3, P)) { nx = -nx; nz = -nz; }
        const yaw = Matan2(nx, nz), g = Mmin(H(ax, az), H(bx, bz));
        if (!(top - g > 2)) continue;
        const pane = (t, d, y, s, col) => out.push(col ? { t, x: mx + nx * d, y, z: mz + nz * d, yaw, s, col } : { t, x: mx + nx * d, y, z: mz + nz * d, yaw, s });
        pane(0, OUT, (g - 0.2 + top) / 2, [len + 0.12, top - g + 0.2, 0.08], WALL);
        rec.edges++;
        if (len >= 1.6) for (let y = g + 2.2; y + 0.7 <= top - 1.5; y += BAND) { pane(1, OUT + 0.045, y, [len - 0.8, 1.4, 0.01]); rec.bands++; }
        if (len >= 6 && top - g > 4) { pane(1, OUT + 0.045, g + 1.6, [len - 2, 2.6, 0.01]); rec.bands++; }
      }
    }
    placeSteps.last = rec;
    return out;
  }
  const MAX = [3000, 6000];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const scene = o.scene;
    const gm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...GLASS), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gm, MAX[1]);
    glass.name = 'station-skin-glass'; glass.count = 0; glass.visible = false; scene.add(glass);
    let halls = null, src = null, all;
    // 역 자료(bldg-a): 받기 전엔 compute가 기다림, 없거나 못 받으면 빈 목록
    loadRows().then(rows => { halls = hallsOf(rows); });
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0] + MAX[1], radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { while (!halls) yield 'wait'; return isKr(o, ctx.tx, ctx.tz) ? placeSteps({ ...ctx, halls }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { scene.remove(glass); glass.dispose(); glass.geometry.dispose(); gm.dispose(); },
    });
    api.mesh.name = 'station-skins';
    api.meshes = all = [api.mesh, glass];
    const up = api.update;
    api.update = (t, p) => { up(t, p); src ||= scene.getObjectByName?.('streetlight-pools') || null; gm.emissiveIntensity = GLOW * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { hallsOf, placeSteps, place: o => placeSteps(o), create };
}
