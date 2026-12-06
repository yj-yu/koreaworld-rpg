// 한강 본류 실시간 물결 셰이더 + 서울 한강 교량 27개 3D (단 3 Draw Calls)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 한강 본류 중심선 (서울 서쪽 김포/행주 ~ 동쪽 구리/강동/팔당, WGS84 [lat, lon, widthM])
export const HAN_RIVER_SPINE = [
  [37.5750, 126.7650, 820], [37.5930, 126.7810, 760], [37.6080, 126.7970, 1150],
  [37.6045, 126.8050, 1020],[37.5895, 126.8150, 950], [37.5715, 126.8420, 1020],
  [37.5625, 126.8720, 980], [37.5520, 126.8920, 960], [37.5435, 126.9045, 920],
  [37.5355, 126.9210, 1050],[37.5270, 126.9350, 1120],[37.5190, 126.9535, 980],
  [37.5150, 126.9685, 860], [37.5142, 126.9820, 880], [37.5162, 126.9960, 920],
  [37.5235, 127.0115, 900], [37.5325, 127.0245, 880], [37.5370, 127.0380, 940],
  [37.5305, 127.0565, 960], [37.5255, 127.0750, 1020],[37.5245, 127.0920, 1060],
  [37.5315, 127.1075, 1050],[37.5440, 127.1160, 980], [37.5580, 127.1220, 950],
  [37.5680, 127.1310, 820], [37.5720, 127.1450, 760], [37.5775, 127.1620, 680],
  [37.5845, 127.1780, 560], [37.5880, 127.1900, 580], [37.5720, 127.2150, 560],
  [37.5490, 127.2350, 540],
];

// 서울 한강 교량 27개 실제 양단 좌표 [name, lat1, lon1, lat2, lon2, width, style]
// style: 'beam' | 'arch' | 'cable' | 'truss' | 'double'
export const HAN_BRIDGES = [
  ['방화대교',     37.5835, 126.8216, 37.5944, 126.8280, 28, 'arch'],
  ['마곡철교',     37.5778, 126.8328, 37.5898, 126.8404, 14, 'truss'],
  ['가양대교',     37.5655, 126.8583, 37.5742, 126.8645, 28, 'beam'],
  ['월드컵대교',   37.5512, 126.8826, 37.5605, 126.8874, 30, 'cable'],
  ['성산대교',     37.5476, 126.8883, 37.5564, 126.8936, 27, 'arch'],
  ['양화대교',     37.5398, 126.9006, 37.5468, 126.9070, 26, 'arch'],
  ['당산철교',     37.5370, 126.9022, 37.5458, 126.9098, 14, 'truss'],
  ['서강대교',     37.5332, 126.9227, 37.5436, 126.9294, 28, 'arch'],
  ['마포대교',     37.5300, 126.9311, 37.5370, 126.9423, 32, 'beam'],
  ['원효대교',     37.5236, 126.9390, 37.5304, 126.9519, 22, 'beam'],
  ['한강철교',     37.5150, 126.9502, 37.5235, 126.9554, 18, 'truss'],
  ['한강대교',     37.5136, 126.9566, 37.5210, 126.9612, 34, 'arch'],
  ['동작대교',     37.5056, 126.9803, 37.5152, 126.9830, 32, 'arch'],
  ['반포대교',     37.5098, 126.9987, 37.5196, 126.9940, 28, 'double'],
  ['한남대교',     37.5230, 127.0165, 37.5305, 127.0095, 38, 'beam'],
  ['동호대교',     37.5318, 127.0240, 37.5404, 127.0180, 28, 'truss'],
  ['성수대교',     37.5332, 127.0344, 37.5405, 127.0358, 30, 'truss'],
  ['영동대교',     37.5264, 127.0550, 37.5332, 127.0588, 26, 'beam'],
  ['청담대교',     37.5220, 127.0623, 37.5303, 127.0661, 28, 'double'],
  ['잠실대교',     37.5192, 127.0956, 37.5288, 127.0880, 28, 'beam'],
  ['잠실철교',     37.5242, 127.1016, 37.5336, 127.0952, 24, 'beam'],
  ['올림픽대교',   37.5298, 127.1079, 37.5378, 127.0999, 30, 'cable'],
  ['천호대교',     37.5408, 127.1194, 37.5446, 127.1066, 26, 'beam'],
  ['광진교',       37.5424, 127.1200, 37.5458, 127.1074, 20, 'beam'],
  ['구리암사대교', 37.5646, 127.1360, 37.5724, 127.1290, 26, 'arch'],
  ['강동대교',     37.5724, 127.1662, 37.5822, 127.1592, 28, 'beam'],
  ['팔당대교',     37.5462, 127.2320, 37.5522, 127.2375, 22, 'beam'],
];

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

