// 지방 큰 전통시장 입구 간판 문(대구 서문시장, 부산 국제시장과 수영팔도시장, 용호골목시장, 충무동해안시장, 광주 양동시장, 대전 중앙시장): 골목 어귀 양 기둥 + 큰 간판 보(시장 이름 글, 앞뒤) + 지붕 판 + 얕은 아치 띠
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
// 메시 2개(DC +2): 0 단위 상자(Lambert + instanceColor), 1 이름 판(아틀라스 8칸 + morph). 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 밤: 이름 판 재질 발광 = 따뜻한 흰빛 × 0.85 × 길 가로등 웅덩이(streetlight-pools) uGlow(public/props/civic-sites.js와 같음), 새 재질 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { placedBatches } from './placed-batches.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { MARKET_GATES } from './market-gates-data.js';
// 올린 뒤에는 캔버스 픽셀을 놓는다(다시 그리지 않는 고정 아틀라스, iOS에서는 캔버스가 GPU 메모리를 따로 잡는다)
export const NAMES = ['서문시장', '국제시장', '양동시장', '중앙시장', '수영팔도시장', '용호골목시장', '충무동해안시장'];

// Gate locations are estimates on lane centrelines near the market shops.
// Widths and bearings come from the Korea road tiles. The worker checks
// both posts against buildings and the carriageway before drawing.
export const GATES = [...MARKET_GATES,
  [188695.004, 266018.449, 1.374, 2.75, 4],
  [188310.727, 271740.386, -0.252, 2.9, 5],
  [180415.514, 274281.502, 3.113, 2.35, 6],
];

const paint = hex => [16, 8, 0].map(shift => (((hex >> shift) & 255) / 255) ** 2.2);
const steel = paint(0xaebfcb), cream = paint(0xffebc4), gold = paint(0xf2ab37);
const blue = paint(0x174988), red = paint(0xb72939), teal = paint(0x00988b);

// Local x crosses the street. All overhead parts stay above the same
// clearance plane as the other markets, including the lowest arch rib.
function busanEntrance(box, m, e, base, b, ground) {
  const width = 2 * e, top = b + 1.6;
  const span = (x, y, u, v, z, height, depth, color) =>
    box((x + u) / 2, (y + v) / 2, z, [Math.hypot(u - x, v - y) + .012, height, depth], color, Math.atan2(v - y, u - x));
  const curve = (radius, y, rise, depth, color) => {
    for (let i = -6; i < 6; i++) {
      const f = j => y + rise * (1 - j * j / 36);
      span(radius * i / 6, f(i), radius * (i + 1) / 6, f(i + 1), 0, .105, depth, color);
    }
  };
  for (const s of [-1, 1]) {
    const x = s * e, foot = ground(s) - .12;
    const post = m === 4 ? (s < 0 ? red : paint(0x81202b)) : steel;
    const size = m === 4 && s > 0 ? .24 : .46;
    box(x, (foot + b) / 2, 0, [size, b - foot, size], post);
    box(x, (foot + base + .52) / 2, 0, [.54, base + .52 - foot, .54], paint(0x435664));
    for (const y of [base + .55, b - .17]) box(x, y, 0, [size + .06, .12, size + .06], m === 5 ? teal : gold);
  }
  if (m === 4) {
    // Suyeong Paldo: dark wood fascia, red pylons and individual top lamps.
    box(0, b + .8, 0, [width + .65, 1.6, .45], paint(0x532f2a));
    for (const y of [b + .05, top - .05]) box(0, y, 0, [width + .75, .09, .54], paint(0xc7967b));
    for (let i = -3; i <= 3; i++) {
      const x = width * i / 7;
      box(x, top + .1, 0, [.09, .2, .12], steel);
      box(x, top + .24, 0, [.65, .12, .66], cream);
    }
  } else if (m === 5) {
    // Yongho: a barrel roof with standing seams and a projecting green valance.
    box(0, b + .8, 0, [width + .46, 1.6, .45], steel);
    box(0, b + .1, 0, [width + .8, .2, 1.38], teal);
    for (let j = -6; j <= 6; j++) {
      const h = .68 * (1 - j * j / 49);
      box(j * width / 13, top + h / 2, 0, [width / 13, h, .44], steel);
    }
    curve(e + .28, top, .73, 1.1, paint(0x778f91));
    for (let j = -5; j <= 5; j++) {
      const h = .7 * (1 - j * j / 36);
      box(j * e / 6, top + h / 2, 0, [.034, h, .454], paint(0x788b99));
    }
  } else {
    // Chungmu waterfront: a wave cornice, a sunrise ring and twin ribs.
    box(0, b + .8, 0, [width + .46, 1.6, .45], blue);
    for (const s of [-1, 1]) {
      // Blue collars above the head clearance, amber bands near the pavement.
      box(s * e, b - .63, 0, [.52, .63, .52], paint(0x147fa5));
      for (const h of [.88, 1.08]) box(s * e, base + h, 0, [.5, .08, .5], gold);
    }
    for (let i = 0; i < 16; i++) {
      const t = i * Math.PI / 8, u = t + Math.PI / 8;
      span(-1.36 + Math.cos(t), top + .84 + Math.sin(t), -1.36 + Math.cos(u), top + .84 + Math.sin(u), 0, .14, .18, red);
    }
    for (let i = -6; i < 6; i++) {
      const step = (e + .45) / 6, wave = j => top + .49 + .38 * Math.sin(j * Math.PI / 12);
      const h = wave(i + .5) - top;
      box((i + .5) * step, top + h / 2, 0, [step, h, .4], paint(0x3892ae));
      for (const offset of [0, .12]) span(i * step, wave(i) + offset, (i + 1) * step, wave(i + 1) + offset, 0, .13, .65, offset ? gold : red);
    }
    for (const lift of [.08, .21]) curve(e, b + lift, .22, .49, steel);
  }
}

