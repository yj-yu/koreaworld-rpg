// 한강 본류 실시간 물결 셰이더 + 서울 한강 교량 27개 3D (주간 3 · 노을/야간 4 Draw Calls)
// [R09] 교량 야간 경관 라인 조명(1 call, 주간 숨김) + 수면 교량 조명 반사 띠·노을 윤슬 강화(셰이더, 0 call), 저사양은 둘 다 생략
// [SENTINEL-10] 교량은 src/han-bridge-data.js 지형 접합 프로파일(시점램프→수평상판→종점램프)로 스윕 생성
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { HAN_RIVER_SPINE } from './han-bridges-src.js';
import { HAN_BRIDGE_PROFILES, deckYAt } from './han-geo.js';

export { HAN_RIVER_SPINE };
export { HAN_BRIDGES } from './han-bridges-src.js'; // 빌드 스크립트용 양단 좌표 — 브라우저 번들에선 미사용(트리셰이킹)
// [JS-DIET] 교량 이름(HAN_BRIDGES[i][0], HAN_BRIDGE_PACKED와 같은 순서)만 브라우저에서 쓰므로 public/data/world-static.json(hanBridgeNames)으로
// 부팅 시 setHanBridgeNames()로 주입(buildHanRiverSystem 호출 전). 순서 일치는 tests/han-bridges.mjs가 검증.
let BRIDGE_NAMES = [];
export function setHanBridgeNames(list) {
  BRIDGE_NAMES = Array.isArray(list) ? list : [];
  return BRIDGE_NAMES;
}

// [R09] 교량별 야간 경관 조명 색 (공개 야경 사진 기반 양식화 — 실제 연출 프로그램·색 순서는 추정, 철교 4개는 제외)
const BRIDGE_LIGHT = {
  '반포대교': 'rainbow', '성수대교': [0xb06cff, 0x3fd6ff], '올림픽대교': [0xffd27a, 0xfff2d0], '가양대교': [0x3f9bff, 0x7cc4ff],
  '동작대교': [0xffb45c, 0xffd79a], '한강대교': [0xffc46b, 0xffe2a8], '성산대교': [0x6fe3c8, 0xffffff], '방화대교': [0x4fd0ff, 0xffffff],
  '월드컵대교': [0xffffff, 0x8fd0ff], '마포대교': [0xe8f2ff, 0x9cc8ff], '청담대교': [0x58e0a0, 0xc8ffe8], '잠실대교': [0xff8a5c, 0xffd0a0],
  '영동대교': [0xff6fa8, 0xffc8dc], '동호대교': [0xffa64d, 0xffe0b0],
};
const RAIL = /철교$/;
const _lc = new THREE.Color(), _lc2 = new THREE.Color();
function bridgeLightColor(name, s, len) {
  const p = BRIDGE_LIGHT[name];
  if (p === 'rainbow') return _lc.setHSL((s / len) * 0.85 % 1, 0.9, 0.6);
  if (p) return _lc.setHex(p[0]).lerp(_lc2.setHex(p[1]), 0.5 + 0.5 * Math.sin(s * 0.02));
  return _lc.setHex(0xffe3b0);
}

