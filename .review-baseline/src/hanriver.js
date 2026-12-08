// 한강 본류 실시간 물결 셰이더 + 서울 한강 교량 27개 3D (단 3 Draw Calls)
// [SENTINEL-10] 교량은 src/han-bridge-data.js 지형 접합 프로파일(시점램프→수평상판→종점램프)로 스윕 생성
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { HAN_RIVER_SPINE, HAN_BRIDGES } from './han-bridges-src.js';
import { HAN_BRIDGE_PROFILES, deckYAt } from './han-geo.js';

export { HAN_RIVER_SPINE, HAN_BRIDGES };

function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.3, 0.7, 0.5).normalize() },
      uWaterDeep: { value: new THREE.Color(0x163c58) },
      uWaterShallow: { value: new THREE.Color(0x286487) },
      uSkyTint: { value: new THREE.Color(0x9ec5e6) },
      uSunColor: { value: new THREE.Color(0xfff1d6) },
    },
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

        vec3 base = mix(uWaterDeep, uWaterShallow, wave * 0.45);
        vec3 col = mix(base, uSkyTint, clamp(fresnel * 0.72, 0.0, 0.78));
        col += uSunColor * spec * 0.85;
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

  // 1) 한강 본류 실시간 물결 셰이더 (1 Draw Call)
  const waterMat = createWaterMaterial();
  const riverMesh = new THREE.Mesh(buildRiverGeometry(origin, waterY), waterMat);
  riverMesh.renderOrder = 1;
  group.add(riverMesh);

  // 2) 서울 한강 교량 27개 통합 메쉬 (상판·램프·교각 1 Draw Call + 난간 조명·아치·주탑 1 Draw Call)
  //    ① 양단 램프: 10m DEM 접지점까지 5~13% 경사로 하강(언덕이면 사면 매입) → 공중 절단/언덕 단절 제거
  //    ③ 세빛섬 등 수상 랜드마크와 평면 이격(shift)은 오프라인 빌더에서 보정·검증
  const deckGeos = [];
  const accentGeos = [];

  for (const b of HAN_BRIDGE_PROFILES) {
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
    } else if (b.style === 'arch') {
      // 방화·서강·한강·동작·성산대교 중앙 아치 실루엣
      const al = Math.min(220, span * 0.28), off = al * 0.43;
      addOrientedBox(accentGeos, mx, deckY + 18, mz, w * 0.92, 2.4, al, yaw);
      addOrientedBox(accentGeos, mx + b.ux * off, deckY + 9, mz + b.uz * off, w * 0.92, 18, 3.2, yaw);
      addOrientedBox(accentGeos, mx - b.ux * off, deckY + 9, mz - b.uz * off, w * 0.92, 18, 3.2, yaw);
    } else if (b.style === 'truss') {
      addOrientedBox(accentGeos, mx, deckY + 10, mz, w * 0.86, 1.6, span * 0.55, yaw);
    }
  }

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

  scene.add(group);

  return {
    group,
    bridgeCount: HAN_BRIDGES.length,
    // LRU/씬 해제 경로: 병합 지오메트리 3종 + 재질 3종 VRAM 회수
    dispose() {
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      waterMat.dispose(); deckMat.dispose(); accentMat.dispose();
      scene.remove(group);
    },
    update(elapsed, sunDir, todId) {
      waterMat.uniforms.uTime.value = elapsed;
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
