// 가게 실내 (편의점, 카페): 들어가면 카메라 레이어 5만 그려서 바깥 세상을 가리고, 상자,원기둥 인스턴스 3개 + 간판 판 1개(Draw Call 4)로 방을 만듭니다.
// 치수,배치는 서울 일반 편의점(약 8 x 11m),동네 카페를 참고한 예시이며 특정 가게의 실제 내부가 아닙니다. 텍스처 파일 0, 글자는 캔버스로 그립니다.
export const LAYER = 5;
const BRAND = [
  [/CU|씨유/i, '#6c2c91', '#a5cd39'], [/GS25|지에스/i, '#0f73b8', '#28c3e8'], [/세븐|7-ELEVEN/i, '#008061', '#f58220'],
  [/이마트24/, '#2b2b2b', '#fdb913'], [/미니스톱/, '#0b4ea2', '#e60012'],
  [/스타벅스/, '#00704a', '#d4e9e2'], [/이디야/, '#1b3069', '#9ec2e6'], [/메가/, '#3a2c1f', '#ffd400'], [/투썸/, '#3b3b3b', '#d71921'],
  [/빽다방/, '#f5c400', '#2a2a2a'], [/컴포즈/, '#2b2b2b', '#ffcf00'], [/폴바셋/, '#1f1f1f', '#c8a165'], [/할리스/, '#a6192e', '#f2e6d0'],
];

