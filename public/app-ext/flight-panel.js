// 조종석 계기판(경비행기, 헬리콥터, 여객기 공용). 실제 비행 상태(속도, 고도, 승강 속도, 자세, 방위, 땅까지 높이)를 1초에 12번 그린다.
// 화면 배치는 요즘 유리 조종석의 일반형이고 특정 제조사 화면을 본뜨지 않는다. 속도는 바람 없는 대기 속도로 본다(추정).
// 화면 3장(비행, 항법, 엔진)을 텍스처 한 장에 그리고 메시 하나로 붙인다: 그리기 호출 1번.
const W = 400, H = 360, PI = Math.PI, { abs, round, max, min, floor } = Math;
const INK = '#eef6fb', DIM = '#93a7b5', LIVE = '#7dffc0', AMBER = '#ffc24a', RED = '#ff5a4f', FACE = '#05090d', CASE = '#1a2027';
// [x, 폭, 화면(0 비행, 1 항법, 2 엔진)], 모형 좌표 m(앞 +z, 왼쪽 +x). z 는 화면 면, tilt 는 위로 눕힌 정도, skirt 는 모형의 옛 화면을 가리는 아래 덮개 높이. 부조종석에도 같은 화면을 둔다
export const PANELS = {
  plane: { y: 1.41, z: 1.80, h: .235, w: .86, d: .06, tilt: .12, screens: [[.283, .262, 0], [0, .262, 1], [-.283, .262, 2]] },
  heli: { y: 1.265, z: 1.70, h: .225, w: 1.06, d: .16, tilt: .2, skirt: .16, screens: [[.39, .25, 0], [.13, .25, 1], [-.13, .25, 2], [-.39, .25, 0]] },
  airliner: { y: 4.03, z: 18.935, h: .3, w: 2.3, d: .02, tilt: .12, screens: [[.85, .33, 0], [.5, .33, 1], [0, .33, 2], [-.5, .33, 1], [-.85, .33, 0]] },
};
const deg = r => (round(r * 180 / PI) % 360 + 360) % 360;
/** 화면에 적을 값. roll 은 오른쪽으로 기울 때 + (fleet-aircraft.js updateAircraft) */
export function readings(c, kind) {
  const ms = c.speed || 0, vs = c.vy || 0, agl = Number.isFinite(c.agl) ? max(0, c.agl) : null;
  return {
    kmh: round(abs(ms) * 3.6), kt: round(abs(ms) * 1.9438), alt: round(c.pos.y), ft: round(c.pos.y * 3.2808 / 10) * 10, vs: agl != null && agl < .05 ? 0 : round(vs * 10) / 10,
    agl: agl == null ? null : round(agl), hdg: deg(-(c.yaw || 0)), pitch: c.pitch || 0, bank: c.roll || 0, power: round(100 * min(1, max(0, c.power || 0))),
    gear: kind !== 'airliner' ? null : c.agl == null || c.agl < 25,
  };
}
function painter(g) {
  const text = (s, x, y, size, color = INK, align = 'center') => { g.font = `bold ${size}px system-ui, sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const line = (x, y, u, v, w = 2, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); };
  const arc = (x, y, r, a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const shape = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  // 눈금 띠: 값이 가운데 창에 오도록 흐른다
  function tape(x, w, value, step, px, left) {
    box(x, 44, w, 256, 'rgba(6,12,18,.62)');
    clip(x, 44, w, 256, () => {
      const k = px / step, from = floor((value - 130 / k) / step) * step;
      for (let v = from; v < value + 130 / k + step; v += step) {
        const y = 172 - (v - value) * k;
        if (left && v < 0) continue;
        line(left ? x + w - 9 : x, y, left ? x + w : x + 9, y);
        if (abs(y - 172) > 32) text(String(v), left ? x + w - 13 : x + w - 6, y + 7, 20, INK, 'right');
      }
    });
    box(x, 148, w, 48, '#000'); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x + 1, 149, w - 2, 46);
    text(String(value), x + w - 7, 184, value > 999 || value < -99 ? 31 : 36, LIVE, 'right');
  }
  /** 비행 화면: 자세, 속도, 고도, 승강 속도, 방위 */
  function flight(r) {
    clip(0, 0, W, H, () => {
      g.save(); g.translate(200, 172); g.rotate(-r.bank); g.translate(0, r.pitch * 400);
      box(-500, -900, 1000, 900, '#1d74c4'); box(-500, 0, 1000, 900, '#7b4c28'); line(-500, 0, 500, 0, 3);
      for (let d = -40; d <= 40; d += 5) {
        if (!d) continue;
        const y = -d * PI / 180 * 400, w = d % 10 ? 18 : 38;
        line(-w, y, w, y); if (!(d % 10)) { text(String(abs(d)), -w - 5, y + 6, 17, INK, 'right'); text(String(abs(d)), w + 5, y + 6, 17, INK, 'left'); }
      }
      g.restore();
      // 기울기 눈금과 바늘
      g.save(); g.translate(200, 172); arc(0, 0, 112, -PI * .833, -PI * .167, 2, INK);
      for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { g.save(); g.rotate(a * PI / 180); line(0, -112, 0, a % 30 ? -119 : -125, 2); g.restore(); }
      g.rotate(-r.bank); shape(INK, [0, -110], [-8, -96], [8, -96]); g.restore();
      // 기체 표시
      shape(AMBER, [200, 172], [160, 194], [174, 194], [200, 181], [226, 194], [240, 194]); box(118, 169, 32, 6, AMBER); box(250, 169, 32, 6, AMBER);
      tape(0, 76, r.kmh, 20, 38, true); tape(302, 78, r.alt, 50, 38, false);
      box(0, 0, 76, 44, FACE); text('km/h', 38, 30, 21, DIM); box(302, 0, 98, 44, FACE); text('ALT m', 351, 30, 21, DIM);
      box(0, 300, 76, 60, FACE); text(r.kt + ' kt', 38, 336, 20); box(302, 300, 98, 60, FACE); text(r.ft + ' ft', 351, 336, r.ft > 9999 ? 18 : 20);
      // 승강 속도: 오른쪽 가는 띠, 위아래 20 m/s
      box(380, 44, 20, 256, 'rgba(6,12,18,.8)'); for (const v of [-20, -10, 0, 10, 20]) line(380, 172 - v * 6, 388, 172 - v * 6);
      const h = max(-20, min(20, r.vs)) * 6; box(389, h > 0 ? 172 - h : 172, 9, max(2, abs(h)), r.vs < -10 ? AMBER : LIVE);
      // 방위
      box(76, 312, 226, 48, 'rgba(6,12,18,.85)');
      clip(76, 312, 226, 48, () => { for (let a = -45; a <= 45; a++) { const v = (r.hdg + a + 360) % 360, x = 189 + a * 3.4; if (v % 10) continue; line(x, 312, x, 319); if (!(v % 30) && abs(a) > 11) text({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[v] || String(v / 10), x, 340, 19, v % 90 ? INK : AMBER); } });
      box(155, 322, 68, 36, '#000'); text(String(r.hdg).padStart(3, '0') + '°', 190, 350, 28, LIVE);
      if (r.agl != null && r.agl < 750) { box(150, 262, 100, 34, 'rgba(0,0,0,.6)'); text(String(r.agl) + ' m', 200, 288, 26, r.agl < 60 && r.vs < -6 ? RED : INK); }
    });
  }
  /** 항법 화면: 나침반과 기수 방향 */
  function nav(r) {
    box(0, 0, W, H, FACE);
    g.save(); g.translate(200, 196); arc(0, 0, 132, 0, 2 * PI, 2, DIM); arc(0, 0, 66, 0, 2 * PI, 1, '#3d5160');
    g.rotate(-r.hdg * PI / 180);
    for (let a = 0; a < 360; a += 10) {
      g.save(); g.rotate(a * PI / 180); line(0, -132, 0, a % 30 ? -124 : -116);
      if (!(a % 30)) text({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || String(a / 10), 0, -92, a % 90 ? 21 : 29, a % 90 ? INK : AMBER);
      g.restore();
    }
    g.restore();
    shape(LIVE, [200, 58], [191, 42], [209, 42]); line(200, 66, 200, 166, 2, LIVE); shape(INK, [200, 172], [184, 220], [200, 210], [216, 220]);
    box(158, 2, 84, 38, '#000'); text(String(r.hdg).padStart(3, '0') + '°', 201, 32, 32, LIVE);
    text('GS', 10, 26, 19, DIM, 'left'); text(r.kmh + ' km/h', 10, 52, 23, INK, 'left');
    text('AGL', 390, 26, 19, DIM, 'right'); text(r.agl == null ? '--' : r.agl + ' m', 390, 52, 23, INK, 'right');
  }
  /** 엔진 화면: 조종간으로 준 출력(추정 모형), 승강 속도, 바퀴 */
  function engine(r) {
    box(0, 0, W, H, FACE); const a0 = PI * .8, a = a0 + PI * 1.4 * r.power / 100;
    arc(200, 150, 100, a0, PI * 2.2, 16, '#26343f'); arc(200, 150, 100, a0, a, 16, r.power > 95 ? AMBER : LIVE);
    line(200 + 60 * Math.cos(a), 150 + 60 * Math.sin(a), 200 + 112 * Math.cos(a), 150 + 112 * Math.sin(a), 5);
    text(r.power + '%', 200, 168, 50); text('PWR', 200, 212, 23, DIM);
    line(20, 254, 380, 254, 2, '#3d5160'); text('V/S', r.gear == null ? 200 : 105, 284, 21, DIM); text((r.vs > 0 ? '+' : '') + r.vs.toFixed(1), r.gear == null ? 200 : 105, 324, 38, r.vs < -10 ? AMBER : INK); text('m/s', r.gear == null ? 200 : 105, 349, 19, DIM);
    if (r.gear != null) { text('GEAR', 295, 284, 21, DIM); text(r.gear ? 'DOWN' : 'UP', 295, 324, 36, r.gear ? LIVE : INK); }
  }
  return r => { [flight, nav, engine].forEach((f, i) => { g.save(); g.translate(i * W, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f(r); g.restore(); }); };
}
/** 계기판 메시와 갱신 함수. 그림판이 없는 환경(node 시험)이면 null */
export function flightPanel(T, kind) {
  const L = PANELS[kind], canvas = globalThis.document?.createElement?.('canvas');
  if (!L || !canvas) return null;
  canvas.width = W * 3; canvas.height = H + 8; // 아래 8줄은 틀 색
  const g = canvas.getContext('2d'); if (!g) return null;
  g.fillStyle = CASE; g.fillRect(0, H, W * 3, 8);
  const pos = [], uv = [], idx = [], C = Math.cos(L.tilt), S = Math.sin(L.tilt), at = (x, up, out) => [x, L.y + up * C + out * S, L.z + up * S - out * C];
  const quad = (p, t) => { const n = pos.length / 3; for (const q of p) pos.push(...q); uv.push(...t); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const plain = Array.from({ length: 4 }, () => [.5, 4 / (H + 8)]).flat(), w = L.w / 2, h = L.h / 2 + .02, low = -h - (L.skirt || 0);
  quad([at(w, low, 0), at(-w, low, 0), at(-w, h, 0), at(w, h, 0)], plain);
  quad([at(w, h, 0), at(-w, h, 0), at(-w, h, -L.d), at(w, h, -L.d)], plain);
  for (const s of [w, -w]) quad([at(s, low, 0), at(s, h, 0), at(s, h, -L.d), at(s, low, -L.d)], plain);
  for (const [x, sw, n] of L.screens) { const u = n / 3, v = 8 / (H + 8), k = L.h / 2, o = .004; quad([at(x + sw / 2, -k, o), at(x - sw / 2, -k, o), at(x - sw / 2, k, o), at(x + sw / 2, k, o)], [u, v, u + 1 / 3, v, u + 1 / 3, 1, u, 1]); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false })); mesh.name = 'flight-panel'; mesh.userData.ownMat = true;
  const draw = painter(g); let wait = 0, last = '';
  mesh.userData.update = (car, dt) => {
    if ((wait -= dt) > 0) return;
    wait = 1 / 12; const r = readings(car, kind), key = Object.values(r).map(v => typeof v === 'number' ? round(v * 200) : v).join();
    if (key === last) return;
    last = key; draw(r); map.needsUpdate = true;
  };
  return mesh;
}
