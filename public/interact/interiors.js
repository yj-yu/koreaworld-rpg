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
  const cafe = kind !== 'conv', W = cafe ? 9 : 8, Dp = cafe ? 10 : 11, H = 3.2;
  const [, c1, c2] = BRAND.find(b => b[0].test(name)) || [0, cafe ? '#5b3a29' : '#2f7d5b', cafe ? '#d9a066' : '#9bd36a'];
  const boxes = [], glow = [], cyl = [], solid = [];
  const B = (arr, x, y, z, sx, sy, sz, col, block) => { arr.push([x, y, z, sx, sy, sz, col]); if (block) solid.push([x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2]); };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(name.length * 977 + 13);
  // 방: 바닥, 천장, 벽 4면(앞벽은 문 자리 비움). 문은 +z 쪽 벽 가운데.
  B(boxes, 0, -0.05, 0, W, 0.1, Dp, cafe ? '#8a6a4b' : '#e8e6e0');
  B(boxes, 0, H + 0.05, 0, W, 0.1, Dp, cafe ? '#3b2f2a' : '#f4f4f2');
  const wall = cafe ? '#efe4d2' : '#f7f7f5';
  B(boxes, 0, H / 2, -Dp / 2, W, H, 0.1, wall); B(boxes, -W / 2, H / 2, 0, 0.1, H, Dp, wall); B(boxes, W / 2, H / 2, 0, 0.1, H, Dp, wall);
  B(boxes, -W / 4 - 0.6, H / 2, Dp / 2, W / 2 - 1.2, H, 0.1, wall); B(boxes, W / 4 + 0.6, H / 2, Dp / 2, W / 2 - 1.2, H, 0.1, wall);
  B(boxes, 0, H - 0.4, Dp / 2, 2.4, 0.8, 0.1, wall);
  B(glow, 0, 1.2, Dp / 2 + 0.02, 2.3, 2.4, 0.04, '#bfe3ff'); // 유리문(바깥 빛)
  for (const x of [-W / 4 - 0.6, W / 4 + 0.6]) B(glow, x, 1.5, Dp / 2 - 0.06, W / 2 - 1.6, 1.8, 0.02, '#cfe8ff'); // 앞 유리창
  B(boxes, 0, 0.005, Dp / 2 - 0.8, 2, 0.02, 1.2, '#6b6b6b'); // 발판
  const seats = [], counter = [];
  if (!cafe) {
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
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = cafe ? 512 : 128;
  const x2 = cv.getContext('2d');
  x2.fillStyle = cafe ? '#1f1a17' : c1; x2.fillRect(0, 0, cv.width, cv.height);
  x2.fillStyle = cafe ? '#f5e6c8' : '#fff'; x2.font = `bold ${cafe ? 64 : 80}px Pretendard, sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  x2.fillText(name, 512, cafe ? 70 : 66);
  if (cafe) { x2.font = '44px Pretendard, sans-serif'; (menu || []).slice(0, 5).forEach(([n, p], i) => { x2.textAlign = 'left'; x2.fillText(n, 120, 170 + i * 64); x2.textAlign = 'right'; x2.fillText(p.toLocaleString(), 900, 170 + i * 64); }); }
  else { x2.fillStyle = c2; x2.fillRect(0, 118, 1024, 10); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sw = cafe ? 3.2 : W - 1, sh = cafe ? 1.6 : (W - 1) / 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sign.position.set(0, cafe ? 2.3 : H - 0.45, -Dp / 2 + (cafe ? 0.06 : 0.9)); sign.layers.set(LAYER); g.add(sign);
  return {
    group: g, W, D: Dp, H, door: [0, Dp / 2 - 0.6], counter, seats, solid,
    dispose() { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}
