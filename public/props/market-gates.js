// 지방 큰 전통시장 입구 간판 문(대구 서문시장, 부산 국제시장, 광주 양동시장, 대전 중앙시장): 골목 어귀 양 기둥 + 큰 간판 보(시장 이름 글, 앞뒤) + 지붕 판 + 얕은 아치 띠
//   시장 이름은 공공 장소 이름(일반 글꼴, 로고 없음). 모양,색,높이는 절차적 추정(실측 아님)
// 자리(public/props/market-gates-data.js, scripts/bake-market-gates.mjs): 시장 범위(OSM 면 30 m 둘레, 없으면 public/props/market-arcades.js 원 + 20 m) 안,
//   좁은 골목(등급 3~5, 폭 ≤ 8 m, 다리 아님) 끝이 큰 길(등급 ≤ 2 또는 폭 > 8 m) 위인 어귀에서 골목 안으로 큰 길 반폭 + 2.5 m, 시장마다 큰 길이 넓은 순 5곳(40 m 간격)
// 문(골목 방향 u = 시장 안쪽, 가로 n; 골목 반폭 hw, 문 폭 W = 2(hw + 0.6)):
//   기둥 2: n 쪽 ±(hw + 0.6), 0.55 × 0.55, 건물 안이거나 차도(등급 ≤ 5) 0.2 m 안이면 hw + 0.35로 당겨 봄, 그래도 안 되면 문 없음
//   보 밑 높이 b: 양옆(hw + 0.5 ~ + 6 m)에 건물이 둘 다 있으면 아케이드 높이(public/props/market-arcades.js와 같은 규칙: min(옥상 최저 − 0.6, 지반 + 7.5))와 지붕 솟음 위 + 0.4,
//     아케이드가 안 생기는 곳(그 높이 < 지반 + 4.2, 한쪽 건물 없음)은 지반 + 5.0. 지반 + 9.5까지
//   간판 보 (W + 0.55) × 1.6 × 0.45(짙은 파랑), 이름 판 앞뒤(흰 글자, 폭 min(W − 0.2, 6.4), 4.2 : 1), 지붕 판 (W + 1.3) × 0.16 × 0.75, 아치 띠 6토막(솟음 min(1.6, 0.14 W)), 기둥,지붕,아치 짙은 붉은색
// 이름 판은 보 앞뒤 면에서 1.2 cm 앞: 멀리서 보 면과 깊이가 겹쳐 글 획이 빠지던 것(gpu-a shots-1213-b 3, 서문시장 둘째 문 뒷면 '서무 :')을
//   이름 판 재질 polygonOffset(−2, −8)으로 판을 깊이상 앞으로(재질 속성만, 새 재질 아님)
// 메시 2개(DC +2): 0 단위 상자(Lambert + instanceColor), 1 이름 판(아틀라스 4칸 + morph). 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 밤: 이름 판 재질 발광 = 따뜻한 흰빛 × 0.85 × 길 가로등 웅덩이(streetlight-pools) uGlow(public/props/civic-sites.js와 같음), 새 재질 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { MARKET_GATES } from './market-gates-data.js';
// 올린 뒤에는 캔버스 픽셀을 놓는다(다시 그리지 않는 고정 아틀라스, iOS에서는 캔버스가 GPU 메모리를 따로 잡는다)
const relCv = t => (t && (t.onUpdate = () => { t.onUpdate = null; if (t.image) t.image.width = t.image.height = 1; }), t);
export const NAMES = ['서문시장', '국제시장', '양동시장', '중앙시장'];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, sin: Msin, cos: Mcos } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const RED = lin([0.55, 0.14, 0.11]), BLUE = lin([0.1, 0.2, 0.45]), WHITE = [1, 1, 1];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 청크 키 → [[x, z, yaw, hw, 시장]]
  const BY = new Map();
  for (const g of MARKET_GATES) { const k = Mfloor(g[0] / 500) + ',' + Mfloor(g[1] / 500); (BY.get(k) || BY.set(k, []).get(k)).push(g); }
  const gatesOf = (tx, tz) => BY.get(tx + ',' + tz) || [];
  // 반환 [{ t: 0 상자 / 1 이름 판, x, y, z, yaw, s, col, rl(로컬 z축 돌림, 아치), g(이름 번호) }], 기록 placeGates.last = [{ m, x, z, W, b, g0, arc }]
  // list: 이 청크 문 목록(기본 = market-gates-data.js), public/props/market-streets.js가 자갈치,대인시장 문을 같은 모양으로 그릴 때 넘김
  function placeGates({ tx, tz, bAt, rd, H }, list = gatesOf(tx, tz)) {
    const out = [], rec = [];
    const inB = (x, z) => bAt(x, z).filter(o => isBldg(o) && pip(x, z, o.pts));
    for (const [gx, gz, yaw, hw, m] of list) {
      // u = 골목 방향(시장 안쪽), n = 로컬 x(가로)
      const ux = Msin(yaw), uz = Mcos(yaw), nx = uz, nz = -ux;
      let e = null;
      for (const d of [hw + 0.6, hw + 0.35]) if ([1, -1].every(sd => { const x = gx + nx * d * sd, z = gz + nz * d * sd; return !inB(x, z).length && !rd(x, z, 0.2, 5); })) { e = d; break; }
      if (e === null) continue;
      const W = 2 * e, P = [1, -1].map(sd => [gx + nx * e * sd, gz + nz * e * sd]);
      const g0 = Mmax(H(gx, gz), ...P.map(([x, z]) => H(x, z)));
      // 양옆 건물(아케이드 규칙): 0.5 m마다 처음 건물 안인 점의 옥상
      const side = sd => { for (let d = hw + 0.5; d <= hw + 6 + 1e-9; d += 0.5) { const hit = inB(gx + nx * d * sd, gz + nz * d * sd); if (hit.length) return Mmin(...hit.map(o => o.top)); } return null; };
      const a = side(1), c = a !== null ? side(-1) : null;
      let b = g0 + 5, arc = false;
      if (a !== null && c !== null) { const y = Mmin(Mmin(a, c) - 0.6, g0 + 7.5); if (y >= g0 + 4.2) { b = Mmax(b, y + Mmin(W, 6) * 0.18 + 0.4); arc = true; } }
      b = Mmin(b, g0 + 9.5);
      const box = (lx, y, lz, s, col, rl) => out.push({ t: 0, x: gx + nx * lx + ux * lz, y, z: gz + nz * lx + uz * lz, yaw, s, col, ...(rl ? { rl } : {}) });
      const top = b + 1.6;
      for (const sd of [1, -1]) box(e * sd, (g0 + top) / 2, 0, [0.55, top - g0, 0.55], RED);
      box(0, b + 0.8, 0, [W + 0.55, 1.6, 0.45], BLUE);
      box(0, top + 0.08, 0, [W + 1.3, 0.16, 0.75], RED);
      // 아치 띠: 지붕 판 위 y = top + 0.16 + rs(1 − 4u²), u = −0.5 ~ 0.5 를 6토막
      const AW = W + 1.3, rs = Mmin(1.6, 0.14 * W);
      for (let j = 0; j < 6; j++) {
        const u0 = -0.5 + j / 6, u1 = u0 + 1 / 6, y0 = rs * (1 - 4 * u0 * u0), y1 = rs * (1 - 4 * u1 * u1), um = (u0 + u1) / 2, dx = AW / 6, dy = y1 - y0;
        box(AW * um, top + 0.16 + 0.11 + (y0 + y1) / 2, 0, [Mhypot(dx, dy) + 0.04, 0.22, 0.5], RED, Matan2(dy, dx));
      }
      // 이름 판 앞(바깥, −u 쪽을 봄)과 뒤(+u)
      const pw = Mmin(W - 0.2, 6.4);
      for (const sd of [-1, 1]) out.push({ t: 1, x: gx + ux * 0.237 * sd, y: b + 0.8, z: gz + uz * 0.237 * sd, yaw: sd < 0 ? yaw + Math.PI : yaw, s: [pw, pw / 4.2, 1], col: WHITE, g: m });
      rec.push({ m, x: gx, z: gz, W, b, g0, arc, e });
    }
    placeGates.last = rec;
    return out;
  }
  // 이름 판 4장(아틀라스 4 × 1 칸, 칸 256 × 64), 원점에 접고 morph k가 k번 판만 펼침(civic-sites.js와 같은 방법)
  const AW = 1024, AH = 64, CW = 256, NW = NAMES.length;
  function buildTextGeometry() {
    const m = mergeParts(NAMES.map(() => [new THREE.PlaneGeometry(1, 1), [1, 1, 1]]));
    const U = new Float32Array(m.attributes.position.count * 2);
    for (let k = 0; k < NW; k++) for (let i = 0; i < 4; i++) { const x = i & 1, y = i < 2 ? 1 : 0; U[(k * 4 + i) * 2] = (k * CW + x * CW) / AW; U[(k * 4 + i) * 2 + 1] = y; }
    m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const p = m.attributes.position;
    m.morphAttributes.position = NAMES.map((_, k) => { const a = p.clone(); for (let i = 0; i < a.count; i++) if ((i >> 2) !== k) a.setXYZ(i, 0, 0, 0); return a; });
    p.array.fill(0); m.morphTargetsRelative = true;
    return m;
  }
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = AW; cv.height = AH;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 46px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    NAMES.forEach((wd, k) => c.fillText(wd, k * CW + CW / 2, AH / 2 + 2, CW - 20));
    return relCv(new THREE.CanvasTexture(cv));
  }
  const MAX = [600, 80], NIGHT = 0.85, NIGHTC = [1, 0.88, 0.7];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mo = { morphTargetInfluences: Array(NW).fill(0) };
    const txt = new THREE.InstancedMesh(buildTextGeometry(), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), MAX[1]);
    txt.setColorAt(0, C.set(1, 1, 1)); txt.setMorphAt(0, mo); txt.morphTexture.needsUpdate = true; txt.count = 0;
    txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    let all = null;
    const draw = placed => {
      const n = [0, 0];
      for (const it of placed) {
        if (n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        Q.setFromAxisAngle(UP, it.yaw); if (it.rl) Q.multiply(QR.setFromAxisAngle(FZ, it.rl));
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
        if (it.t) { mo.morphTargetInfluences.fill(0)[it.g] = 1; m.setMorphAt(i, mo); }
      }
      all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.morphTexture) m.morphTexture.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
    };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0] + MAX[1], radius: [700, 420], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? placeGates(ctx) : []; }, write: () => {},
      onRebuild: placed => draw(placed),
      onDispose: () => { o.scene.remove(txt); txt.dispose(); txt.geometry.dispose(); txt.material.map.dispose(); txt.material.dispose(); },
    });
    api.meshes = all = [api.mesh, txt];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): market-gates = 기둥,보,지붕,아치 상자, market-gates-text = 이름 판
    api.mesh.name = 'market-gates'; txt.name = 'market-gates-text';
    const tm = txt.material, up = api.update;
    tm.emissive.setRGB(...NIGHTC);
    let src = null;
    api.update = (dt, p) => { up(dt, p); src ||= o.scene.getObjectByName?.('streetlight-pools') || null; tm.emissiveIntensity = NIGHT * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { placeGates, gatesOf, buildTextGeometry, create, NAMES };
}