export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, sin: Msin, cos: Mcos } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const RED = lin([0.55, 0.14, 0.11]), BLUE = lin([0.1, 0.2, 0.45]), WHITE = [1, 1, 1];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 청크 키 → [[x, z, yaw, hw, 시장]]
  const BY = new Map();
  for (const g of GATES) { const k = Mfloor(g[0] / 500) + ',' + Mfloor(g[1] / 500); (BY.get(k) || BY.set(k, []).get(k)).push(g); }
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
      if (m >= 4) {
        busanEntrance(box, m, e, g0, b, sd => H(gx + nx * e * sd, gz + nz * e * sd));
      } else {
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
      }
      // 이름 판 앞(바깥, −u 쪽을 봄)과 뒤(+u)
      const pw = Mmin(W - 0.2, 6.4);
      for (const sd of [-1, 1]) out.push({ t: 1, x: gx + ux * 0.237 * sd, y: b + (m === 6 ? 1.02 : m === 5 ? .94 : .8), z: gz + uz * 0.237 * sd, yaw: sd < 0 ? yaw + Math.PI : yaw, s: [pw, pw / 4.2, 1], col: WHITE, g: m });
      rec.push({ m, x: gx, z: gz, W, b, g0, arc, e });
    }
    placeGates.last = rec;
    return out;
  }
  // 이름 판 7장(아틀라스 8 × 1 칸, 칸 256 × 64), 원점에 접고 morph k가 k번 판만 펼침(civic-sites.js와 같은 방법)
  const NW = NAMES.length, CW = 256, AW = CW * 2 ** Math.ceil(Math.log2(NW)), AH = 64;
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
    NAMES.forEach((wd, k) => {
      const x = k * CW + CW / 2;
      c.fillStyle = '#fff';
      if (k === 5) {
        c.beginPath();
        c.ellipse(x, 32, 126, 30, 0, 0, 2 * Math.PI);
        c.fillStyle = '#1345a0'; c.fill();
        c.lineWidth = 3; c.strokeStyle = '#f2df9b'; c.stroke();
        c.fillStyle = '#fff';
      }
      if (k === 4) {
        for (const [start, offset] of [[0, -76], [2, 0], [4, 76]]) {
          c.fillStyle = start === 2 ? '#ffcc29' : '#fff';
          c.fillText(wd.slice(start, start + 2), x + offset, 34, 72);
        }
      } else c.fillText(wd, x, 34, k === 5 ? 193 : CW - 20);
    });
    return restCanvas(new THREE.CanvasTexture(cv));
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
      placedBatches(all, n);
      txt.visible = n[1] > 0;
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