export function buildHanRiverSystem(scene, origin, waterY = 3.55) {
  const toX = lon => (lon - origin.lon) * origin.kx;
  const toZ = lat => -(lat - origin.lat) * origin.kz;

  const group = new THREE.Group();
  group.name = 'han-river-system';

  // 1) 한강 본류 실시간 물결 셰이더 (1 Draw Call)
  const waterMat = createWaterMaterial();
  const riverMesh = new THREE.Mesh(buildRiverGeometry(origin, waterY), waterMat);
  riverMesh.renderOrder = 1;
  group.add(riverMesh);

  // 2) 서울 한강 교량 27개 통합 메쉬 (상판/교각 1 Draw Call + 아치·주탑·야간조명 1 Draw Call)
  const deckGeos = [];
  const accentGeos = [];
  const deckY = waterY + 14;

  for (const [, lat1, lon1, lat2, lon2, width, style] of HAN_BRIDGES) {
    const x1 = toX(lon1), z1 = toZ(lat1), x2 = toX(lon2), z2 = toZ(lat2);
    const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5;
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 50) continue;
    const yaw = Math.atan2(dx, dz);

    // 주 상판
    addOrientedBox(deckGeos, mx, deckY, mz, width, 2.2, len, yaw);
    // 2층 교량 (반포/잠수교 · 청담대교)
    if (style === 'double') {
      addOrientedBox(deckGeos, mx, waterY + 5.5, mz, width * 0.82, 1.4, len * 0.92, yaw);
    }

    // 교각 (95m 간격)
    const piers = Math.max(3, Math.floor(len / 95));
    for (let i = 1; i < piers; i++) {
      const t = i / piers;
      const px = x1 + dx * t, pz = z1 + dz * t;
      addOrientedBox(deckGeos, px, waterY + 6.5, pz, width * 0.65, 14, 4.5, yaw);
    }

    // 상징 구조물 (사장교 주탑 / 아치 / 트러스) + 야간 교량 경관 조명 띠
    addOrientedBox(accentGeos, mx, deckY + 1.5, mz, width + 0.8, 0.7, len, yaw);
    if (style === 'cable') {
      // 올림픽대교·월드컵대교 주탑 실루엣
      addOrientedBox(accentGeos, mx, deckY + 34, mz, 5.5, 68, 5.5, yaw);
      addOrientedBox(accentGeos, mx, deckY + 52, mz, width * 0.9, 3.2, 4.0, yaw);
    } else if (style === 'arch') {
      // 방화·서강·한강·동작·성산대교 중앙 아치 실루엣
      addOrientedBox(accentGeos, mx, deckY + 18, mz, width * 0.92, 2.4, Math.min(220, len * 0.28), yaw);
      addOrientedBox(accentGeos, mx + dx * 0.12, deckY + 9, mz + dz * 0.12, width * 0.92, 18, 3.2, yaw);
      addOrientedBox(accentGeos, mx - dx * 0.12, deckY + 9, mz - dz * 0.12, width * 0.92, 18, 3.2, yaw);
    } else if (style === 'truss') {
      addOrientedBox(accentGeos, mx, deckY + 10, mz, width * 0.86, 1.6, len * 0.55, yaw);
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
