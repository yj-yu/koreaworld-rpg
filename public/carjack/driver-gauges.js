// 운전석의 화면: 계기판(속도가 바뀔 때만 다시 그림)과 가운데 화면, 장비 화면(반 초마다, 바뀐 것이 있을 때만).
// 속도, 기어, 연료와 배터리, 사이렌, 시각, 지도는 게임의 실제 값이다. 엔진 회전수와 공기압은 속도에서 지어낸 추정이다.
// 특정 회사의 화면을 옮기지 않고 차급마다 흔한 배치만 따른다. 글자는 언어를 타지 않게 숫자와 기호만 쓴다.
const { PI, min, max, abs, round, floor, sin, cos } = Math;
const FONT = 'system-ui';
/** 엔진 회전수(rpm, 추정): 네댓 단을 오르내리는 자동변속기 */
export function revs(kmh, top = 6) {
  const v = abs(kmh); if (v < 2) return 750;
  const g = [0, 18, 36, 58, 86, 120, 170, 400], i = g.findIndex(x => v < x), k = (v - g[i - 1]) / (g[i] - g[i - 1]);
  return (i === 1 ? 900 : 1500) + k * (top > 3 ? 1500 : 900);
}
function tools(c) {
  const text = (s, x, y, size, col, align = 'center', weight = 700) => { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const arc = (x, y, r, a, b, w, col) => { c.beginPath(); c.lineWidth = w; c.strokeStyle = col; c.arc(x, y, r, a, b); c.stroke(); };
  const disc = (x, y, r, col) => { c.beginPath(); c.fillStyle = col; c.arc(x, y, r, 0, 2 * PI); c.fill(); };
  const line = (x0, y0, x1, y1, w, col) => { c.beginPath(); c.lineWidth = w; c.strokeStyle = col; c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  /** 바늘 계기. v 0..1, marks: 눈금에 쓰는 수 */
  const dial = (x, y, r, v, marks, o = {}) => {
    const A = (o.from ?? .75) * PI, S = (o.sweep ?? 1.5) * PI, n = marks.length - 1, ink = o.ink || '#e9eef2';
    disc(x, y, r, o.face || '#0c1015'); arc(x, y, r - 1.5, 0, 2 * PI, 3, o.rim || '#59626c');
    if (o.red != null) arc(x, y, r * .9, A + S * o.red, A + S, r * .06, '#d8382c');
    for (let i = 0; i <= n * 2; i++) { const a = A + S * i / n / 2, k = i % 2 ? .87 : .8; line(x + cos(a) * r * k, y + sin(a) * r * k, x + cos(a) * r * .94, y + sin(a) * r * .94, i % 2 ? 1.5 : 3, ink); }
    marks.forEach((m, i) => { const a = A + S * i / n; if (m !== '') text(m, x + cos(a) * r * .62, y + sin(a) * r * .62, r * (o.num || .2), ink, 'center', 600); });
    const a = A + S * max(0, min(1, v)); line(x - cos(a) * r * .14, y - sin(a) * r * .14, x + cos(a) * r * .84, y + sin(a) * r * .84, max(3, r * .055), o.needle || '#ff5a3c'); disc(x, y, r * .11, o.cap || '#20262d');
  };
  const cells = (x, y, w, h, n, v, on, off) => { for (let i = 0; i < n; i++) box(x + i * w / n, y, w / n - 3, h, v * n > i + .02 ? on : off); };
  /** 연료 통 또는 전지 그림과 남은 양 */
  const tank = (x, y, w, r, on, off = '#2a333c') => {
    if (r.ev) { c.strokeStyle = on; c.lineWidth = 2; c.strokeRect(x, y - 7, 20, 14); box(x + 21, y - 3, 3, 6, on); } else { box(x + 2, y - 8, 12, 16, on); box(x + 4, y - 5, 8, 5, '#0b0f14'); line(x + 15, y - 5, x + 19, y - 1, 2, on); line(x + 19, y - 1, x + 19, y + 7, 2, on); }
    cells(x + 32, y - 5, w - 32, 10, 8, r.level, r.level < .12 ? '#ff6a4d' : on, off);
  };
  return { c, text, box, arc, disc, line, dial, cells, tank };
}
const gear = r => (r.kmh < 0 ? 'R' : 'D'), gearCol = (r, col) => (r.kmh < 0 ? '#ffad60' : col), upTo = (top, step) => Array.from({ length: top / step + 1 }, (_, i) => i * step);

// 모든 계기판은 속도 숫자를 맨 먼저 쓴다(tests/carjack.mjs가 첫 글자를 읽는다)
const FACES = {
  // 넓은 디지털 화면: 가운데 숫자, 양옆 굽은 막대
  wide(t, w, h, r, o) {
    t.box(0, 0, w, h, '#0a0f16'); t.text(abs(r.kmh), w / 2, h * .44, h * .46, '#f1f8ff'); t.text('km/h', w / 2, h * .74, h * .12, '#9fb0c0');
    for (const s of [-1, 1]) { const v = s < 0 ? abs(r.kmh) / o.top : r.ev ? r.level : r.rpm / 7000, x = w / 2 + s * w * .29, n = 14; for (let i = 0; i < n; i++) { const k = i / (n - 1), y = h * (.8 - .6 * k), q = x + s * sin(k * PI) * w * .05; t.box(q - w * .03, y, w * .06, h * .03, v > k * .98 && v > .01 ? o.on : '#22303d'); } }
    t.text(gear(r), w * .08, h * .3, h * .2, gearCol(r, o.on)); t.tank(w * .4, h * .91, w * .2, r, o.on);
  },
  // 은은한 두 원: 큰 차의 디지털 계기
  lounge(t, w, h, r, o) {
    t.box(0, 0, w, h, '#0d0c0e'); t.text(abs(r.kmh), w * .27, h * .47, h * .3, '#fff6e8'); t.text('km/h', w * .27, h * .68, h * .1, '#b7a78f');
    for (const [x, v] of [[.27, abs(r.kmh) / o.top], [.73, r.rpm / 6500]]) { t.arc(w * x, h * .5, h * .4, .75 * PI, 2.25 * PI, h * .035, '#3a332b'); t.arc(w * x, h * .5, h * .4, .75 * PI, (.75 + 1.5 * min(1, v)) * PI + .001, h * .05, o.on); }
    t.text((r.rpm / 1000).toFixed(1), w * .73, h * .47, h * .22, '#fff6e8'); t.text('x1000', w * .73, h * .66, h * .08, '#b7a78f');
    t.text(gear(r), w * .5, h * .36, h * .22, gearCol(r, o.on)); t.text(r.clock, w * .5, h * .6, h * .12, '#d8ccb8'); t.tank(w * .42, h * .88, w * .17, r, o.on);
  },
  // 바늘 두 개와 가운데 작은 화면
  twin(t, w, h, r, o) {
    t.box(0, 0, w, h, '#0b0d10'); t.text(abs(r.kmh), w / 2, h * .4, h * .24, o.on);
    t.dial(w * .22, h * .52, h * .44, r.rpm / 8000, ['0', 1, 2, 3, 4, 5, 6, 7, 8], { red: .8, needle: o.needle });
    t.dial(w * .78, h * .52, h * .44, abs(r.kmh) / o.top, upTo(o.top, 20), { num: .15, needle: o.needle });
    t.text('km/h', w / 2, h * .57, h * .09, '#9aa6b1'); t.text(gear(r), w / 2, h * .16, h * .16, gearCol(r, '#e9eef2')); t.tank(w * .42, h * .82, w * .16, r, '#dfe6ec');
  },
  // 전기차: 왼쪽 숫자, 오른쪽 출력과 전지
  volt(t, w, h, r, o) {
    t.box(0, 0, w, h, o.face || '#0c1118'); t.text(abs(r.kmh), w * .3, h * .42, h * .5, o.ink || '#f4fbff'); t.text('km/h', w * .3, h * .76, h * .12, '#8fa2b3');
    t.text(gear(r), w * .07, h * .42, h * .24, gearCol(r, o.on));
    t.cells(w * .56, h * .24, w * .38, h * .13, 16, abs(r.kmh) / o.top, o.on, '#25313d');
    t.text(round(r.level * 100) + '%', w * .94, h * .55, h * .18, o.ink || '#f4fbff', 'right'); t.tank(w * .56, h * .77, w * .38, r, '#7fe08d');
  },
  // 경차: 큰 바늘 하나
  single(t, w, h, r, o) {
    t.box(0, 0, w, h, '#101418'); t.text(abs(r.kmh), w * .82, h * .36, h * .27, '#eafff6'); t.text('km/h', w * .82, h * .56, h * .09, '#96a9a4');
    t.dial(w * .4, h * .54, h * .47, abs(r.kmh) / o.top, upTo(o.top, 20), { num: .17, face: '#f2f0e6', ink: '#22282c', rim: o.on, needle: '#e2502f', cap: '#2c3338' });
    t.text(gear(r), w * .82, h * .14, h * .15, gearCol(r, o.on)); t.tank(w * .7, h * .8, w * .25, r, o.on);
  },
  // 스포츠카: 가운데 원 둘레가 차오르고 숫자가 그 안에 있다
  sport(t, w, h, r, o) {
    t.box(0, 0, w, h, '#07080a'); t.text(abs(r.kmh), w / 2, h * .5, h * .34, '#ffffff'); const n = 36, v = abs(r.kmh) / o.top;
    for (let i = 0; i < n; i++) { const a = (.75 + 1.5 * i / (n - 1)) * PI, on = v * n > i + .02; t.line(w / 2 + cos(a) * h * .37, h * .52 + sin(a) * h * .37, w / 2 + cos(a) * h * .47, h * .52 + sin(a) * h * .47, 5, on ? i > n * .75 ? '#ff3b2f' : o.on : '#262a30'); }
    t.text('km/h', w / 2, h * .73, h * .09, '#a5abb3'); t.text(gear(r), w * .15, h * .5, h * .34, gearCol(r, o.on)); t.tank(w * .77, h * .5, w * .19, r, '#e8edf2');
    t.line(w * .27, h * .1, w * .2, h * .9, 3, '#3a4048'); t.line(w * .73, h * .1, w * .8, h * .9, 3, '#3a4048');
  },
  // 고전 로드스터: 둥근 시계 셋
  three(t, w, h, r, o) {
    const O = { face: '#f3ead6', ink: '#33291f', rim: '#c9ccd0', needle: '#b3261e', cap: '#3a3128' }; t.box(0, 0, w, h, '#231a14');
    t.text(abs(r.kmh), w * .5, h * .86, h * .15, '#ffe9c4');
    t.dial(w * .5, h * .42, h * .38, abs(r.kmh) / o.top, upTo(o.top, 40), { ...O, num: .2 }); t.dial(w * .2, h * .52, h * .36, r.rpm / 8000, ['0', 2, 4, 6, 8], { ...O, red: .8 }); t.dial(w * .8, h * .52, h * .36, r.level, ['E', '', 'F'], { ...O, num: .26, from: 1, sweep: 1 });
    t.text(gear(r), w * .38, h * .88, h * .13, gearCol(r, '#ffe9c4')); t.text('km/h', w * .63, h * .87, h * .08, '#cdbb98');
  },
  // 트럭과 버스: 큰 시계 둘 사이에 연료와 공기압
  heavy(t, w, h, r, o) {
    const O = { ink: o.on || '#f0f2f0', needle: o.needle || '#ff7a2e', face: '#0a0c0c' }; t.box(0, 0, w, h, o.back || '#17191b'); t.text(abs(r.kmh), w / 2, h * .2, h * .24, o.on || '#ffd27a');
    t.dial(w * .2, h * .52, h * .43, abs(r.kmh) / o.top, upTo(o.top, 20), { ...O, num: .17 }); t.dial(w * .8, h * .52, h * .43, r.rpm / 3500, ['0', 5, 10, 15, 20, 25, 30, 35], { ...O, num: .17, red: .8 });
    t.dial(w * .43, h * .6, h * .19, r.level, ['E', '', 'F'], { ...O, num: .32, from: 1, sweep: 1 }); t.dial(w * .57, h * .6, h * .19, r.air, ['0', '', '12'], { ...O, num: .32, from: 1, sweep: 1 });
    t.text(gear(r), w / 2, h * .9, h * .15, gearCol(r, '#e6ebe8')); t.text('km/h', w / 2, h * .36, h * .08, '#a3aaa6');
  },
  // 앞유리 밑의 가늘고 긴 띠
  strip(t, w, h, r, o) {
    t.box(0, 0, w, h, '#0e1012'); t.text(abs(r.kmh), w * .5, h * .5, h * .78, '#ffffff'); t.text('km/h', w * .6, h * .62, h * .26, '#98a1a9', 'left');
    t.text(gear(r), w * .4, h * .52, h * .5, gearCol(r, o.on), 'right'); t.cells(w * .03, h * .42, w * .3, h * .18, 20, abs(r.kmh) / o.top, o.on, '#2b3036'); t.tank(w * .74, h * .5, w * .23, r, '#dfe5ea');
  },
};
export const FACE_NAMES = Object.keys(FACES);

/** 계기판 한 장. paint(r)은 보이는 값이 바뀌었을 때만 그리고 true를 준다 */
export function createCluster(canvas, w, h, style, o) {
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext?.('2d'); if (!c) return null;
  const t = tools(c); let last;
  return { paint(r) {
    const key = [r.kmh, round(r.level * 40), r.ev, style === 'lounge' ? r.clock : ''].join(); if (key === last) return false;
    last = key; FACES[style](t, w, h, r, o); return true;
  } };
}

// ---- 가운데 화면과 장비 ----
export const SCREEN = 512, CELLS = { main: [0, 0, 512, 320], a: [0, 320, 256, 192], b: [256, 320, 256, 192] };
const LAMP = ['#4b545c', '#59636b', '#3f474e'];
const DEVICES = {
  // 내비게이션: 게임의 작은 지도를 그대로 옮긴다. 지도가 아직 없으면 방위만 보인다
  map(t, w, h, r, o) {
    const m = r.map, side = o.tall ? w : w * .66; t.box(0, 0, w, h, o.back || '#11171d');
    if (m) { const s = m.width * .62, k = s * h / side; t.c.drawImage(m, (m.width - s) / 2, (m.height - k) / 2, s, k, 0, 0, side, h); }
    else { t.disc(side / 2, h / 2, h * .3, '#1f2a33'); t.line(side / 2, h * .5, side / 2 + sin(r.yaw) * h * .22, h * .5 - cos(r.yaw) * h * .22, 6, o.on); }
    if (o.tall) { t.box(0, h * .84, w, h * .16, '#0b0f13'); t.text(r.clock, w * .5, h * .92, h * .09, '#eef4f8'); return; }
    t.box(side, 0, w - side, h, o.back || '#11171d'); t.text(r.clock, side + (w - side) / 2, h * .16, h * .13, o.ink); t.text(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][round(r.yaw / PI * 4 + 8) % 8], side + (w - side) / 2, h * .37, h * .13, o.on);
    for (let i = 0; i < 3; i++) { t.box(side + 14, h * (.52 + i * .15), w - side - 28, h * .11, o.ink === '#eef4f8' ? '#1f2830' : '#c3cfd4'); t.disc(side + 34, h * (.575 + i * .15), 8, i ? '#7d8b97' : o.on); t.box(side + 52, h * (.565 + i * .15), (w - side - 80) * [.9, .6, .75][i], 6, '#6b7883'); }
  },
  // 택시 요금기: 빨간 숫자
  meter(t, w, h, r) { t.box(0, 0, w, h, '#111416'); t.box(14, 16, w - 28, 84, '#1b0605'); t.text(r.fare.toLocaleString(), w - 26, 60, 62, '#ff4030', 'right'); t.disc(34, 128, 10, r.fare ? '#ff4030' : '#3a1512'); t.disc(66, 128, 10, r.fare ? '#143a1c' : '#37e06a'); for (let i = 0; i < 4; i++) t.box(16 + i * 58, 150, 48, 28, LAMP[i % 3]); },
  // 사이렌과 경광등 조작기: 켜면 단추에 불이 들어온다
  siren(t, w, h, r) { t.box(0, 0, w, h, '#1a1d20'); for (let i = 0; i < 8; i++) { const x = 14 + i % 4 * 58, y = 18 + floor(i / 4) * 62, on = r.siren && i < 5; t.box(x, y, 50, 50, on ? ['#ff4a3d', '#3d7bff', '#ff4a3d', '#3d7bff', '#ffc23d'][i] : LAMP[i % 3]); t.box(x + 14, y + 22, 22, 5, on ? '#fff' : '#8c969e'); } t.cells(16, 154, w - 32, 20, 10, r.siren ? .8 : 0, '#59e07a', '#2b3136'); },
  // 무전기: 채널 숫자와 단추
  radio(t, w, h, r) { t.box(0, 0, w, h, '#14171a'); t.box(14, 14, w - 28, 78, '#3a4a1e'); t.text('CH 07', 28, 54, 40, '#d9f27a', 'left'); t.text(r.clock, w - 26, 54, 28, '#d9f27a', 'right'); for (let i = 0; i < 10; i++) t.box(14 + i % 5 * 47, 106 + floor(i / 5) * 40, 40, 30, i === 4 ? '#c9502f' : LAMP[i % 3]); },
  // 줄지은 스위치: 켜진 표시등은 사이렌, 나머지는 꺼져 있다
  switches(t, w, h, r) { t.box(0, 0, w, h, '#202427'); for (let i = 0; i < 12; i++) { const x = 12 + i % 6 * 40, y = 14 + floor(i / 6) * 88; t.box(x, y, 32, 72, '#0d0f11'); t.box(x + 4, y + 6, 24, 30, '#3b4249'); t.disc(x + 16, y + 56, 6, r.siren && i < 4 ? '#ff5340' : i % 5 === 1 ? '#4fd070' : '#3b2220'); } },
  // 버스 문과 등 단추
  doors(t, w, h) { t.box(0, 0, w, h, '#24282b'); ['#37b45a', '#d5402e', '#37b45a', '#d5402e'].forEach((q, i) => { t.disc(38 + i * 60, 58, 24, '#0e1011'); t.disc(38 + i * 60, 58, 18, q); }); for (let i = 0; i < 6; i++) t.box(16 + i * 39, 116, 30, 50, LAMP[i % 3]); },
  // 적외선 카메라 같은 회록색 뒤쪽 화면
  camera(t, w, h, r) { t.box(0, 0, w, h, '#0c130d'); t.box(0, h * .45, w, h * .55, '#1d3020'); for (const s of [-1, 1]) t.line(w / 2 + s * 16, h * .45, w / 2 + s * 90, h, 4, '#8fd27a'); t.line(w * .3, h * .75, w * .7, h * .75, 3, '#ffcf4a'); t.text(r.clock, w - 12, 20, 22, '#b9e8a6', 'right'); },
};
/** devices: { main: 'map', a: 'siren', b: 'radio' } */
export function createScreens(canvas, devices, o) {
  canvas.width = canvas.height = SCREEN;
  const c = canvas.getContext?.('2d'); if (!c) return null;
  const t = tools(c), use = Object.entries(devices); let last;
  return { paint(r) {
    const key = [r.clock, r.siren, r.fare, r.at, round(r.yaw * 10), !!r.map].join(); if (key === last) return false;
    last = key;
    for (const [cell, kind] of use) { const [x, y, w, h] = CELLS[cell]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); DEVICES[kind](t, w, h, r, o); c.restore(); }
    return true;
  } };
}
