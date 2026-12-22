// [BLDG-D] 지방 역 앞 표지,택시 승차장,버스 정류장(gpu-a shots-1214-o 구미 2: 36.12778,128.33098 역 광장에 택시 줄,버스 정류장,역 이름 없음;
//   shots-1214-p 강릉 1,2: 37.76406,128.89916 '강릉역' 간판이 보통 상가 모퉁이뿐, 역 둘레 빈 판). 절차적 추정(실측 아님: 승차장,정류장,표지 자리 데이터 없음)
//   역 건물(대합실,지붕)은 bldg-a station-halls(V75, KTX역만: 강릉 포함, 구미 아님). 이 모듈은 그 건물과 따로 서는 땅 소품만(건물 판 글 없음)
// 자리 = STATIONS 기준점(촬영 자리, 위도,경도)에서:
//   1. 역 이름 표지(세움 간판): 기준점에서 1.5 m 고리(16방향)로 0 ~ 40 m 바깥으로 찾아 처음 맞는 자리. 판 3.4 × 1.0 m(짙은 남색, 지반 + 1.6 ~ 2.6 m) + 기둥 둘 + 돌 받침,
//      앞뒤 이름 판(흰 글자). 판 면은 가장 가까운 길(등급 ≤ 9)을 봄. 맞음 = 받침 네 모서리,가운데가 건물 밖이고 길 0.8 m 밖
//   2. 택시 승차장: 기준점 RANGE m 안 길(등급 ≤ 4, 폭 ≥ 6 m, 다리 아님) 중 가장 가까운 선분, 기준점 쪽 보도(길 가장자리 + 1.0 m)를 따라 발 점에서 0, ±1.5, ±3, ... ±30 m 순서로
//      줄 울타리(기둥 둘 6 m 간격, 0.9 m 가로대, 노랑) + 표지 기둥(3.2 m, '택시' 판 앞뒤)이 맞는 첫 자리. 맞음 = 점들(과 둘레 0.3 m)이 건물 밖이고 차도(등급 ≤ 5) 0.2 m 밖, 역 이름 표지 SIGN_GAP m 밖
//   3. 버스 정류장: 같은 길(없으면 다음 길)에서 택시 자리와 25 m 이상 떨어진 첫 자리, 보도 쪽 지붕 쉼터(4 × 1.6 m: 지붕, 뒤 유리 판, 기둥 셋, 의자) + 표지 기둥('버스' 판)
// 기준점이 든 청크 하나만 계산(다른 청크는 빈 결과, 항목은 청크 밖 수십 m까지 갈 수 있음). 지방 청크(manifest에 없는 청크)만
// 메시 2개(DC +2, 빈 동안 숨김): 0 단위 상자(Lambert + instanceColor), 1 글 판(아틀라스 4칸 + morph, public/props/market-gates.js와 같은 방법). 충돌체 없음
// 밤: 글 판 발광 = market-gates.js와 같음(streetlight-pools uGlow × 0.85)
// 번들 밖 모듈(public/props, totalJS 밖): public/props/ktx-forecourts.js create가 같이 만듦
import { restCanvas } from '../lib/canvas-rest.js';
export const STATIONS = [
  { id: 'gumi', name: 0, lat: 36.12778, lon: 128.33098 },
  { id: 'gangneung', name: 1, lat: 37.76406, lon: 128.89916 },
];
export const LABELS = ['구미역', '강릉역', '택시', '버스'];
export const RANGE = 90, SEARCH = 40, BUS_GAP = 25, SIGN_GAP = 4;
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, sin: Msin, cos: Mcos, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const NAVY = lin([0.1, 0.16, 0.3]), STONE = lin([0.6, 0.58, 0.55]), POST = lin([0.3, 0.32, 0.35]), YEL = lin([0.92, 0.72, 0.1]), ROOF = lin([0.25, 0.27, 0.3]), GLASS = lin([0.62, 0.72, 0.78]), WOOD = lin([0.56, 0.4, 0.25]), TAXI = lin([0.95, 0.7, 0.1]), BUS = lin([0.1, 0.35, 0.65]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const stationsOf = O => STATIONS.map(s => ({ ...s, x: (s.lon - O.lon) * O.kx, z: -(s.lat - O.lat) * O.kz }));
  const segFoot = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)); return { t, x: ax + dx * t, z: az + dz * t, d: Mhypot(x - ax - dx * t, z - az - dz * t) }; };
  // 반환 [{ t: 0 상자 / 1 글 판, x, y, z, yaw, s, col | g(글 번호) }], 기록 placeSteps.last = { sign, taxi, bus }(각 { x, z } 또는 null)
  function placeSteps({ tx, tz, roads = [], bAt, rd, H, st }) {
    const out = [], rec = { sign: null, taxi: null, bus: null };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const S = st.find(s => Mfloor(s.x / 500) === tx && Mfloor(s.z / 500) === tz);
    if (!S) { placeSteps.last = rec; return out; }
    const segs = [];
    for (const r of roads) if (r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) segs.push({ r, a: r.pts[i - 1], b: r.pts[i] });
    // 상자(로컬 x = 가로 u, z = 앞 n): 가운데 (cx, cz), yaw
    const put = (cx, cz, yaw, lx, y, lz, s, col) => { const ux = Mcos(yaw), uz = -Msin(yaw), nx = Msin(yaw), nz = Mcos(yaw); out.push({ t: 0, x: cx + ux * lx + nx * lz, y, z: cz + uz * lx + nz * lz, yaw, s, col }); };
    const text = (cx, cz, yaw, lx, y, lz, w, h, g) => { const ux = Mcos(yaw), uz = -Msin(yaw), nx = Msin(yaw), nz = Mcos(yaw); for (const sd of [1, -1]) out.push({ t: 1, x: cx + ux * lx + nx * (lz + sd * 0.14), y, z: cz + uz * lx + nz * (lz + sd * 0.14), yaw: sd > 0 ? yaw : yaw + PI, s: [w, h, 1], g }); };
    // 1. 역 이름 표지
    const ring = [[0, 0]];
    for (let r = 1.5; r <= SEARCH + 1e-9; r += 1.5) for (let k = 0; k < 16; k++) ring.push([r * Mcos(k * PI / 8), r * Msin(k * PI / 8)]);
    for (const [dx, dz] of ring) {
      const x = S.x + dx, z = S.z + dz;
      let nr = null; for (const sg of segs) { const f = segFoot(x, z, ...sg.a, ...sg.b); if (!nr || f.d - sg.r.w / 2 < nr.d) nr = { d: f.d - sg.r.w / 2, x: f.x, z: f.z }; }
      const yaw = nr ? Matan2(nr.x - x, nr.z - z) : 0, ux = Mcos(yaw), uz = -Msin(yaw), nx = Msin(yaw), nz = Mcos(yaw);
      const ok = [[0, 0], [1.9, 0.5], [-1.9, 0.5], [1.9, -0.5], [-1.9, -0.5]].every(([a, b]) => { const px = x + ux * a + nx * b, pz = z + uz * a + nz * b; return !inB(px, pz) && !rd(px, pz, 0.8, 9); });
      if (!ok) continue;
      const g = Mmin(...[[1.9, 0.5], [-1.9, 0.5], [1.9, -0.5], [-1.9, -0.5]].map(([a, b]) => H(x + ux * a + nx * b, z + uz * a + nz * b)));
      put(x, z, yaw, 0, g + 0.2, 0, [3.8, 0.5, 1.0], STONE);
      for (const sd of [1, -1]) put(x, z, yaw, sd * 1.45, g + 1.55, 0, [0.22, 2.2, 0.22], POST);
      put(x, z, yaw, 0, g + 2.1, 0, [3.4, 1.0, 0.25], NAVY);
      text(x, z, yaw, 0, g + 2.1, 0, 3.0, 0.75, S.name);
      rec.sign = { x, z };
      break;
    }
    // 2,3. 길 고르기(가까운 순)
    const cand = segs.filter(sg => sg.r.c <= 4 && sg.r.w >= 6 && !sg.r.bridge).map(sg => ({ sg, f: segFoot(S.x, S.z, ...sg.a, ...sg.b) })).filter(c => c.f.d < RANGE).sort((p, q) => p.f.d - q.f.d);
    const along = (c, t, off) => {
      const [ax, az] = c.sg.a, [bx, bz] = c.sg.b, l = Mhypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l;
      let nx = -ez, nz = ex; if ((S.x - c.f.x) * nx + (S.z - c.f.z) * nz < 0) { nx = -nx; nz = -nz; }
      const k = c.f.t * l + t; if (k < 1 || k > l - 1) return null;
      const d = c.sg.r.w / 2 + off;
      return { x: ax + ex * k + nx * d, z: az + ez * k + nz * d, ex, ez, nx, nz, yaw: Matan2(nx, nz) };
    };
    const clear = pts => pts.every(([x, z]) => [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, b]) => !inB(x + a, z + b)) && !rd(x, z, 0.2, 5) && !(rec.sign && Mhypot(x - rec.sign.x, z - rec.sign.z) < SIGN_GAP));
    const ts = [0]; for (let t = 1.5; t <= 30 + 1e-9; t += 1.5) ts.push(t, -t);
    for (const c of cand) {
      if (rec.taxi) break;
      for (const t of ts) {
        const p = along(c, t, 1.0); if (!p) continue;
        const rail = [-3, 3].map(a => [p.x + p.ex * a + p.nx * 0.8, p.z + p.ez * a + p.nz * 0.8]), pole = [p.x + p.ex * 3.8, p.z + p.ez * 3.8];
        if (!clear([...rail, pole, [p.x + p.nx * 0.8, p.z + p.nz * 0.8]])) continue;
        // 표지 기둥 판은 길을 봄(yaw = 길 반대쪽 n의 반대 = 길 쪽), 줄 울타리는 길과 나란히
        const yaw = Matan2(-p.nx, -p.nz);
        for (const [x, z] of rail) { const g = H(x, z); out.push({ t: 0, x, y: g + 0.5, z, yaw, s: [0.08, 1.0, 0.08], col: YEL }); }
        const mx = p.x + p.nx * 0.8, mz = p.z + p.nz * 0.8, gm = H(mx, mz);
        out.push({ t: 0, x: mx, y: gm + 0.9, z: mz, yaw, s: [6, 0.06, 0.06], col: YEL });
        const g = H(...pole);
        out.push({ t: 0, x: pole[0], y: g + 1.6, z: pole[1], yaw, s: [0.1, 3.2, 0.1], col: POST });
        out.push({ t: 0, x: pole[0], y: g + 2.85, z: pole[1], yaw, s: [1.2, 0.55, 0.12], col: TAXI });
        text(pole[0], pole[1], yaw, 0, g + 2.85, 0, 1.0, 0.25, 2);
        rec.taxi = { x: p.x, z: p.z, c, t };
        break;
      }
    }
    for (const c of cand) {
      if (rec.bus) break;
      for (const t of ts) {
        const p = along(c, t, 1.9); if (!p) continue;
        if (rec.taxi && Mhypot(p.x - rec.taxi.x, p.z - rec.taxi.z) < BUS_GAP) continue;
        const pts = [[0, 0], [2.1, 0.9], [-2.1, 0.9], [2.1, -0.9], [-2.1, -0.9], [3.2, -0.9]].map(([a, b]) => [p.x + p.ex * a + p.nx * b, p.z + p.ez * a + p.nz * b]);
        if (!clear(pts)) continue;
        const yaw = Matan2(-p.nx, -p.nz), g = Mmin(...pts.slice(1, 5).map(([x, z]) => H(x, z)));
        const at = (a, b) => [p.x + p.ex * a - p.nx * b, p.z + p.ez * a - p.nz * b];
        // 쉼터 로컬: a = 길 따라(u), b = 길 쪽(앞, −n 방향이 +)
        const box = (a, b, y, s, col) => { const [x, z] = at(a, b); out.push({ t: 0, x, y: g + y, z, yaw, s, col }); };
        box(0, 0, 2.55, [4.2, 0.1, 1.8], ROOF);
        box(0, -0.75, 1.3, [4.0, 2.2, 0.05], GLASS);
        for (const a of [-1.95, 0, 1.95]) box(a, -0.75, 1.27, [0.08, 2.55, 0.08], POST);
        box(0, -0.45, 0.45, [2.4, 0.06, 0.42], WOOD);
        for (const a of [-1.0, 1.0]) box(a, -0.45, 0.22, [0.06, 0.44, 0.36], POST);
        const [sx, sz] = at(3.2, 0.9), gs = H(sx, sz);
        out.push({ t: 0, x: sx, y: gs + 1.6, z: sz, yaw, s: [0.1, 3.2, 0.1], col: POST });
        out.push({ t: 0, x: sx, y: gs + 2.85, z: sz, yaw, s: [1.2, 0.55, 0.12], col: BUS });
        text(sx, sz, yaw, 0, gs + 2.85, 0, 1.0, 0.25, 3);
        rec.bus = { x: p.x, z: p.z };
        break;
      }
    }
    if (rec.taxi) rec.taxi = { x: rec.taxi.x, z: rec.taxi.z };
    placeSteps.last = rec;
    return out;
  }
  const AW = 1024, AH = 64, CW = 256, NW = LABELS.length;
  function buildTextGeometry() {
    const m = mergeParts(LABELS.map(() => [new THREE.PlaneGeometry(1, 1), [1, 1, 1]]));
    const U = new Float32Array(m.attributes.position.count * 2);
    for (let k = 0; k < NW; k++) for (let i = 0; i < 4; i++) { const x = i & 1, y = i < 2 ? 1 : 0; U[(k * 4 + i) * 2] = (k * CW + x * CW) / AW; U[(k * 4 + i) * 2 + 1] = y; }
    m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const p = m.attributes.position;
    m.morphAttributes.position = LABELS.map((_, k) => { const a = p.clone(); for (let i = 0; i < a.count; i++) if ((i >> 2) !== k) a.setXYZ(i, 0, 0, 0); return a; });
    p.array.fill(0); m.morphTargetsRelative = true;
    return m;
  }
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = AW; cv.height = AH;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 46px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    LABELS.forEach((wd, k) => c.fillText(wd, k * CW + CW / 2, AH / 2 + 2, CW - 20));
    const t = restCanvas(new THREE.CanvasTexture(cv));
    return t;
  }
  const MAX = [200, 16], NIGHT = 0.85, NIGHTC = [1, 0.88, 0.7];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Sv = new THREE.Vector3(), C = new THREE.Color();
    const mo = { morphTargetInfluences: Array(NW).fill(0) };
    const txt = new THREE.InstancedMesh(buildTextGeometry(), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), MAX[1]);
    txt.setMorphAt(0, mo); txt.morphTexture.needsUpdate = true; txt.count = 0; txt.visible = false;
    txt.name = 'station-fronts-text'; txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    const O = o.manifest?.origin, st = O ? stationsOf(O) : [];
    let all;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { yield; return isKr(o, ctx.tx, ctx.tz) ? placeSteps({ ...ctx, st }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), Sv.set(...it.s)));
          if (it.t) { mo.morphTargetInfluences.fill(0); mo.morphTargetInfluences[it.g] = 1; m.setMorphAt(i, mo); } else m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.morphTexture) m.morphTexture.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { o.scene.remove(txt); txt.dispose(); txt.geometry.dispose(); txt.material.map.dispose(); txt.material.dispose(); },
    });
    api.mesh.name = 'station-fronts';
    api.meshes = all = [api.mesh, txt];
    const tm = txt.material, up = api.update;
    tm.emissive.setRGB(...NIGHTC);
    let src = null;
    api.update = (dt, p) => { up(dt, p); src ||= o.scene.getObjectByName?.('streetlight-pools') || null; tm.emissiveIntensity = NIGHT * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { stationsOf, placeSteps, place: o => placeSteps(o), create, buildTextGeometry };
}