export function buildInterior(THREE, kind, name, menu) {
  // 종류별 [폭, 깊이, 바닥색, 천장색, 벽색, 기본 색1, 기본 색2]
  const ST = {
    conv: [8, 11, '#e8e6e0', '#f4f4f2', '#f7f7f5', '#2f7d5b', '#9bd36a'], cafe: [9, 10, '#8a6a4b', '#3b2f2a', '#efe4d2', '#5b3a29', '#d9a066'],
    rest: [9, 10, '#b9a58a', '#5a4636', '#f1e7d6', '#7a2e1f', '#e0b062'], pc: [10, 11, '#22242b', '#121318', '#2c2f38', '#5b2bd6', '#16d1f0'],
    kara: [5.5, 5.5, '#3a2a4a', '#140f1d', '#2a1f3a', '#c026d3', '#22d3ee'],
  }[kind] || [9, 10, '#8a6a4b', '#3b2f2a', '#efe4d2', '#5b3a29', '#d9a066'];
  const cafe = kind !== 'conv', W = ST[0], Dp = ST[1], H = kind === 'kara' ? 2.8 : 3.2;
  const [, c1, c2] = BRAND.find(b => b[0].test(name)) || [0, ST[5], ST[6]];
  const boxes = [], glow = [], cyl = [], solid = [];
  const B = (arr, x, y, z, sx, sy, sz, col, block) => { arr.push([x, y, z, sx, sy, sz, col]); if (block) solid.push([x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2]); };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(name.length * 977 + 13);
  // 방: 바닥, 천장, 벽 4면(앞벽은 문 자리 비움). 문은 +z 쪽 벽 가운데.
  B(boxes, 0, -0.05, 0, W, 0.1, Dp, ST[2]);
  B(boxes, 0, H + 0.05, 0, W, 0.1, Dp, ST[3]);
  const wall = ST[4], dark = kind === 'pc' || kind === 'kara';
  B(boxes, 0, H / 2, -Dp / 2, W, H, 0.1, wall); B(boxes, -W / 2, H / 2, 0, 0.1, H, Dp, wall); B(boxes, W / 2, H / 2, 0, 0.1, H, Dp, wall);
  const dw = kind === 'kara' ? 0.9 : 1.2, sideW = W / 2 - dw;
  B(boxes, -W / 2 + sideW / 2, H / 2, Dp / 2, sideW, H, 0.1, wall); B(boxes, W / 2 - sideW / 2, H / 2, Dp / 2, sideW, H, 0.1, wall);
  B(boxes, 0, H - 0.4, Dp / 2, dw * 2, 0.8, 0.1, wall);
  B(glow, 0, 1.2, Dp / 2 + 0.02, dw * 2 - 0.1, 2.4, 0.04, dark ? '#3b3f52' : '#bfe3ff'); // 문(바깥 빛, 지하,방이면 어두운 복도)
  if (!dark) for (const x of [-W / 2 + sideW / 2, W / 2 - sideW / 2]) B(glow, x, 1.5, Dp / 2 - 0.06, sideW - 0.4, 1.8, 0.02, '#cfe8ff'); // 앞 유리창
  B(boxes, 0, 0.005, Dp / 2 - 0.8, 2, 0.02, 1.2, '#6b6b6b'); // 발판
  const seats = [], counter = [];
  if (kind === 'rest') {
    // 식당: 좌식 아닌 4인 테이블 6개, 수저통, 벽 쪽 주방 창구와 주문대, 따뜻한 조명
    for (const tx of [-2.6, 0, 2.6]) for (const tz of [-1.2, 1.6]) {
      B(boxes, tx, 0.72, tz, 1.3, 0.05, 0.8, '#7b5a3c', 0); B(boxes, tx, 0.36, tz, 0.12, 0.7, 0.12, '#333');
      solid.push([tx - 0.7, tz - 0.45, tx + 0.7, tz + 0.45]);
      cyl.push([tx + 0.45, 0.83, tz, 0.05, 0.16, '#c0c0c0'], [tx - 0.4, 0.8, tz - 0.15, 0.06, 0.1, '#e9e2d5'], [tx - 0.1, 0.8, tz + 0.18, 0.06, 0.1, '#e9e2d5']);
      for (const s of [-1, 1]) for (const u of [-0.35, 0.35]) { B(boxes, tx + u, 0.45, tz + s * 0.65, 0.4, 0.05, 0.4, '#4a3526'); B(boxes, tx + u, 0.75, tz + s * 0.85, 0.4, 0.6, 0.05, '#4a3526'); seats.push([tx + u, tz + s * 0.65, s > 0 ? Math.PI : 0]); }
      glow.push([tx, H - 0.6, tz, 0.5, 0.05, 0.5, '#ffd9a0']); cyl.push([tx, H - 0.3, tz, 0.01, 0.6, '#222']);
    }
    B(boxes, 0, 1.4, -Dp / 2 + 0.06, W - 0.2, 2.8, 0.1, '#d9cdb8');
    B(glow, -1.5, 1.6, -Dp / 2 + 0.12, 3, 0.9, 0.02, '#fff3d6'); // 주방 창구
    B(boxes, -1.5, 1.05, -Dp / 2 + 0.45, 3.2, 0.1, 0.6, '#a8a29a', 1); B(boxes, -1.5, 0.5, -Dp / 2 + 0.45, 3.2, 1, 0.5, c1);
    B(boxes, 2.6, 0.55, -Dp / 2 + 1.2, 1.6, 1.1, 0.6, c1, 1); B(boxes, 2.4, 1.22, -Dp / 2 + 1.2, 0.35, 0.3, 0.05, '#222');
    counter.push(2.6, -Dp / 2 + 2.1); clerk(2.6, -Dp / 2 + 0.55, 0);
  } else if (kind === 'pc') {
    // PC방: 어두운 방, 줄마다 모니터 6대(화면 발광), 게이밍 의자, 천장 LED 띠, 입구 옆 카운터
    for (const r of [-3, -0.6, 1.8]) for (let k = 0; k < 6; k++) {
      const x = -3.75 + k * 1.5;
      B(boxes, x, 0.74, r, 1.4, 0.04, 0.7, '#111216'); B(boxes, x, 1.05, r - 0.25, 0.75, 0.45, 0.04, '#0b0c10');
      B(glow, x, 1.05, r - 0.225, 0.7, 0.4, 0.01, `hsl(${(k * 47 + r * 30) % 360 | 0},70%,${45 + (k % 3) * 8}%)`);
      B(boxes, x + 0.2, 0.77, r + 0.05, 0.45, 0.02, 0.16, '#1b1c22');
      cyl.push([x, 0.25, r + 0.65, 0.24, 0.5, '#151515']); B(boxes, x, 0.85, r + 0.9, 0.5, 0.75, 0.08, k % 2 ? c1 : '#202020');
      seats.push([x, r + 0.65, Math.PI]);
    }
    for (const r of [-3, -0.6, 1.8]) solid.push([-4.5, r - 0.4, 4.5, r + 0.1]);
    for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) B(glow, x, H - 0.15, 0, 0.03, 0.05, Dp - 0.4, c2);
    B(glow, 0, H - 0.02, -1, W - 1, 0.03, 0.06, c1);
    B(boxes, -W / 2 + 1.2, 0.55, Dp / 2 - 1.9, 1.8, 1.1, 0.6, '#1f1f26', 1); B(glow, -W / 2 + 1.2, 1.12, Dp / 2 - 1.6, 1.8, 0.04, 0.02, c2);
    counter.push(-W / 2 + 1.2, Dp / 2 - 1.1); clerk(-W / 2 + 1.2, Dp / 2 - 2.5, 0);
  } else if (kind === 'kara') {
    // 노래방 방: ㄷ자 소파, 낮은 탁자, 큰 화면(가사), 반짝이 조명, 마이크
    B(boxes, 0, 0.45, -Dp / 2 + 0.25, 3.8, 0.9, 0.4, '#111', 1); // 반주기 받침
    for (const s of [-1, 1]) { B(boxes, s * (W / 2 - 0.45), 0.25, 0.3, 0.7, 0.5, Dp - 2.4, '#5b1d6e', 1); B(boxes, s * (W / 2 - 0.15), 0.7, 0.3, 0.15, 0.6, Dp - 2.4, '#4a1659'); }
    for (const z of [-1, 0.2, 1.4]) for (const s of [-1, 1]) seats.push([s * (W / 2 - 0.55), z, s < 0 ? Math.PI / 2 : -Math.PI / 2]);
    B(boxes, 0, 0.22, 0.3, 1, 0.44, 2, '#1d1d24', 1); cyl.push([-0.4, 0.5, 0.1, 0.04, 0.12, '#f59e0b'], [0.3, 0.5, -0.1, 0.04, 0.12, '#38bdf8'], [0.5, 0.47, 0.2, 0.03, 0.06, '#e5e7eb']);
    B(boxes, 0.1, 0.48, 0.25, 0.5, 0.05, 0.06, '#111'); // 마이크
    for (let i = 0; i < 8; i++) glow.push([Math.cos(i) * 1.6, H - 0.04, Math.sin(i * 1.7) * 1.6, 0.12, 0.04, 0.12, `hsl(${i * 45},90%,60%)`]);
    counter.push(0, -Dp / 2 + 1.1);
  } else if (!cafe) {
    // 천장 조명 줄, 진열대 3줄, 뒤쪽 냉장고, 계산대(입구 왼쪽), 담배 진열장
    for (let i = -1; i <= 1; i++) B(glow, i * 2.6, H - 0.02, -0.5, 0.25, 0.04, Dp - 2, '#ffffff');
    for (const gx of [-2.4, 0, 2.4]) {
      B(boxes, gx, 0.75, -1.2, 0.9, 1.5, 5.2, '#d9d9d6', 1);
      for (let tier = 0; tier < 4; tier++) for (const side of [-1, 1]) for (let k = 0; k < 13; k++) {
        const h = 0.16 + rnd() * 0.12, col = `hsl(${Math.floor(rnd() * 360)},${55 + rnd() * 35}%,${45 + rnd() * 20}%)`;
        B(boxes, gx + side * 0.36, 0.22 + tier * 0.36 + h / 2, -3.5 + k * 0.36, 0.2, h, 0.26, col);
      }
    }
    B(boxes, 0, 1.1, -Dp / 2 + 0.45, W - 0.4, 2.2, 0.8, '#bfc4c8', 1);
    for (let k = 0; k < 7; k++) {
      B(glow, -W / 2 + 0.75 + k * 1.08, 1.15, -Dp / 2 + 0.86, 1, 1.9, 0.02, '#e9f6ff');
      for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) B(boxes, -W / 2 + 0.38 + k * 1.08 + q * 0.15, 0.42 + r * 0.46, -Dp / 2 + 0.7, 0.08, 0.22, 0.08, `hsl(${Math.floor(rnd() * 360)},70%,55%)`);
    }
    B(boxes, -W / 2 + 1.4, 0.5, Dp / 2 - 2.6, 2.4, 1, 0.7, c1, 1); B(boxes, -W / 2 + 1.4, 1.02, Dp / 2 - 2.6, 2.5, 0.05, 0.8, '#eeeeee');
    B(boxes, -W / 2 + 1.0, 1.25, Dp / 2 - 2.55, 0.35, 0.4, 0.05, '#222'); // 포스기
    B(boxes, -W / 2 + 0.3, 1.5, Dp / 2 - 2.6, 0.5, 1.6, 2.4, '#444', 1);
    for (let r = 0; r < 5; r++) for (let q = 0; q < 10; q++) B(boxes, -W / 2 + 0.58, 0.95 + r * 0.26, Dp / 2 - 3.65 + q * 0.22, 0.04, 0.16, 0.16, `hsl(${Math.floor(rnd() * 360)},30%,${40 + rnd() * 40}%)`);
    counter.push(-W / 2 + 1.4, Dp / 2 - 1.8);
    clerk(-W / 2 + 1.0, Dp / 2 - 3.4, 0);
  } else {
    // 카페: 펜던트 조명, 뒤쪽 계산대와 커피 머신, 메뉴판, 테이블 4개와 의자, 화분
    B(boxes, 0, 0.5, -Dp / 2 + 1.6, W - 2, 1, 0.7, c1, 1); B(boxes, 0, 1.03, -Dp / 2 + 1.6, W - 1.9, 0.06, 0.8, '#d8cbb8');
    B(boxes, -1.2, 1.3, -Dp / 2 + 1.55, 0.7, 0.5, 0.45, '#9aa0a6'); B(boxes, 0.4, 1.2, -Dp / 2 + 1.5, 0.3, 0.3, 0.3, '#222');
    B(boxes, 0, 0.9, -Dp / 2 + 0.3, W - 0.4, 1.8, 0.5, '#6d4c37', 1);
    for (let k = 0; k < 6; k++) cyl.push([-2.5 + k * 0.9, 1.92, -Dp / 2 + 0.3, 0.07, 0.12, '#f3efe8']); // 컵
    counter.push(0, -Dp / 2 + 2.6);
    clerk(0.9, -Dp / 2 + 0.95, 0);
    const T = [[-2.6, -0.6], [2.6, -0.6], [-2.6, 2.2], [2.6, 2.2]];
    for (const [tx, tz] of T) {
      cyl.push([tx, 0.37, tz, 0.05, 0.74, '#2b2b2b'], [tx, 0.75, tz, 0.45, 0.04, '#b88b5a']);
      for (const s of [-1, 1]) { cyl.push([tx + s * 0.85, 0.22, tz, 0.2, 0.45, '#3b3b3b']); seats.push([tx + s * 0.85, tz, s < 0 ? Math.PI / 2 : -Math.PI / 2]); }
      cyl.push([tx, H - 0.55, tz, 0.18, 0.22, '#1c1c1c']); glow.push([tx, H - 0.68, tz, 0.22, 0.04, 0.22, '#ffd58a']); cyl.push([tx, H - 0.25, tz, 0.01, 0.5, '#111']);
      solid.push([tx - 0.5, tz - 0.5, tx + 0.5, tz + 0.5]);
    }
    for (const [px, pz] of [[-W / 2 + 0.5, Dp / 2 - 0.6], [W / 2 - 0.5, Dp / 2 - 0.6]]) { cyl.push([px, 0.25, pz, 0.25, 0.5, '#a0522d'], [px, 0.85, pz, 0.38, 0.8, '#3f7d3a']); solid.push([px - 0.35, pz - 0.35, px + 0.35, pz + 0.35]); }
    for (let i = -1; i <= 1; i += 2) B(glow, i * 2.2, H - 0.02, -2.5, 1.4, 0.03, 0.3, '#ffe2b0');
  }
  function clerk(x, z, yaw) {
    cyl.push([x, 0.45, z, 0.16, 0.9, '#2b2f3a'], [x, 1.2, z, 0.22, 0.62, c1], [x, 1.66, z, 0.14, 0.26, '#f1c9a5'], [x, 1.83, z, 0.15, 0.08, '#1d1b1a']);
    solid.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]);
  }

  // 재질: 인스턴스 색 + 실내라 낮밤 관계없이 밝게(자기 색 일부를 자체발광으로)
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.02 });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.42;'); };
  const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const inst = (geo, m, list, cy) => {
    const im = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
    list.forEach((r, i) => {
      if (cy) { V.set(r[0], r[1], r[2]); S.set(r[3], r[4], r[3]); } else { V.set(r[0], r[1], r[2]); S.set(r[3], r[4], r[5]); }
      im.setMatrixAt(i, M.compose(V, Q, S)); im.setColorAt(i, C.set(r[cy ? 5 : 6]));
    });
    im.count = list.length; im.frustumCulled = false; im.layers.set(LAYER); g.add(im); return im;
  };
  inst(new THREE.BoxGeometry(1, 1, 1), mat, boxes);
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), glow);
  inst(new THREE.CylinderGeometry(1, 1, 1, 14), mat, cyl, 1);
  // 간판 띠(뒤쪽 벽 위): 상호와 카페 메뉴판
  const big = kind === 'cafe' || kind === 'kara', cv = document.createElement('canvas'); cv.width = 1024; cv.height = big ? 512 : 128;
  const x2 = cv.getContext('2d');
  if (kind === 'kara') { const gr = x2.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(1, '#831843'); x2.fillStyle = gr; } else x2.fillStyle = kind === 'cafe' ? '#1f1a17' : c1;
  x2.fillRect(0, 0, cv.width, cv.height);
  x2.fillStyle = kind === 'cafe' ? '#f5e6c8' : '#fff'; x2.font = `bold ${big ? 64 : 80}px Pretendard, sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  for (let fs = big ? 64 : 80; fs > 24 && x2.measureText(name).width > 940; fs -= 4) x2.font = `bold ${fs}px Pretendard, sans-serif`; // 긴 상호는 줄여서 맞춤
  x2.fillText(name, 512, kind === 'kara' ? 110 : big ? 70 : 66);
  if (kind === 'kara') { x2.font = 'bold 54px Pretendard, sans-serif'; x2.fillStyle = '#fde047'; x2.fillText('♪ 노래 번호를 눌러 주세요 ♪', 512, 300); x2.font = '40px Pretendard, sans-serif'; x2.fillStyle = '#e9d5ff'; x2.fillText('반주 시작 전, 마이크를 켜 주세요', 512, 400); }
  else if (kind === 'cafe') { x2.font = '44px Pretendard, sans-serif'; (menu || []).slice(0, 5).forEach(([n, p], i) => { x2.textAlign = 'left'; x2.fillText(n, 120, 170 + i * 64); x2.textAlign = 'right'; x2.fillText(p.toLocaleString(), 900, 170 + i * 64); }); }
  else { x2.fillStyle = c2; x2.fillRect(0, 118, 1024, 10); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sw = kind === 'kara' ? 3.6 : big ? 3.2 : W - 1, sh = big ? sw / 2 : (W - 1) / 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  // 간판,화면은 안쪽 벽 위(노래방은 반주기 위 큰 화면)
  if (kind === 'kara') sign.position.set(0, 1.75, -Dp / 2 + 0.07);
  else sign.position.set(0, big ? 2.3 : kind === 'conv' ? H - 0.45 : H - 0.3, -Dp / 2 + (kind === 'conv' ? 0.9 : 0.07));
  sign.layers.set(LAYER); g.add(sign);
  return {
    group: g, W, D: Dp, H, door: [0, Dp / 2 - 0.6], counter, seats, solid,
    dispose() { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}
