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
    pharm: [7, 8, '#eef2f1', '#ffffff', '#ffffff', '#12b886', '#d3f9ec'], hair: [8, 9, '#d8d4cf', '#f5f3f0', '#f3efe9', '#2b2b2b', '#c9a77c'],
    bank: [9, 9, '#cfd6dc', '#f2f4f6', '#eef1f4', '#0b4ea2', '#8fb8e8'], hosp: [9, 9, '#dfe7e4', '#fafafa', '#f6f8f7', '#2a9d8f', '#bfe7e1'],
    gym: [10, 11, '#2b2d31', '#1b1c1f', '#3a3d44', '#e63946', '#f1c40f'],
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
  const seats = [], counter = [], spots = [];
  // 사람(점원, 손님): 구 하나를 늘이고 줄여서 다리,몸,팔,머리,머리카락,눈을 만들고 매 프레임 숨쉬기,걷기,고개 돌리기
  const ppl = [], TOP = ['#3b5b8c', '#8c3b3b', '#e8e4da', '#2f2f33', '#5b7c4a', '#c98a3a', '#7a5c9e', '#d6c7b0', '#f0f0f0'], PANT = ['#2a2d35', '#3a4a6a', '#4b3a2e', '#1e1e22', '#6b6f76'];
  const SKIN = ['#f1c9a5', '#e8b48e', '#d9a27a'], HAIR = ['#1d1b1a', '#2b211b', '#4a3426', '#16161a', '#6b4a32'];
  const pick = a => a[Math.floor(rnd() * a.length)];
  function person(x, z, yaw, m, top, y0 = 0, path) {
    const sit = m === 'sit' || m === 'eat' || m === 'type', T = top || pick(TOP), P = pick(PANT), S = pick(SKIN), Hc = pick(HAIR), hy = sit ? 1.2 : 1.53, ty = sit ? 0.8 : 1.1;
    const parts = sit
      ? [['L', -0.09, 0.5, 0.2, 0.14, 0.14, 0.46, P], ['R', 0.09, 0.5, 0.2, 0.14, 0.14, 0.46, P], ['', -0.09, 0.24, 0.4, 0.12, 0.48, 0.12, P], ['', 0.09, 0.24, 0.4, 0.12, 0.48, 0.12, P]]
      : [['L', -0.09, 0.43, 0, 0.14, 0.88, 0.14, P], ['R', 0.09, 0.43, 0, 0.14, 0.88, 0.14, P]];
    parts.push(['t', 0, ty, 0, 0.38, 0.64, 0.24, T], ['aL', -0.235, ty - 0.03, m === 'type' || m === 'eat' ? 0.12 : 0, 0.1, 0.58, 0.11, T], ['aR', 0.235, ty - 0.03, m === 'type' || m === 'eat' ? 0.12 : 0, 0.1, 0.58, 0.11, T],
      ['h', 0, hy, 0, 0.21, 0.26, 0.22, S], ['h', 0, hy + 0.07, -0.02, 0.225, 0.2, 0.23, Hc], ['h', -0.045, hy + 0.01, 0.105, 0.03, 0.03, 0.015, '#111'], ['h', 0.045, hy + 0.01, 0.105, 0.03, 0.03, 0.015, '#111']);
    if (m === 'staff') parts.push(['', 0, ty - 0.12, 0.11, 0.3, 0.42, 0.04, c2]); // 앞치마,조끼
    ppl.push({ x, z, yaw, y0, base: yaw, m, parts, path, ph: rnd() * 6.28, u: rnd() });
  }
  const rowSeats = (x0, z, n, yaw, col) => { for (let k = 0; k < n; k++) { const x = x0 + k * 0.6; B(boxes, x, 0.42, z, 0.5, 0.06, 0.45, col); B(boxes, x, 0.72, z + (yaw ? 0.22 : -0.22), 0.5, 0.55, 0.05, col); seats.push([x, z, yaw]); } solid.push([x0 - 0.3, z - 0.3, x0 + n * 0.6 - 0.3, z + 0.3]); };
  const wallShelf = (x, z, w, rot) => { // 벽 진열장 + 작은 상품 상자
    const sx = rot ? 0.4 : w, sz = rot ? w : 0.4;
    B(boxes, x, 1, z, sx, 2, sz, '#e5e7eb', 1);
    for (let r = 0; r < 5; r++) for (let q = 0; q < Math.floor(w / 0.18); q++) { const u = -w / 2 + 0.1 + q * 0.18, h = 0.1 + rnd() * 0.1; B(boxes, rot ? x + (x < 0 ? 0.22 : -0.22) : x + u, 0.35 + r * 0.36 + h / 2, rot ? z + u : z + (z < 0 ? 0.22 : -0.22), 0.12, h, 0.12, `hsl(${Math.floor(rnd() * 360)},${40 + rnd() * 40}%,${55 + rnd() * 25}%)`); }
  };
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
  } else if (kind === 'pharm') {
    // 약국: 양쪽 벽 진열장, 안쪽 조제실 유리창과 계산대, 초록 십자 간판
    wallShelf(-W / 2 + 0.25, -0.2, 5.5, 1); wallShelf(W / 2 - 0.25, -0.2, 5.5, 1); B(boxes, 0, 0.6, 0.6, 1.6, 1.2, 0.6, '#f1f3f5', 1);
    for (let q = 0; q < 8; q++) B(boxes, -0.7 + q * 0.2, 1.3, 0.6, 0.14, 0.2, 0.14, `hsl(${q * 40},60%,60%)`);
    B(boxes, 0, 0.55, -Dp / 2 + 1.5, W - 2, 1.1, 0.6, c1, 1); B(glow, 0, 2, -Dp / 2 + 0.08, W - 2.4, 1.1, 0.02, '#e9fbf3');
    B(glow, 2.4, 2.6, -Dp / 2 + 0.09, 0.5, 0.15, 0.02, '#12c086'); B(glow, 2.4, 2.6, -Dp / 2 + 0.1, 0.15, 0.5, 0.02, '#12c086');
    for (let i = -1; i <= 1; i++) B(glow, i * 2, H - 0.02, 0, 0.3, 0.04, Dp - 2, '#ffffff');
    counter.push(0, -Dp / 2 + 2.3); clerk(0.6, -Dp / 2 + 0.9, 0);
    spots.push([-W / 2 + 1.1, -0.2, 'shelf', '💊', 0], [W / 2 - 1.1, -0.2, 'shelf', '🧴', 1]);
  } else if (kind === 'hair') {
    // 미용실: 한쪽 벽 거울(밝은 판)과 미용 의자 4개, 안쪽 샴푸대, 입구 옆 카운터
    for (let k = 0; k < 4; k++) {
      const z = -2.8 + k * 1.6;
      B(glow, -W / 2 + 0.06, 1.5, z, 0.02, 1.1, 0.8, '#dfe9f0'); B(boxes, -W / 2 + 0.35, 0.8, z, 0.5, 0.05, 1, '#e9e4dc');
      cyl.push([-W / 2 + 1.2, 0.25, z, 0.25, 0.5, '#777'], [-W / 2 + 1.2, 0.55, z, 0.32, 0.12, '#1f1f1f']); B(boxes, -W / 2 + 1.45, 0.95, z, 0.1, 0.7, 0.55, '#1f1f1f');
      seats.push([-W / 2 + 1.2, z, -Math.PI / 2]); solid.push([-W / 2, z - 0.5, -W / 2 + 0.6, z + 0.5]);
    }
    for (const x of [1.2, 2.6]) { B(boxes, x, 0.45, -Dp / 2 + 0.5, 0.9, 0.9, 0.7, '#3b3b3b', 1); cyl.push([x, 0.95, -Dp / 2 + 0.4, 0.25, 0.12, '#f5f5f5']); }
    for (let i = 0; i < 3; i++) glow.push([-1 + i * 1.5, H - 0.3, -1, 0.3, 0.05, 0.3, '#fff2d9']);
    B(boxes, W / 2 - 1.2, 0.55, Dp / 2 - 2, 1.6, 1.1, 0.6, c1, 1); counter.push(W / 2 - 1.2, Dp / 2 - 1.2); clerk(W / 2 - 1.2, Dp / 2 - 2.6, 0);
    clerk(-W / 2 + 2, -1.2, 0);
  } else if (kind === 'bank') {
    // 은행: 왼쪽 ATM 코너 3대, 번호표 기계, 대기 의자, 안쪽 창구(유리 칸막이)
    for (let k = 0; k < 3; k++) { const z = 1.6 - k * 1.2; B(boxes, -W / 2 + 0.45, 0.85, z, 0.7, 1.7, 0.9, '#c9d1d9', 1); B(glow, -W / 2 + 0.81, 1.2, z, 0.02, 0.35, 0.45, '#7fb7ff'); B(boxes, -W / 2 + 0.85, 0.95, z, 0.15, 0.04, 0.5, '#555'); spots.push([-W / 2 + 1.3, z, 'atm', '🏧']); }
    B(glow, -W / 2 + 0.06, 2.4, 0.4, 0.02, 0.4, 3.4, c1);
    B(boxes, 1.6, 0.6, Dp / 2 - 1.6, 0.4, 1.2, 0.35, '#e5e7eb', 1); B(glow, 1.6, 1.05, Dp / 2 - 1.42, 0.25, 0.15, 0.01, '#ef4444'); spots.push([1.6, Dp / 2 - 1.0, 'ticket', '🎫']);
    rowSeats(0, 0.6, 5, Math.PI, '#5b6b7b'); rowSeats(0, 1.8, 5, Math.PI, '#5b6b7b');
    B(boxes, 0.6, 0.55, -Dp / 2 + 1.4, W - 2.6, 1.1, 0.5, c1, 1); for (let k = 0; k < 4; k++) { B(glow, -1.5 + k * 1.4, 1.5, -Dp / 2 + 1.4, 1.2, 0.8, 0.02, '#e8f1fb'); clerk(-1.5 + k * 1.4, -Dp / 2 + 0.8, 0); }
    for (let i = -1; i <= 1; i++) B(glow, i * 2.5, H - 0.02, 0, 0.3, 0.04, Dp - 2, '#ffffff');
    counter.push(-W / 2 + 1.3, 0.4);
  } else if (kind === 'hosp') {
    // 병원 로비: 접수대, 대기 의자, 대기 번호 화면, 화분
    B(boxes, 0, 0.55, -Dp / 2 + 1.6, 4, 1.1, 0.7, c1, 1); B(boxes, 0, 1.13, -Dp / 2 + 1.6, 4.1, 0.05, 0.8, '#fff'); clerk(-0.8, -Dp / 2 + 0.9, 0); clerk(0.8, -Dp / 2 + 0.9, 0);
    B(glow, 0, 2.3, -Dp / 2 + 0.08, 2.6, 0.5, 0.02, c1);
    rowSeats(-1.5, 0.8, 6, Math.PI, '#7aa7a1'); rowSeats(-1.5, 2.2, 6, Math.PI, '#7aa7a1');
    B(boxes, W / 2 - 0.1, 1.9, 0, 0.1, 0.7, 1.2, '#111'); B(glow, W / 2 - 0.16, 1.9, 0, 0.01, 0.6, 1.1, '#9bd3ff');
    cyl.push([-W / 2 + 0.6, 0.3, -Dp / 2 + 0.6, 0.3, 0.6, '#d9d9d9'], [-W / 2 + 0.6, 1, -Dp / 2 + 0.6, 0.45, 0.9, '#3f7d3a']);
    for (let i = -1; i <= 1; i++) B(glow, i * 2.5, H - 0.02, 0, 0.3, 0.04, Dp - 2, '#ffffff');
    counter.push(0, -Dp / 2 + 2.5);
  } else if (kind === 'gym') {
    // 헬스장: 러닝머신 줄(계기판 발광), 덤벨 받침, 벤치, 거울 벽, 카운터
    for (let k = 0; k < 5; k++) { const x = -3.6 + k * 1.6; B(boxes, x, 0.15, -Dp / 2 + 1.6, 0.8, 0.3, 1.9, '#1a1a1a', 1); B(boxes, x, 0.32, -Dp / 2 + 1.6, 0.55, 0.02, 1.6, '#333'); B(boxes, x, 1.2, -Dp / 2 + 0.75, 0.7, 0.08, 0.15, '#2b2b2b'); B(glow, x, 1.28, -Dp / 2 + 0.75, 0.4, 0.06, 0.12, '#38bdf8'); spots.push([x, -Dp / 2 + 2.9, 'run', '🏃']); }
    B(glow, 0, 1.4, -Dp / 2 + 0.06, W - 0.4, 1.8, 0.02, '#aab7c4');
    B(boxes, W / 2 - 0.4, 0.4, 0.6, 0.5, 0.8, 3, '#222', 1); for (let k = 0; k < 10; k++) for (const y of [0.35, 0.75]) cyl.push([W / 2 - 0.4, y + 0.08, -0.7 + k * 0.28, 0.07, 0.12, '#555']);
    for (const z of [0.4, 2.2]) { B(boxes, 0, 0.42, z, 0.4, 0.1, 1.2, c1, 1); B(boxes, 0, 1.1, z - 0.5, 1.6, 0.04, 0.04, '#999'); spots.push([0.9, z, 'lift', '🏋️']); }
    for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) B(glow, x, H - 0.1, 0, 0.03, 0.05, Dp - 0.5, c2);
    B(boxes, -W / 2 + 1.2, 0.55, Dp / 2 - 2, 1.6, 1.1, 0.6, '#111', 1); counter.push(-W / 2 + 1.2, Dp / 2 - 1.2); clerk(-W / 2 + 1.2, Dp / 2 - 2.6, 0);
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
    spots.push([-1.2, -2.6, 'shelf', '🍪', 0], [1.2, -2.6, 'shelf', '🍜', 1], [0, -Dp / 2 + 1.6, 'shelf', '🥤', 2]); // 진열대 둘러보기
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
  function clerk(x, z, yaw) { person(x, z, yaw, 'staff', c1); solid.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); }

  // 손님: 좌석 일부에 앉은 사람(자리는 비워 둔 것만 플레이어가 앉음), 종류별로 걷거나 뛰거나 ATM 앞에 선 사람
  const fill = { rest: 0.45, cafe: 0.4, pc: 0.45, bank: 0.3, hosp: 0.35, hair: 0 }[kind] || 0;
  for (let i = seats.length - 1; i >= 0; i--) if (rnd() < fill) { const [sx, sz, yaw] = seats.splice(i, 1)[0]; person(sx, sz, yaw, kind === 'pc' ? 'type' : kind === 'rest' ? 'eat' : 'sit'); }
  if (kind === 'hair' && seats[1]) { const [sx, sz, yaw] = seats.splice(1, 1)[0]; person(sx, sz, yaw, 'sit', '#f5f5f5', 0.12); }
  if (kind === 'conv') { person(-1.2, -2, 0, 'walk', 0, 0, [-1.2, -3.4, -1.2, 1.2]); person(1.2, 0, 0, 'walk', 0, 0, [1.2, 1.2, 1.2, -3.4]); }
  if (kind === 'pharm') person(1.2, -0.4, Math.PI / 2, 'stand');
  if (kind === 'cafe') person(-0.6, -Dp / 2 + 2.6, Math.PI, 'stand');
  if (kind === 'gym') { const x = -3.6 + 1.6, z = -Dp / 2 + 1.6; person(x, z, Math.PI, 'run', '#e63946', 0.3); const k = spots.findIndex(s => s[0] === x && s[2] === 'run'); if (k >= 0) spots.splice(k, 1); }
  if (kind === 'bank') { const k = spots.findIndex(s => s[2] === 'atm'); if (k >= 0) { const [sx, sz] = spots.splice(k + 1, 1)[0] || []; if (sx != null) person(sx - 0.3, sz, -Math.PI / 2, 'stand'); } }

  // 재질: 인스턴스 색 + 실내라 낮밤 관계없이 밝게(자기 색 일부를 자체발광으로)
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.02 });
  // 가짜 조명: 바닥 가까이와 벽 구석은 어둡게, 바닥에는 타일,마루 줄눈(조명 개수를 늘리지 않아 바깥 셰이더 재컴파일 없음)
  const TL = { conv: [0.6, 0.6], pharm: [0.6, 0.6], hosp: [0.6, 0.6], bank: [0.8, 0.8], hair: [0.6, 0.6], rest: [0.5, 0.5], cafe: [1.2, 0.18] }[kind] || [0, 0];
  mat.onBeforeCompile = s => {
    s.uniforms.uHS = { value: new THREE.Vector3(W / 2, Dp / 2, H) }; s.uniforms.uTL = { value: new THREE.Vector2(...TL) };
    s.vertexShader = 'varying vec3 vRP;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRP = (instanceMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 vRP;\nuniform vec3 uHS;\nuniform vec2 uTL;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float ed = min(uHS.x - abs(vRP.x), uHS.y - abs(vRP.z));
      float ao = mix(.7, 1., smoothstep(0., 1.2, vRP.y)) * mix(.8, 1., smoothstep(0., 1.3, ed)) * mix(1., .88, smoothstep(uHS.z - .6, uHS.z, vRP.y));
      if (abs(vRP.y) < .004 && uTL.x > 0.) { vec2 q = vRP.xz / uTL; q.x += step(uTL.y, uTL.x * .5) * mod(floor(q.y), 2.) * .5; vec2 f = abs(fract(q) - .5); ao *= (1. - .16 * max(step(.48, f.x), step(.48, f.y))) * (.95 + .1 * fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453)); }
      diffuseColor.rgb *= ao;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.42;');
  };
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
  // 사람 인스턴스(Draw Call 1): 부위마다 [역할, x, y, z, 폭, 높이, 깊이, 색]
  const nP = ppl.reduce((a, p) => a + p.parts.length, 0), pm = nP ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 8), mat, nP) : null;
  const E = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), Y = new THREE.Quaternion();
  function update(t, px, pz) {
    if (!pm) return; let i = 0;
    for (const p of ppl) {
      let sw = 0, nod = 0, bob = 0;
      if (p.path) { // 진열대 사이를 천천히 오가며 가끔 멈춰서 물건 보기
        const [ax, az, bx, bz] = p.path, L = Math.hypot(bx - ax, bz - az), cyc = (t * 0.45 + p.ph * 3) % (2 * L + 6), s = cyc < L ? cyc : cyc < L + 3 ? L : cyc < 2 * L + 3 ? 2 * L + 3 - cyc : 0, mv = cyc < L || (cyc > L + 3 && cyc < 2 * L + 3);
        p.x = ax + (bx - ax) * s / L; p.z = az + (bz - az) * s / L; p.yaw = mv ? Math.atan2((bx - ax) * (cyc < L ? 1 : -1), (bz - az) * (cyc < L ? 1 : -1)) : p.yaw + ((p.u < 0.5 ? -1 : 1) * Math.PI / 2 - p.yaw) * 0.05;
        if (mv) sw = Math.sin(t * 6 + p.ph);
      } else if (p.m === 'run') { sw = Math.sin(t * 11 + p.ph) * 1.6; bob = Math.abs(Math.sin(t * 11 + p.ph)) * 0.06; }
      else if (p.m === 'staff') { // 점원은 가까이 온 손님 쪽으로 몸을 돌림
        const want = Math.hypot(px - p.x, pz - p.z) < 5 ? Math.atan2(px - p.x, pz - p.z) : p.base + Math.sin(t * 0.3 + p.ph) * 0.4;
        let d = want - p.base; d = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(d), Math.cos(d))));
        const e = p.base + d - p.yaw; p.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * 0.06;
      } else if (p.m === 'eat') nod = Math.pow(Math.max(0, Math.sin(t * 1.3 + p.ph)), 6);
      else if (p.m === 'type') nod = Math.sin(t * 9 + p.ph) * 0.15;
      const br = 1 + Math.sin(t * 1.8 + p.ph) * 0.015;
      Y.setFromAxisAngle(E, p.yaw);
      for (const [r, x, y, z, sx, sy, sz, col] of p.parts) {
        let ox = x, oy = y + p.y0 + bob, oz = z, ky = sy;
        if (r === 'L' || r === 'R') { const k = (r === 'L' ? 1 : -1) * sw; oz += k * 0.08; oy += Math.max(0, k) * 0.04; }
        else if (r === 'aL' || r === 'aR') { oz += (r === 'aL' ? -1 : 1) * sw * 0.07 + (p.m === 'type' ? (r === 'aL' ? 1 : -1) * nod * 0.1 : 0); }
        else if (r === 't') ky *= br;
        else if (r === 'h') { oy -= (p.m === 'eat' ? nod * 0.05 : 0); oz += (p.m === 'eat' ? nod * 0.05 : 0); }
        O.set(ox, oy, oz).applyQuaternion(Y).add(V.set(p.x, 0, p.z));
        pm.setMatrixAt(i, M.compose(O, Y, S.set(sx, ky, sz)));
        if (t === 0) pm.setColorAt(i, C.set(col));
        i++;
      }
    }
    pm.instanceMatrix.needsUpdate = true;
  }
  if (pm) { update(0, 0, Dp); pm.frustumCulled = false; pm.layers.set(LAYER); g.add(pm); }
  // 자리에서 주문하면 앞 탁자에 음식(식당: 쟁반, 밥, 국, 반찬 3개 / 카페: 잔과 받침)을 올림
  let food = null;
  function serve(x, z, yaw) {
    if (food) { g.remove(food); food.geometry.dispose(); }
    const sx = Math.sin(yaw), sz = Math.cos(yaw), fx = x + sx * 0.5, fz = z + sz * 0.5, it = kind === 'cafe'
      ? [[0, 0, 0.09, 0.015, '#f3efe8'], [0, 0.04, 0.045, 0.08, '#f8f6f2'], [0, 0.085, 0.04, 0.005, '#5a3a22']]
      : [[0, 0, 0.26, 0.02, '#8a5a3a'], [-0.09, 0.04, 0.06, 0.06, '#f4f1ea'], [-0.09, 0.072, 0.055, 0.005, '#fafafa'], [0.09, 0.04, 0.07, 0.06, '#3a2a22'], [0.09, 0.072, 0.065, 0.005, '#c0632f'], [-0.1, 0.02, 0.035, 0.02, '#e8e2d6', 0.13], [0, 0.02, 0.035, 0.02, '#e8e2d6', 0.13], [0.1, 0.02, 0.035, 0.02, '#e8e2d6', 0.13], [-0.1, 0.032, 0.03, 0.004, '#c23b22', 0.13], [0, 0.032, 0.03, 0.004, '#5b8c3a', 0.13], [0.1, 0.032, 0.03, 0.004, '#d9b45a', 0.13]];
    food = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 16), mat, it.length);
    it.forEach(([u, y, r, h, col, w = 0], i) => { V.set(fx + Math.cos(yaw) * u - sx * w, 0.775 + y + h / 2, fz - Math.sin(yaw) * u - sz * w); food.setMatrixAt(i, M.compose(V, Q, S.set(r, h, r))); food.setColorAt(i, C.set(col)); });
    food.frustumCulled = false; food.layers.set(LAYER); g.add(food);
  }
  return {
    group: g, W, D: Dp, H, update, serve, kind, door: [0, Dp / 2 - 0.6], counter, seats, spots, solid,
    dispose() { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}