function createWaterMaterial(lit) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.3, 0.7, 0.5).normalize() },
      uWaterDeep: { value: new THREE.Color(0x163c58) },
      uWaterShallow: { value: new THREE.Color(0x286487) },
      uSkyTint: { value: new THREE.Color(0x9ec5e6) },
      uSunColor: { value: new THREE.Color(0xfff1d6) },
      uGlint: { value: 0.85 },   // 태양 윤슬 강도 (노을 강화)
      uRefl: { value: 0 },        // 교량 조명 반사 (노을 0.5 · 야간 1 · 저사양/주간 0)
      uBrA: { value: new Float32Array(lit.flatMap(l => l.a)) }, // vec4[NB] 평탄 배열: x1, z1, ux, uz
      uBrB: { value: new Float32Array(lit.flatMap(l => l.b)) }, // 수면 구간 s0, s1, 반폭, 무지개 플래그
      uBrC: { value: new Float32Array(lit.flatMap(l => l.c)) }, // vec3[NB] 대표색
    },
    defines: { NB: lit.length },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterShallow;
      uniform vec3 uSkyTint;
      uniform vec3 uSunColor;
      uniform float uGlint, uRefl;
      uniform vec4 uBrA[NB];
      uniform vec4 uBrB[NB];
      uniform vec3 uBrC[NB];
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 0.045;
        float w1 = sin(p.x * 1.7 + uTime * 1.15 + sin(p.y * 0.9)) * 0.5 + 0.5;
        float w2 = cos(p.y * 2.3 - uTime * 0.92 + cos(p.x * 1.1)) * 0.5 + 0.5;
        float wave = (w1 + w2) * 0.5;

        vec3 N = normalize(vec3(
          (w1 - 0.5) * 0.14,
          1.0,
          (w2 - 0.5) * 0.14
        ));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0);
        // 넓은 윤슬 띠 (노을 저고도 태양 반사 기둥)
        float glint = pow(max(dot(N, H), 0.0), 18.0) * smoothstep(0.35, 0.9, w1 * w2 + 0.4);

        vec3 base = mix(uWaterDeep, uWaterShallow, wave * 0.45);
        vec3 col = mix(base, uSkyTint, clamp(fresnel * (0.72 + uRefl * 0.18), 0.0, 0.86));
        col += uSunColor * (spec * uGlint + glint * uGlint * 0.35);
        if (uRefl > 0.0) {
          // 교량 조명 반사: 난간등(16m 간격)마다 카메라 쪽으로 길게 늘어나는 물결 흔들림 기둥 (수면 구간만, 미분 기반 앤티에일리어싱)
          vec2 cam = cameraPosition.xz;
          vec3 acc = vec3(0.0);
          for (int i = 0; i < NB; i++) {
            vec2 o = uBrA[i].xy, u = uBrA[i].zw;
            vec2 rel = vWorldPos.xz - o;
            float s = dot(rel, u);
            if (s < uBrB[i].x || s > uBrB[i].y) continue;
            vec2 nrm = vec2(-u.y, u.x);
            float lat = dot(rel, nrm), side = dot(cam - o, nrm);
            float d = max(abs(lat) - uBrB[i].z, 0.0);
            if (d > 160.0) continue;
            float toward = step(0.0, lat * side);            // 카메라와 같은 쪽 수면만 길게
            float L = mix(8.0, 22.0 + clamp(abs(side) * 0.1, 0.0, 90.0), toward);
            float sp = (s + (w1 - w2) * 3.5) / 16.0;
            float aa = clamp(fwidth(sp) * 1.5, 0.0, 1.0);
            float pk = mix(pow(0.5 + 0.5 * cos(sp * 6.2832), 6.0), 0.25, aa);
            float br = 0.5 + 0.5 * sin(d * 0.32 - uTime * 1.7 + w1 * 5.0);
            br = mix(smoothstep(0.15, 0.85, br), 0.5, clamp(fwidth(d * 0.32) * 1.5, 0.0, 1.0));
            vec3 c = uBrB[i].w > 0.5 ? clamp(abs(mod((s - uBrB[i].x) / (uBrB[i].y - uBrB[i].x) * 5.1 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0) : uBrC[i];
            acc += c * exp(-d / L) * (0.3 + 0.7 * toward) * pk * (0.45 + 0.55 * br);
          }
          col += acc * uRefl * 2.2;
        }
        gl_FragColor = vec4(col, 0.96);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

function buildRiverGeometry(origin, waterY) {
  const toX = lon => (lon - origin.lon) * origin.kx;
  const toZ = lat => -(lat - origin.lat) * origin.kz;
  const pts = HAN_RIVER_SPINE.map(([lat, lon, w]) => [toX(lon), toZ(lat), w]);
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz, nz = dx, hw = pts[i][2] * 0.5;
    pos.push(pts[i][0] + nx * hw, waterY, pts[i][1] + nz * hw);
    pos.push(pts[i][0] - nx * hw, waterY, pts[i][1] - nz * hw);
    if (i > 0) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function addOrientedBox(list, cx, cy, cz, w, h, d, yaw) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateY(yaw);
  g.translate(cx, cy, cz);
  list.push(g);
}

// 교량 축(b.x1,z1 + u·s + n·lat)을 따라 상면 고도 knot [[s, yTop], ...]로 직사각 단면 스윕 (BoxGeometry와 병합 호환: position/normal/uv + index)
function sweepSection(list, b, knots, halfW, thick, latOff = 0) {
  const nx = -b.uz, nz = b.ux;
  const pos = [], nor = [], uv = [], idx = [];
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
  const quad = (A, B, Cc, Dd, hint) => {
    _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    _b.set(Dd[0] - A[0], Dd[1] - A[1], Dd[2] - A[2]);
    _n.crossVectors(_a, _b).normalize();
    let q = [A, B, Cc, Dd];
    if (_n.x * hint[0] + _n.y * hint[1] + _n.z * hint[2] < 0) { q = [A, Dd, Cc, B]; _n.negate(); }
    const o = pos.length / 3;
    for (const v of q) { pos.push(v[0], v[1], v[2]); nor.push(_n.x, _n.y, _n.z); uv.push((v[0] + v[2]) * 0.05, v[1] * 0.05); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const corners = ([s, y]) => {
    const cx = b.x1 + b.ux * s + nx * latOff, cz = b.z1 + b.uz * s + nz * latOff;
    return {
      lt: [cx + nx * halfW, y, cz + nz * halfW], rt: [cx - nx * halfW, y, cz - nz * halfW],
      lb: [cx + nx * halfW, y - thick, cz + nz * halfW], rb: [cx - nx * halfW, y - thick, cz - nz * halfW],
    };
  };
  const K = knots.map(corners);
  for (let i = 0; i + 1 < K.length; i++) {
    const p = K[i], q = K[i + 1];
    quad(p.lt, q.lt, q.rt, p.rt, [0, 1, 0]);
    quad(p.lb, q.lb, q.rb, p.rb, [0, -1, 0]);
    quad(p.lt, q.lt, q.lb, p.lb, [nx, 0, nz]);
    quad(p.rt, q.rt, q.rb, p.rb, [-nx, 0, -nz]);
  }
  const s0 = K[0], s1 = K[K.length - 1];
  quad(s0.lt, s0.rt, s0.rb, s0.lb, [-b.ux, 0, -b.uz]);
  quad(s1.lt, s1.rt, s1.rb, s1.lb, [b.ux, 0, b.uz]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  list.push(g);
}

const deckKnots = d => {
  const k = [[d.sA, d.yA]];
  if (d.sa > d.sA + 0.1) k.push([d.sa, d.D]);
  if (d.sb > d.sa + 0.1) k.push([d.sb, d.D]);
  if (d.sB > d.sb + 0.1) k.push([d.sB, d.yB]);
  return k;
};

export function buildHanRiverSystem(scene, origin, waterY = 3.55) {
  const group = new THREE.Group();
  group.name = 'han-river-system';

  // [R09] 반사 대상 교량 (철교 제외): 축 원점·방향, 수면 구간(상판 수평부), 상판 반폭, 대표색
  const lit = [];
  HAN_BRIDGE_PROFILES.forEach((b, i) => {
    const name = BRIDGE_NAMES[i], U = b.decks[0];
    if (RAIL.test(name)) return;
    const mid = (U.sa + U.sb) * 0.5, c = bridgeLightColor(name, mid, U.sB - U.sA);
    lit.push({ a: [b.x1, b.z1, b.ux, b.uz], b: [U.sa, U.sb, b.w * 0.5, BRIDGE_LIGHT[name] === 'rainbow' ? 1 : 0], c: [c.r, c.g, c.b] });
  });

  // 1) 한강 본류 실시간 물결 셰이더 (1 Draw Call)
  const waterMat = createWaterMaterial(lit);
  const riverMesh = new THREE.Mesh(buildRiverGeometry(origin, waterY), waterMat);
  riverMesh.renderOrder = 1;
  group.add(riverMesh);

  // 2) 서울 한강 교량 27개 통합 메쉬 (상판·램프·교각 1 Draw Call + 난간 조명·아치·주탑 1 Draw Call)
  //    ① 양단 램프: 10m DEM 접지점까지 5~13% 경사로 하강(언덕이면 사면 매입) → 공중 절단/언덕 단절 제거
  //    ③ 세빛섬 등 수상 랜드마크와 평면 이격(shift)은 오프라인 빌더에서 보정·검증
  const deckGeos = [];
  const accentGeos = [];
  const lightGeos = []; // [R09] 노을/야간 전용 경관 라인 조명 (정점색, 1 Draw Call)
  const paint = (g, name, b, len) => {
    const P = g.attributes.position, col = new Float32Array(P.count * 3);
    for (let k = 0; k < P.count; k++) {
      const c = bridgeLightColor(name, (P.getX(k) - b.x1) * b.ux + (P.getZ(k) - b.z1) * b.uz, len);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    lightGeos.push(g);
  };
  const lineGeo = (b, knots, halfW, thick, lat) => { const tmp = []; sweepSection(tmp, b, knots, halfW, thick, lat); return tmp[0]; };
  const fine = knots => { // 무지개·색 그라데이션용 40m 세분
    const out = [];
    for (let i = 0; i + 1 < knots.length; i++) {
      const [s0, y0] = knots[i], [s1, y1] = knots[i + 1], n = Math.max(1, Math.ceil((s1 - s0) / 40));
      for (let k = 0; k < n; k++) out.push([s0 + (s1 - s0) * k / n, y0 + (y1 - y0) * k / n]);
    }
    out.push(knots[knots.length - 1]);
    return out;
  };

  HAN_BRIDGE_PROFILES.forEach((b, bi) => {
    const name = BRIDGE_NAMES[bi], lights = !RAIL.test(name);
    const yaw = Math.atan2(b.ux, b.uz);
    const at = s => [b.x1 + b.ux * s, b.z1 + b.uz * s];
    const U = b.decks[0];

    for (const d of b.decks) {
      const knots = deckKnots(d);
      // 상판 (상면 = 프로파일 고도, 차량 bridgeSurfaceAt과 동일)
      sweepSection(deckGeos, b, knots, d.w * 0.5, d.t);
      // 양측 방호 난간 + 야간 경관 조명 띠 (상판 위 0.9m, 노면은 비움)
      const rk = knots.map(([s, y]) => [s, y + 0.9]);
      sweepSection(accentGeos, b, rk, 0.3, 0.9, d.w * 0.5 - 0.3);
      sweepSection(accentGeos, b, rk, 0.3, 0.9, -(d.w * 0.5 - 0.3));
      if (lights) {
        // 난간 상단 라인 조명 + 상판 외측 하단 띠 (수면 반사 원천), 양측
        const len = d.sB - d.sA, fk = fine(knots);
        for (const sgn of [1, -1]) {
          paint(lineGeo(b, fk.map(([s, y]) => [s, y + 1.15]), 0.16, 0.32, sgn * (d.w * 0.5 - 0.3)), name, b, len);
          paint(lineGeo(b, fk.map(([s, y]) => [s, y - 0.25]), 0.1, Math.min(0.9, d.t * 0.5), sgn * (d.w * 0.5 + 0.1)), name, b, len);
        }
      }

      // 교각: 수면·고수부지 구간 95m, 육상 램프 구간 40m 간격 (기초는 수면 아래 매입)
      const pierW = d.w * 0.65;
      const piers = [];
      for (let s = d.sa + 20; s < d.sb - 10; s += 95) piers.push(s);
      for (let s = d.sa - 40; s > d.sA + 12; s -= 40) piers.push(s);
      for (let s = d.sb + 40; s < d.sB - 12; s += 40) piers.push(s);
      for (const s of piers) {
        const top = deckYAt(d, s) - d.t;
        const bot = waterY - 2;
        if (top - bot < 1) continue;
        const [px, pz] = at(s);
        addOrientedBox(deckGeos, px, (top + bot) * 0.5, pz, pierW, top - bot, 4.5, yaw);
      }
    }

    // 상징 구조물 (사장교 주탑 / 아치 / 트러스) — 수면 구간 중앙 수평 상판 위
    const sm = (U.sa + U.sb) * 0.5, span = Math.max(60, U.sb - U.sa);
    const [mx, mz] = at(sm);
    const deckY = U.D;
    const w = b.w;
    if (b.style === 'cable') {
      // 올림픽대교·월드컵대교 주탑 실루엣
      addOrientedBox(accentGeos, mx, deckY + 34, mz, 5.5, 68, 5.5, yaw);
      addOrientedBox(accentGeos, mx, deckY + 52, mz, w * 0.9, 3.2, 4.0, yaw);
      if (lights) { // 주탑 정수리 횃불 조명 + 주탑 수직 라인
        const t = []; addOrientedBox(t, mx, deckY + 69.2, mz, 6.2, 2.4, 6.2, yaw);
        addOrientedBox(t, mx, deckY + 34, mz, 5.8, 66, 0.3, yaw); paint(t[0], name, b, 1); paint(t[1], name, b, 1);
      }
    } else if (b.style === 'arch') {
      // 방화·서강·한강·동작·성산대교 중앙 아치 실루엣
      const al = Math.min(220, span * 0.28), off = al * 0.43;
      addOrientedBox(accentGeos, mx, deckY + 18, mz, w * 0.92, 2.4, al, yaw);
      addOrientedBox(accentGeos, mx + b.ux * off, deckY + 9, mz + b.uz * off, w * 0.92, 18, 3.2, yaw);
      addOrientedBox(accentGeos, mx - b.ux * off, deckY + 9, mz - b.uz * off, w * 0.92, 18, 3.2, yaw);
      if (lights) { const t = []; addOrientedBox(t, mx, deckY + 19.3, mz, w * 0.94, 0.25, al, yaw); paint(t[0], name, b, U.sB - U.sA); }
    } else if (b.style === 'truss') {
      addOrientedBox(accentGeos, mx, deckY + 10, mz, w * 0.86, 1.6, span * 0.55, yaw);
      if (lights) { const t = []; addOrientedBox(t, mx, deckY + 10.9, mz, w * 0.88, 0.25, span * 0.55, yaw); paint(t[0], name, b, U.sB - U.sA); }
    }
  });

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x6f757c, roughness: 0.9, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    emissive: new THREE.Color(0xffe0a6),
    emissiveIntensity: 0.05,
    roughness: 0.45,
    metalness: 0.3,
  });

  if (deckGeos.length) {
    const mergedDeck = mergeGeometries(deckGeos);
    for (const g of deckGeos) g.dispose();
    const m = new THREE.Mesh(mergedDeck, deckMat);
    m.receiveShadow = true;
    group.add(m);
  }
  if (accentGeos.length) {
    const mergedAccent = mergeGeometries(accentGeos);
    for (const g of accentGeos) g.dispose();
    const m = new THREE.Mesh(mergedAccent, accentMat);
    group.add(m);
  }

  // [R09] 경관 라인 조명: 무광(MeshBasic) 정점색, 주간·저사양 visible=false → Draw Call 0
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  let lightMesh = null;
  if (lightGeos.length) {
    const merged = mergeGeometries(lightGeos);
    for (const g of lightGeos) g.dispose();
    lightMesh = new THREE.Mesh(merged, lightMat);
    lightMesh.name = 'han-bridge-lights';
    lightMesh.visible = false;
    lightMesh.castShadow = lightMesh.receiveShadow = false;
    group.add(lightMesh);
  }

  scene.add(group);

  return {
    group,
    bridgeCount: BRIDGE_NAMES.length,
    litBridgeCount: lit.length,
    lightMesh,
    // LRU/씬 해제 경로: 병합 지오메트리 3종 + 재질 3종 VRAM 회수
    dispose() {
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      waterMat.dispose(); deckMat.dispose(); accentMat.dispose(); lightMat.dispose();
      scene.remove(group);
    },
    update(elapsed, sunDir, todId, lowSpec = false) {
      waterMat.uniforms.uTime.value = elapsed;
      // [R09] 저사양: 반사 루프·라인 조명 생략 / 노을 0.55 · 야간 1.0
      const night = todId === 'night', dusk = todId === 'sunset';
      const lv = lowSpec ? 0 : night ? 1 : dusk ? 0.55 : 0;
      waterMat.uniforms.uRefl.value = lv;
      waterMat.uniforms.uGlint.value = dusk ? 1.6 : night ? 0.6 : 0.85;
      if (lightMesh) { lightMesh.visible = lv > 0; lightMat.color.setScalar(night ? 1 : 0.7); }
      if (sunDir) waterMat.uniforms.uSunDir.value.copy(sunDir);
      if (todId === 'night') {
        waterMat.uniforms.uWaterDeep.value.setHex(0x071324);
        waterMat.uniforms.uWaterShallow.value.setHex(0x102542);
        waterMat.uniforms.uSkyTint.value.setHex(0x1b3358);
        waterMat.uniforms.uSunColor.value.setHex(0x7ca2e0);
        accentMat.emissiveIntensity = 0.95;
      } else if (todId === 'sunset') {
        waterMat.uniforms.uWaterDeep.value.setHex(0x1d2d45);
        waterMat.uniforms.uWaterShallow.value.setHex(0x4a4350);
        waterMat.uniforms.uSkyTint.value.setHex(0xf2a06c);
        waterMat.uniforms.uSunColor.value.setHex(0xff9c52);
        accentMat.emissiveIntensity = 0.45;
      } else {
        waterMat.uniforms.uWaterDeep.value.setHex(0x163c58);
        waterMat.uniforms.uWaterShallow.value.setHex(0x286487);
        waterMat.uniforms.uSkyTint.value.setHex(0x9ec5e6);
        waterMat.uniforms.uSunColor.value.setHex(0xfff1d6);
        accentMat.emissiveIntensity = 0.05;
      }
    },
  };
}
