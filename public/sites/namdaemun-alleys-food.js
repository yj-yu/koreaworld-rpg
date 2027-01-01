// The food side of Namdaemun Market.
//   Kalguksu alley: the covered passage inside gate 6, west of the street from Hoehyeon exit 5 (42-1, Namdaemunsijang 4-gil). The map has one free
//   passage there, 6.8 m wide between two buildings; that it is this very one is an estimate, and so are the shops' fittings.
//   Hairtail alley: 16-17, Namdaemunsijang-gil (https://www.ktriptips.com/kor/tourspot/748018), the lane of 5 m the map has at that spot.
//   Hotteok: a cart on the big market street just west of that lane, where the map has the known hotteok shop (12, Namdaemun-ro). All shop names are made up.
import { PRICE, HOURS, openFood, crowd, queueLen, meal, talk, clock } from './namdaemun-alleys-rules.js';
const { sin, cos, atan2, hypot, max, min, PI, floor, round } = Math;
const rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
const F = (n, w = 800) => `${w} ${n}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
const won = n => n.toLocaleString('ko-KR');

// frames: a runs along the lane, b to its left hand wall; half: free width on each side
const frame = (x, z, ax, az, half) => { const l = hypot(ax, az), c = ax / l, s = -az / l; return { x, z, c, s, yaw: atan2(s, c), half, X: (a, b) => x + a * c + b * s, Z: (a, b) => z - a * s + b * c }; };
const KAL = frame(-41.67, 849.47, -.669, .743, 3.3), GAL = frame(-95.15, 713.5, -.049, .999, 2.25), HOT = frame(-106.66, 714.72, .9585, -.285, 1.3);
const KN = ['언덕 손칼국수', '둘째네 칼국수', '새벽솥 칼국수', '골목 손국수', '또순이 보리밥', '한그릇 칼국수', '은행나무집', '넉넉한 칼국수'], GN = ['바다솥 갈치조림', '양은냄비 갈치', '골목안 갈치집', '남쪽포구 조림'];
const UNIT = 4, KU = 4, TOP = .78, BENCH = .98;
const SPOTS = [[KAL.X(8, 0), KAL.Z(8, 0)], [GAL.X(16, 0), GAL.Z(16, 0)], [HOT.x, HOT.z]];

export function createFood(kit, net) {
  const { THREE: T, st, g } = kit, off = [], tmp = { x: 0, z: 0 };
  let shape = null, live = null, mesh = null, mist = null, state = 0, shown = false, close = 1e9, clockT = 0, now = 0;
  const seats = [], steam = [], people = { kal: [], galchi: [], hot: [] }; let list = null, listKey = '', eating = null, line = [], serveT = 6, me = null, ride = null;
  const Y = (f, a, b) => kit.ground(f.X(a, b), f.Z(a, b));

  // ---------------------------------------------------------------- pictures
  function* pictures(s) {
    const steel = (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#a3a9ad'); G.addColorStop(.5, '#878e93'); G.addColorStop(1, '#71787d'); c.fillStyle = G; c.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { c.fillStyle = `rgba(255,255,255,${rnd(i) * .09})`; c.fillRect(0, i, w, 1); } };
    const text = (c, t, x, y, f, col, al = 'center') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
    const board = (bg, fg, t, sub) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, h - 5, w, 5); text(c, t, w / 2, h * (sub ? .42 : .54), F(h * (sub ? .56 : .66)), fg); if (sub) text(c, sub, w / 2, h * .84, F(h * .2, 600), fg); };
    const both = (w, h, f) => s.cell(w, h, f, (c, a, b) => { f(c, a, b); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, a, b); });
    const pot = (c, x, y, r) => { c.fillStyle = '#9aa0a4'; c.fillRect(x - r, y - r * 1.1, r * 2, r * 1.1); c.fillStyle = '#c4c9cc'; c.fillRect(x - r * .7, y - r * 1.1, r * .35, r * 1.1); c.fillStyle = '#7f868a'; c.fillRect(x - r * 1.1, y - r * 1.25, r * 2.2, r * .2); };
    const kitchen = k => (c, w, h) => {
      c.fillStyle = '#b7b3a4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#98947f'; c.lineWidth = 1; for (let x = 0; x < w; x += 11) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 11) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? 'rgba(96,66,28,.13)' : 'rgba(40,34,26,.16)'; c.fillRect(rnd(i + k) * w, rnd(i * 3 + k) * h, 6 + 26 * rnd(i * 5), 10 + 60 * rnd(i * 7)); }
      c.fillStyle = '#fbf8e8'; c.fillRect(w * .2, 5, w * .6, 5); // tube light
      const M = k ? [['갈치조림', won(PRICE.galchi)], ['고등어구이', '10,000'], ['계란찜', '3,000'], ['공기밥', '1,000']] : [['손칼국수', won(PRICE.kal)], ['보리비빔밥', won(PRICE.bori)], ['찰밥', won(PRICE.chal)], ['비빔냉면', '9,000'], ['수제비', '9,000']];
      M.forEach(([a, p], i) => { const x = w * .06 + i * w * (k ? .19 : .155), l = w * (k ? .17 : .14); c.fillStyle = ['#efe4bd', '#dcd7c8', '#e6cf6f'][i % 3]; c.fillRect(x, 18, l, 30); text(c, a, x + l / 2, 28, F(11.5), i ? '#1f2a52' : '#a01c18'); text(c, p, x + l / 2, 41, F(10, 700), '#333'); });
      const shelf = y => { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(4, y + 4, w - 8, 9); c.fillStyle = '#6d7276'; c.fillRect(4, y, w - 8, 4); };
      const jar = (x, y, r, l, col) => { c.fillStyle = col; c.fillRect(x, y - l, r, l); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 1, y - l, 2, l); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + r - 3, y - l, 3, l); };
      for (const y of [84, 122, 158]) { shelf(y); let x = 8; for (let i = 0; x < w - 24; i++) { const q = rnd(i * 3.1 + y + k * 7), r = 9 + 15 * rnd(i * 5 + y); if (q < .28) { pot(c, x + r / 2 + 3, y, r / 2 + 2); x += 8; } else if (q < .55) for (let j = 0; j < 3 + q * 10; j++) { c.fillStyle = j & 1 ? '#d9d5c8' : '#aeaa9d'; c.fillRect(x, y - 3 - j * 3, r, 3); } else if (q < .9) jar(x, y, r, 12 + 13 * rnd(i * 7 + y), ['#8f2a1f', '#b98a2f', '#3f6148', '#5a5f66', '#c9bfa5', '#6b4a33', '#2f4c73'][floor(q * 70) % 7]); x += r + 3 + 7 * rnd(i * 11); } }
      for (let i = 0; i < 9; i++) { const x = w * .52 + i * 11, l = 14 + 12 * rnd(i); c.fillStyle = '#4c5054'; c.fillRect(x, 126, 1.6, l); c.fillStyle = i % 2 ? '#c9cdd0' : '#7a5230'; c.beginPath(); c.ellipse(x + 1, 127 + l, 4.5, 3.5, 0, 0, 7); c.fill(); }
      const fx = k ? 8 : w - 76; c.fillStyle = '#9ea5aa'; c.fillRect(fx, 52, 68, h - 52); c.fillStyle = '#7f868b'; c.fillRect(fx + 33, 52, 2, h); c.fillRect(fx, 128, 68, 2); c.fillStyle = '#d5d9db'; c.fillRect(fx + 26, 86, 3, 28); c.fillRect(fx + 39, 86, 3, 28); c.fillStyle = '#e8d9a0'; c.fillRect(fx + 8, 62, 16, 20); c.fillStyle = '#b5372a'; c.fillRect(fx + 45, 66, 14, 10); // steel refrigerator with notes on it
      c.fillStyle = '#c8b43c'; c.fillRect(0, 70, w, 2); c.fillRect(w * .3, 70, 2, h); // gas pipe
      const G = c.createLinearGradient(0, h * .55, 0, h); G.addColorStop(0, 'rgba(30,26,20,0)'); G.addColorStop(1, 'rgba(24,20,16,.8)'); c.fillStyle = G; c.fillRect(0, h * .55, w, h);
    };
    const lamp = f => (c, w, h) => { f(c, w, h); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, w, h); c.fillStyle = '#fffbe6'; c.fillRect(w * .2, 5, w * .6, 6); };
    const wavy = (c, w, h, col, n, k, wd = 2) => { c.strokeStyle = col; c.lineWidth = wd; for (let i = 0; i < n; i++) { let x = rnd(i + k) * w, y = rnd(i * 3 + k) * h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { c.quadraticCurveTo(x + (rnd(i * 7 + j) - .5) * w * .5, y + (rnd(i * 5 + j) - .5) * h * .5, x = min(w, max(0, x + (rnd(i + j * 11) - .5) * w * .4)), y = min(h, max(0, y + (rnd(i * 2 + j * 13) - .5) * h * .4))); } c.stroke(); } };
    const fish = (c, x, y, l, k) => { c.save(); c.translate(x, y); const G = c.createLinearGradient(0, -k, 0, k); G.addColorStop(0, '#7f8c9a'); G.addColorStop(.35, '#f4f8fb'); G.addColorStop(.7, '#c5d0da'); G.addColorStop(1, '#8696a4'); c.fillStyle = G; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .1, -k * 1.2, l * .22, -k); c.lineTo(l * .7, -k * .8); c.lineTo(l, 0); c.lineTo(l * .7, k * .7); c.lineTo(l * .2, k); c.quadraticCurveTo(l * .07, k * .8, 0, 0); c.fill(); c.fillStyle = '#14181c'; c.beginPath(); c.arc(l * .09, -k * .15, max(1, k * .22), 0, 7); c.fill(); c.restore(); };
    // under the lamps of the alleys: the same picture, dimmed, as light
    const warm = (w, h, f, k = .3) => s.cell(w, h, f, (c, a, b) => { f(c, a, b); c.fillStyle = `rgba(14,8,0,${1 - k})`; c.fillRect(0, 0, a, b); });
    const C = { steel: warm(64, 64, steel, .2) };
    yield; C.kal = s.cell(400, 224, kitchen(0), lamp(kitchen(0))); yield; C.gal = s.cell(400, 224, kitchen(1), lamp(kitchen(1)));
    C.front = warm(256, 60, (c, w, h) => { steel(c, w, h); c.fillStyle = '#23456f'; c.fillRect(8, 8, w - 16, h - 18); ['칼국수', '보리밥', '찰밥', '냉면'].forEach((t, i) => text(c, t, 38 + i * 60, 26, F(15), i & 1 ? '#e6cf78' : '#dfe3e6')); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, h - 12, w, 12); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(30,24,18,.25)'; c.fillRect(rnd(i) * w, h * .4, 9, h); } });
    C.red = warm(256, 60, (c, w, h) => { steel(c, w, h); c.fillStyle = '#7d221b'; c.fillRect(8, 8, w - 16, h - 18); text(c, '갈치조림 전문', w * .3, 27, F(19), '#eadba8'); fish(c, w * .56, 28, 96, 6); });
    C.wood = warm(128, 24, (c, w, h) => { c.fillStyle = '#9a6d42'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(60,34,14,${.1 + rnd(i) * .2})`; c.fillRect(0, rnd(i * 3) * h, w, 1); } });
    yield; C.arch = both(512, 72, (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#fff6d6'); G.addColorStop(1, '#f1d98e'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.strokeStyle = '#8c2a1c'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); text(c, '남대문시장 칼국수 골목', w / 2, 39, F(42), '#8c1f14'); });
    C.garch = both(512, 72, (c, w, h) => { c.fillStyle = '#12355e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9f2f8'; c.fillRect(0, h - 6, w, 6); fish(c, 14, 32, 130, 15); text(c, '갈치조림 골목', 330, 36, F(46), '#fff'); });
    const sg = [['#b3261e', '#fff'], ['#f2c23c', '#3a1a08'], ['#1d5a43', '#fff6d0'], ['#f6f1e2', '#b3261e'], ['#274b86', '#fff']];
    yield; C.names = [...KN, ...GN].map((n, i) => both(236, 38, board(...sg[i % 5], n)));
    C.hot = both(256, 56, (c, w, h) => { c.fillStyle = '#d8371f'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd84a'; c.fillRect(0, h - 7, w, 7); text(c, '야채호떡', w / 2, 27, F(42), '#fff'); });
    C.price = both(128, 80, (c, w, h) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); ['야채 2,500', '꿀씨앗 2,500', '단팥 2,500'].forEach((t, i) => text(c, t, w / 2, 16 + i * 24, F(18), i ? '#333' : '#c3271b')); });
    C.roof = s.cell(96, 96, (c, w, h) => { c.fillStyle = '#c9d3c6'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(70,90,80,.25)'; c.fillRect(x, 0, 3, h); } c.fillStyle = 'rgba(90,80,50,.22)'; for (let i = 0; i < 22; i++) c.fillRect(rnd(i) * w, rnd(i * 5) * h, 18 * rnd(i * 2), 26 * rnd(i * 9)); c.fillStyle = '#6c7478'; c.fillRect(0, 0, w, 7); }, (c, w, h) => { c.fillStyle = '#5f5a48'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a4638'; for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 3, h); });
    C.tarp = s.cell(64, 48, (c, w, h) => { for (let i = 0; i < 4; i++) { c.fillStyle = i & 1 ? '#efe9d8' : '#c0332a'; c.fillRect(i * w / 4, 0, w / 4, h); } c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, h - 5, w, 5); }, (c, w, h) => { c.fillStyle = '#241208'; c.fillRect(0, 0, w, h); });
    C.blue = s.cell(48, 48, (c, w, h) => { c.fillStyle = '#2c5f9c'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1); } });
    yield; C.broth = warm(64, 64, (c, w, h) => { c.fillStyle = '#d9caa0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,250,225,.75)'; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(rnd(i) * w, rnd(i * 4) * h, 1 + 4 * rnd(i * 6), 0, 7); c.fill(); } c.strokeStyle = '#8d9499'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 1, 0, 7); c.stroke(); });
    C.dough = warm(128, 48, (c, w, h) => { c.fillStyle = '#b98d5a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,253,244,.8)'; c.fillRect(3, 3, w - 6, h - 6); for (let i = 0; i < 6; i++) { c.save(); c.translate(6 + i * 20, 8); wavy(c, 17, 32, '#ead9ad', 9, i * 7, 2.4); wavy(c, 17, 32, '#fff8e2', 6, i * 5, 1.6); c.restore(); } });
    C.side = warm(128, 40, (c, w, h) => { steel(c, w, h); [['#b8301c', '#e2583a'], ['#3f6d2f', '#7da35a'], ['#c9501f', '#f0a23c'], ['#e8e2cc', '#c8d9a4']].forEach(([a, b], i) => { c.fillStyle = '#5b6165'; c.fillRect(4 + i * 31, 4, 27, 32); c.save(); c.translate(6 + i * 31, 6); c.fillStyle = a; c.fillRect(0, 0, 23, 28); wavy(c, 23, 28, b, 12, i * 9, 2); c.restore(); }); });
    C.stew = warm(96, 96, (c, w, h) => stewTop(c, w, h, 1)); C.fish = warm(160, 56, (c, w, h) => { c.fillStyle = '#dfe9ee'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = i & 1 ? '#fff' : '#bccbd4'; c.fillRect(rnd(i) * w, rnd(i * 3) * h, 5, 4); } for (let i = 0; i < 5; i++) fish(c, 5 + rnd(i) * 8, 7 + i * 10.5, 144, 4.4); });
    yield; C.pan = warm(160, 96, (c, w, h) => { c.fillStyle = '#2b2622'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(214,160,60,.35)'; c.fillRect(6, 6, w - 12, h - 12); for (let i = 0; i < 11; i++) { const x = 20 + (i % 4) * 39 + (i > 3 && i < 8 ? 6 : 0), y = 19 + floor(i / 4) * 29; const G = c.createRadialGradient(x, y, 2, x, y, 14); G.addColorStop(0, '#c98428'); G.addColorStop(.7, '#e3ab50'); G.addColorStop(1, '#8a5216'); c.fillStyle = G; c.beginPath(); c.arc(x, y, 13.5, 0, 7); c.fill(); c.fillStyle = 'rgba(80,110,50,.5)'; c.fillRect(x - 5, y - 2, 4, 2); c.fillRect(x + 2, y + 4, 3, 2); } });
    C.stack = warm(32, 48, (c, w, h) => { for (let y = 0; y < h; y += 6) { c.fillStyle = y % 12 ? '#dcd8cb' : '#cfcabb'; c.fillRect(0, y, w, 6); c.fillStyle = 'rgba(40,36,28,.45)'; c.fillRect(0, y + 5, w, 1.4); } });
    C.bulb = s.cell(16, 16, (c, w, h) => { c.fillStyle = '#fff3cf'; c.fillRect(0, 0, w, h); }, (c, w, h) => { c.fillStyle = '#ffe2a0'; c.fillRect(0, 0, w, h); });
    C.tray = warm(48, 48, (c, w, h) => { c.fillStyle = '#cbc7ba'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9d998a'; for (let i = 6; i < 24; i += 6) { c.beginPath(); c.arc(w / 2, h / 2, i, 0, 7); c.stroke(); } });
    return C;
  }
  function stewTop(c, w, h, full) { // braised hairtail: red broth, white fish pieces, radish, spring onion
    c.fillStyle = '#7e8488'; c.fillRect(0, 0, w, h); c.fillStyle = full ? '#a92a12' : '#8a2411'; c.beginPath(); c.arc(w / 2, h / 2, w * .46, 0, 7); c.fill();
    const n = full ? 5 : 2; for (let i = 0; i < n; i++) { c.save(); c.translate(w * (.32 + .36 * rnd(i * 3 + 1)), h * (.2 + .6 * (i + .5) / n)); c.rotate((rnd(i) - .5) * .8); c.fillStyle = '#d9d3cc'; c.fillRect(-w * .2, -h * .07, w * .4, h * .14); c.fillStyle = 'rgba(178,44,18,.72)'; c.fillRect(-w * .2, -h * .07, w * .4, h * .075); c.strokeStyle = 'rgba(70,20,10,.6)'; c.strokeRect(-w * .2, -h * .07, w * .4, h * .14); c.restore(); }
    for (let i = 0; i < (full ? 30 : 12); i++) { c.fillStyle = ['#4f8a34', '#d8512a', '#8fba5c', '#5a160a'][i % 4]; c.fillRect(w * (.2 + .6 * rnd(i * 5 + 2)), h * (.2 + .6 * rnd(i * 7 + 3)), 4, 3); }
  }

  // ---------------------------------------------------------------- the two alleys and the cart
  function* build() {
    const s = shape = new kit.Shape(T, { w: 1024, h: 1024 }), C = yield* pictures(s); yield;
    const cyl = (x, y, z, r, h, o = {}, n = 10, cap) => { const q = new T.CylinderGeometry(r, o.r2 ?? r, h, n, 1, true); s.add(q, [x, y + h / 2, z], o); q.dispose(); if (cap) { const d = new T.CircleGeometry(r * .96, n); d.rotateX(-PI / 2); s.add(d, [x, y + h * (o.level ?? .86), z, rnd(x * 9) * 6], { cell: cap }); d.dispose(); } };
    const at = (f, sd) => { // furniture of one side: d metres from the middle of the lane, towards that wall
      const P = (a, y, d) => [f.X(a, sd * d), y, f.Z(a, sd * d)], back = sd > 0 ? 's' : 'n';
      return {
        P, box: (a, y, d, w, h, dp, o = {}) => s.box(f.X(a, sd * d), y, f.Z(a, sd * d), w, h, dp, { yaw: f.yaw, skip: 'b' + (o.open ? '' : back), ...o }),
        face: (a0, a1, y0, y1, d, o) => sd > 0 ? s.quad(P(a1, y0, d), P(a0, y0, d), P(a0, y1, d), P(a1, y1, d), o) : s.quad(P(a0, y0, d), P(a1, y0, d), P(a1, y1, d), P(a0, y1, d), o),
        cyl: (a, y, d, r, h, o, n, cap) => cyl(f.X(a, sd * d), y, f.Z(a, sd * d), r, h, o, n, cap),
      };
    };
    const bulb = (x, y, z) => { const q = new T.SphereGeometry(.06, 5, 3); s.add(q, [x, y, z], { cell: C.bulb }); q.dispose(); s.box(x, y + .05, z, .035, .07, .035, { color: 0x222222, skip: 'tb' }); };
    const solids = [];
    // kalguksu: kitchens on both sides, a steel counter, a long bench, the narrow walk between them
    for (let i = 0; i < KU * 2; i++) {
      const sd = i & 1 ? 1 : -1, a = (i >> 1) * UNIT + 2.3, u = at(KAL, sd), y = Y(KAL, a, sd * 1.4), y0 = y - .25;
      u.face(a - 1.96, a + 1.96, y0, y + 2.75, 3.22, { cell: C.kal, color: 0xe2ddd0 });
      if (i < 2) u.face(a - 2, a - 1.96, y0, y + 2.75, 3.2, { color: 0x888880 });
      u.box(a, y0, 1.56, 3.9, TOP + .25, .56, { cell: C.front, top: C.steel }); u.box(a, y + TOP, 1.8, 3.9, .26, .1, { cell: C.steel });
      u.box(a, y + .43, BENCH, 3.8, .045, .28, { cell: C.wood, open: 1 }); for (const e of [-1.6, 0, 1.6]) u.box(a + e, y0, BENCH, .05, .68, .22, { color: 0x4b4f52, skip: 'tb' });
      // stove with two cauldrons, dough board, side dishes, bowls
      const k = i & 2 ? -1 : 1; u.box(a + k * .95, y0, 2.62, 1.75, .92, .7, { cell: C.steel, skip: 'b' });
      for (const e of [.5, 1.36]) { u.cyl(a + k * e, y + .67, 2.62, .33, .34, { cell: C.steel, r2: .3 }, 12, C.broth); u.cyl(a + k * e, y + .99, 2.62, .35, .03, { cell: C.steel }, 12); const p = u.P(a + k * e, y + 1.0, 2.62); steam.push([...p, .62]); }
      u.box(a - k * .95, y + .72, 2.5, 1.5, .06, .55, { cell: C.wood, top: C.dough }); u.box(a - k * .95, y0, 2.5, 1.4, .97, .45, { color: 0x6d7276, skip: 'tb' });
      u.box(a - k * .55, y + TOP + .26, 1.8, 1.25, .07, .34, { cell: C.steel, top: C.side });
      for (let j = 0; j < 3; j++) u.cyl(a + k * (.55 + j * .28), y + TOP + .26, 1.86, .1, .16 + .05 * rnd(i + j), { cell: C.stack, level: 1 }, 8, C.tray);
      for (const e of [-1.2, 1.1]) { u.cyl(a + e, y + TOP, 1.66, .04, .13, { color: 0xc8ccd0 }, 6); u.box(a + e + .16, y + TOP, 1.66, .13, .1, .09, { color: 0xd9e6ee }); }
      u.box(a, y + 2.28, 2.05, 3.5, .5, .06, { cell: C.names[i], open: 1, skip: 'be' + 'w' }); // the shop's sign over the counter
      for (const e of [-1.1, 1.1]) { const p = u.P(a + e, y + 2.02, 1.5); bulb(...p); s.bar([p[0], p[1] + .1, p[2]], [p[0], y + 3.1, p[2]], .008, { sides: 3, color: 0x222222 }); }
      seats.push(...[-1.35, -.45, .45, 1.35].map((e, j) => ({ kind: 'kal', unit: i, name: KN[i], x: KAL.X(a + e, sd * BENCH), z: KAL.Z(a + e, sd * BENCH), y, tx: KAL.X(a + e, sd * 1.5), tz: KAL.Z(a + e, sd * 1.5), ax: KAL.X(a + e, 0), az: KAL.Z(a + e, 0), n: j })));
      people.kal.push({ x: KAL.X(a - k * .5, sd * 2.12), z: KAL.Z(a - k * .5, sd * 2.12), y, yaw: atan2(-sd * KAL.s, -sd * KAL.c), unit: i });
      if (i < 2) { solids.push([KAL, 8.3, 2.05, 16, 1.6, 2.4, sd, y]); yield; } else yield;
    }
    { // roof of corrugated plastic, and the frame at each end
      const L = 16.8, y = Y(KAL, 8, 0) + 3.05, q = (a, b, h) => [KAL.X(a, b), y + h, KAL.Z(a, b)];
      for (let j = 0; j < 6; j++) for (const sd of [-1, 1]) { const a0 = .1 + j * L / 6, a1 = a0 + L / 6, e = [q(a0, 3.28 * sd, 0), q(a1, 3.28 * sd, 0), q(a1, 0, .5), q(a0, 0, .5)], o = { cell: C.roof }; if (sd < 0) { s.quad(e[0], e[1], e[2], e[3], o); s.quad(e[3], e[2], e[1], e[0], o); } else { s.quad(e[1], e[0], e[3], e[2], o); s.quad(e[2], e[3], e[0], e[1], o); } }
      for (const a of [.2, L]) {
        const yb = Y(KAL, a, 0) - .2; for (const b of [-3.2, -.95, .95, 3.2]) s.box(KAL.X(a, b), yb, KAL.Z(a, b), .08, 3.25, .08, { yaw: KAL.yaw, color: 0x8b9094, skip: 'tb' });
        for (const b of [-2.08, 2.08]) s.box(KAL.X(a, b), yb, KAL.Z(a, b), .05, 1.1, 2.2, { yaw: KAL.yaw, cell: C.blue });
        s.box(KAL.X(a, 0), yb + 2.62, KAL.Z(a, 0), .1, .78, 6.5, { yaw: KAL.yaw, cell: C.arch, skip: '' });
        s.quad(q(a, a < 1 ? -3.28 : 3.28, .28), q(a, a < 1 ? 3.28 : -3.28, .28), q(a, 0, .5), q(a, 0, .5), { color: 0xc9d3c6 });
      }
    }
    yield;
    // hairtail: stoves with rows of battered pots before the shops, a table or two under the awning on the other side
    for (let i = 0; i < 4; i++) {
      const sd = i & 1 ? 1 : -1, a = 6.6 + i * 6.2, u = at(GAL, sd), v = at(GAL, -sd), y = Y(GAL, a, sd * 1.6), y0 = y - .35;
      u.face(a - 2, a + 2, y0 + .3, y + 2.6, 2.16, { cell: C.gal });
      u.box(a - .1, y0, 1.7, 3, .72 + .35, .75, { cell: C.red, top: C.steel, open: 1 });
      for (let j = 0; j < 7; j++) { const e = -1.35 + (j % 4) * .5 + (j > 3 ? .24 : 0), d = j > 3 ? 1.9 : 1.55; u.cyl(a + e, y + .74, d, .19, .12, { cell: C.steel, color: 0xe6c98a, r2: .16, level: .8 }, 9, C.stew); if (j % 3 === 0) steam.push([...u.P(a + e, y + .84, d), .42]); }
      u.box(a + .95, y + .72, 1.68, .9, .1, .62, { color: 0xeef3f6, top: C.fish, open: 1 });
      const p0 = (e, h, d) => u.P(a + e, y + h, d), rev = sd < 0, Q = (p, o) => { s.quad(...(rev ? p : [p[1], p[0], p[3], p[2]]), o); s.quad(...(rev ? [p[3], p[2], p[1], p[0]] : [p[2], p[3], p[0], p[1]]), o); };
      for (const e of [-2.1, -.7, .7]) Q([p0(e, 2.25, .95), p0(e + 1.4, 2.25, .95), p0(e + 1.4, 2.72, 2.2), p0(e, 2.72, 2.2)], { cell: C.tarp });
      u.box(a, y + 2.74, 2.1, 3.7, .56, .1, { cell: C.names[8 + i], open: 1, skip: 'b' });
      for (const e of [-1.2, .6]) bulb(...p0(e, 2.1, 1.3));
      people.galchi.push({ x: GAL.X(a - .2, sd * 2.05), z: GAL.Z(a - .2, sd * 2.05), y, yaw: atan2(-sd * GAL.s, -sd * GAL.c), unit: i });
      // the table opposite
      const ty = Y(GAL, a, -sd * 1.75); v.box(a, ty + .66, 1.72, 1.05, .04, .62, { cell: C.tray, color: 0xf2f2ee, open: 1 }); for (const e of [-.42, .42]) for (const d of [1.5, 1.95]) v.box(a + e, ty - .2, d, .035, .87, .035, { color: 0x9aa0a4, skip: 'tb' });
      v.cyl(a, ty + .7, 1.72, .12, .07, { color: 0x33363a }, 8); if (i & 1) { v.cyl(a, ty + .77, 1.72, .17, .1, { cell: C.steel, color: 0xe6c98a, level: .8 }, 9, C.stew); steam.push([...v.P(a, ty + .86, 1.72), .4]); }
      for (const e of [-.85, .85]) { v.cyl(a + e, ty - .15, 1.72, .15, .6, { color: [0xa23a2c, 0x2f5a90][i & 1], r2: .19, level: 1 }, 8, s.plain); seats.push({ kind: 'galchi', unit: i, name: GN[i], x: GAL.X(a + e, -sd * 1.72), z: GAL.Z(a + e, -sd * 1.72), y: ty, tx: GAL.X(a + e * .62, -sd * 1.72), tz: GAL.Z(a + e * .62, -sd * 1.72), mx: GAL.X(a, -sd * 1.72), mz: GAL.Z(a, -sd * 1.72), top: .7, ax: GAL.X(a + e, -sd * .75), az: GAL.Z(a + e, -sd * .75), n: e > 0 ? 1 : 0 }); }
      solids.push([GAL, a - .1, 1.75, 3, .85, .8, sd, y], [GAL, a, 1.74, 1.05, .62, .7, -sd, ty]); yield;
    }
    { // the arch sign where the lane begins, high above the way
      const a = 3.2, y = Y(GAL, a, 0); for (const b of [-2.05, 2.05]) s.box(GAL.X(a, b), y - .3, GAL.Z(a, b), .1, 4.1, .1, { yaw: GAL.yaw, color: 0x55606a, skip: 'b' });
      s.box(GAL.X(a, 0), y + 3.1, GAL.Z(a, 0), .14, .66, 4.3, { yaw: GAL.yaw, cell: C.garch, skip: '' });
    }
    { // hotteok cart: guests on the street side, the bakers with their backs to the wall
      const u = at(HOT, -1), y = Y(HOT, 0, -.4), y0 = y - .25;
      u.box(0, y0, 0, 2.5, 1.1, .95, { cell: C.steel, open: 1 }); u.box(-.15, y + .85, 0, 1.75, .07, .8, { color: 0x3a3430, top: C.pan, open: 1 }); u.face(-1.1, 1.1, y + .12, y + .72, .485, { cell: C.hot });
      u.box(1, y + .85, .1, .34, .2, .4, { color: 0xb98a5a, open: 1 }); u.cyl(1, y + 1.05, .05, .05, .16, { color: 0xf7f3e8 }, 6); u.cyl(1.05, y + .85, -.28, .11, .16, { color: 0x4a2a16 }, 8, s.plain);
      for (const e of [-1.25, 1.25]) for (const d of [-.5, .55]) u.box(e, y0, d, .04, 2.6, .04, { color: 0xb8bdc1, skip: 'tb' });
      const p = (e, h, d) => u.P(e, y + h, d); for (let j = 0; j < 3; j++) { const e0 = -1.4 + j * .933, e1 = e0 + .933; s.quad(p(e0, 2.12, .95), p(e1, 2.12, .95), p(e1, 2.5, -.65), p(e0, 2.5, -.65), { cell: C.tarp }); s.quad(p(e0, 2.5, -.65), p(e1, 2.5, -.65), p(e1, 2.12, .95), p(e0, 2.12, .95), { cell: C.tarp }); }
      u.box(0, y + 2.02, .93, 2.3, .42, .05, { cell: C.hot, open: 1 }); u.box(1.5, y + 1.05, .5, .5, .42, .03, { cell: C.price, open: 1 }); u.box(1.5, y0, .48, .04, 1.35, .04, { color: 0x777777, skip: 'tb' });
      bulb(...p(-.6, 1.95, .3)); bulb(...p(.5, 1.95, .3)); for (const e of [-.7, 0, .45]) steam.push([...p(e, .98, 0), .4]);
      people.hot.push({ x: HOT.X(-.35, .72), z: HOT.Z(-.35, .72), y, yaw: atan2(-HOT.s, -HOT.c) }, { x: HOT.X(.75, .72), z: HOT.Z(.75, .72), y, yaw: atan2(-HOT.s, -HOT.c) });
      solids.push([HOT, 0, 0, 2.5, .95, 2.4, -1, y]);
    }
    yield;
    // after closing: sheets before the stoves, last in the index, hairtail first since that alley opens later and both close at 21:00
    range.push(s.i.length);
    for (let i = 0; i < 4; i++) {
      const sd = i & 1 ? 1 : -1, a = 6.6 + i * 6.2, u = at(GAL, sd), y = Y(GAL, a, sd * 1.6), rev = sd < 0;
      for (let j = 0; j < 3; j++) { const e = a - 1.65 + j * 1.08, w = [0, .05, -.03][j]; u.face(e, e + 1.08, y - .2, y + 1.02, 1.26 + w, { cell: C.blue }); const p = [u.P(e + 1.08, y + 1.02, 1.26 + w), u.P(e, y + 1.02, 1.26 + w), u.P(e, y + 1.22, 2.12), u.P(e + 1.08, y + 1.22, 2.12)]; s.quad(...(rev ? [p[1], p[0], p[3], p[2]] : p), { cell: C.blue, normal: [0, 1, 0] }); }
      for (let j = 0; j < 12; j++) u.face(a - 2, a + 2, y + 1.2 + j * .117, y + 1.31 + j * .117, 2.12, { color: j & 1 ? 0x8d9396 : 0x7c8286 }); // roller shutter
    }
    range.push(s.i.length); yield;
    for (let i = 0; i < KU * 2; i++) { const sd = i & 1 ? 1 : -1, a = (i >> 1) * UNIT + 2.3, u = at(KAL, sd), y = Y(KAL, a, sd * 1.4); for (let j = 0; j < 5; j++) { const e = a - 1.96 + j * .784, w = [0, .04, -.03, .05, .01][j]; u.face(e, e + .784, y + .56, y + 2.27, 1.24 + w, { cell: C.blue, color: j & 1 ? 0xffffff : 0xe4e4e4 }); } }
    range.push(s.i.length); yield;
    mesh = s.mesh({ roughness: .72 }); light(1); mesh.visible = false; mesh.name = 'site-namdaemun-food'; kit.scene.add(mesh);
    off.push(kit.solid(solids.map(([f, a, d, w, dp, h, sd, y]) => ({ x: f.X(a, sd * d), z: f.Z(a, sd * d), w, d: dp, yaw: f.yaw, y0: y - .5, y1: y + h })))); yield;
    yield* dishes();
    for (const [k, v] of Object.entries(people)) for (const [i, p] of v.entries()) Object.assign(p, { id: `ndm-${k}-${i}`, uid: `ndm-${k}-${i}`, sex: rnd(i * 7 + v.length) < .8 ? '여자' : '남자', age: 48 + floor(rnd(i * 3 + 5) * 20), mode: 'stand', duty: 'cook', task: 'serve', inside: k === 'kal', col: [0xa93226, 0x2e5d8c, 0x3f6b46, 0x8a5a2b][i % 4] });
    for (const [i, q] of seats.entries()) q.yaw = kit.face(q.x, q.z, q.tx, q.tz), q.who = { id: 'ndm-guest-' + i, uid: 'ndm-guest-' + i, sex: rnd(i * 13) < .5 ? '여자' : '남자', age: 22 + floor(rnd(i * 17) * 48), mode: 'sit', seatHeight: .47, spoon: true, duty: undefined, inside: q.kind === 'kal', x: q.x, z: q.z, y: q.y, yaw: q.yaw, p: rnd(i) };
    return true;
  }

  // ---------------------------------------------------------------- what moves: the ordered dishes, steam and the clear curtains, one more mesh
  const parts = {}, plume = []; let mine = 0, base = null, pos = null, col = null, posA = null, colA = null;
  function* dishes() {
    const s = live = new kit.Shape(T, { w: 512, h: 512 }); s.day.clearRect(0, 0, 512, 512); s.day.fillStyle = '#fff'; s.day.fillRect(0, 0, 16, 16);
    const disc = f => s.cell(88, 88, (c, w) => { c.fillStyle = '#efece2'; c.fillRect(0, 0, w, w); c.save(); c.beginPath(); c.arc(w / 2, w / 2, w * .47, 0, 7); c.clip(); f(c, w); c.restore(); });
    const strands = (c, w, n, a, b, k) => { for (let i = 0; i < n; i++) { c.strokeStyle = i % 3 ? a : b; c.lineWidth = 3.2; c.beginPath(); const x = w * (.2 + .6 * rnd(i + k)), y = w * (.2 + .6 * rnd(i * 3 + k)); c.arc(x, y, w * (.1 + .22 * rnd(i * 5 + k)), rnd(i * 7) * 6, rnd(i * 7) * 6 + 2.6); c.stroke(); } };
    const bits = (c, w, n, cs, k, z = 4) => { for (let i = 0; i < n; i++) { c.save(); c.fillStyle = cs[i % cs.length]; c.translate(w * (.18 + .64 * rnd(i * 5 + k)), w * (.18 + .64 * rnd(i * 7 + k))); c.rotate(i); c.fillRect(-z, -z / 3, z * 2, z * .7); c.restore(); } };
    const noodle = f => disc((c, w) => { c.fillStyle = '#e6d7ab'; c.fillRect(0, 0, w, w); strands(c, w, f ? 44 : 14, '#f7eccb', '#d9c38c', 1); if (f) { bits(c, w, 16, ['#5c8a3a', '#e08a2e', '#33402a'], 4); c.fillStyle = '#2c3326'; c.fillRect(w * .42, w * .36, w * .2, w * .14); } });
    const naeng = f => disc((c, w) => { c.fillStyle = '#c9b89e'; c.fillRect(0, 0, w, w); strands(c, w, f ? 50 : 16, '#8a6a4e', '#6f523a', 9); c.fillStyle = 'rgba(190,34,14,.88)'; c.beginPath(); c.arc(w * .5, w * .46, w * (f ? .2 : .1), 0, 7); c.fill(); bits(c, w, f ? 14 : 5, ['#dfe8c0', '#8fb765', '#f3e9d2'], 8, 6); });
    const rice = f => disc((c, w) => { c.fillStyle = f ? '#cdb489' : '#e8e3d4'; c.fillRect(0, 0, w, w); bits(c, w, f ? 120 : 40, ['#e3cda1', '#b8996a', '#f0e2c0'], 3, 3); if (f) { bits(c, w, 26, ['#4c7a35', '#7ea556', '#d9d6a8'], 12, 8); c.fillStyle = '#b5250f'; c.beginPath(); c.arc(w * .55, w * .5, w * .1, 0, 7); c.fill(); } });
    const white = f => disc((c, w) => { c.fillStyle = f ? '#f7f5ee' : '#dfe2e2'; c.fillRect(0, 0, w, w); bits(c, w, f ? 150 : 30, ['#ffffff', '#e4e0d2'], 5, 3); });
    yield; const cells = { noodle: [noodle(1), noodle(0)], naeng: [naeng(1), naeng(0)], rice: [rice(1), rice(0)], grain: [white(1), white(0)], stew: [disc((c, w) => stewTop(c, w, w, 1)), disc((c, w) => stewTop(c, w, w, 0))] };
    cells.egg = [disc((c, w) => { c.fillStyle = '#f3cf57'; c.fillRect(0, 0, w, w); bits(c, w, 60, ['#ffe48a', '#e0b53c', '#6f9a45'], 2, 5); }), cells.grain[1]];
    cells.kimchi = [disc((c, w) => { c.fillStyle = '#c23a1d'; c.fillRect(0, 0, w, w); bits(c, w, 60, ['#e9674a', '#f2d9c0', '#8f1f0e', '#7a9a4a'], 6, 9); })];
    const empty = disc((c, w) => { c.fillStyle = '#ddd8ca'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(160,80,40,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(w * .52, w * .5, w * .2, 0, 7); c.stroke(); });
    const wisp = s.cell(64, 96, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = w * (.5 + (rnd(i) - .5) * .42), y = h * (.18 + .64 * rnd(i * 3)), r = w * (.1 + .14 * rnd(i * 5)), G = c.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(255,255,255,.3)'); G.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = G; c.fillRect(0, 0, w, h); } });
    const vinyl = s.cell(48, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(214,228,232,.2)'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(0, 0, 2, h); c.fillRect(w * .3, 0, 5, h); c.fillRect(w * .72, 0, 2, h); });
    yield; const part = (name, f) => { const a = s.p.length / 3; f(); parts[name] = [a, s.p.length / 3]; };
    const bowl = (r, h, color, top, lv) => { const q = new T.CylinderGeometry(r, r * .62, h, 14, 1, true); s.add(q, [0, h / 2, 0], { color }); q.dispose(); const d = new T.CircleGeometry(r * .97, 14); d.rotateX(-PI / 2); s.add(d, [0, h * lv, 0, 1], { cell: top }); d.dispose(); };
    const DISH = { noodle: [.105, .085, 0xf1efe6], naeng: [.09, .07, 0xc9ced2], rice: [.09, .06, 0xf1efe6], grain: [.06, .05, 0xc9ced2], stew: [.16, .085, 0xd9bb7a], egg: [.075, .07, 0x3b332e], kimchi: [.055, .03, 0xf1efe6] };
    for (const [k, [r, h, c]] of Object.entries(DISH)) { cells[k].forEach((t, i) => part(k + i, () => bowl(r, h, c, t, i ? .5 : .88))); if (k !== 'kimchi') part(k + 2, () => bowl(r, h, c, k === 'stew' ? cells.stew[1] : empty, .2)); }
    part('spoon', () => { s.box(0, 0, 0, .008, .006, .17, { color: 0xd0d4d8 }); s.box(0, 0, -.095, .032, .007, .045, { color: 0xd0d4d8 }); for (const x of [.035, .046]) s.box(x, 0, -.01, .004, .005, .21, { color: 0xc4c8cc }); });
    part('hotteok', () => { const q = new T.CylinderGeometry(.052, .052, .022, 12); s.add(q, [0, .06, 0], { color: 0xcf8b34 }); q.dispose(); const p = new T.CylinderGeometry(.042, .03, .07, 10, 1, true); s.add(p, [0, .02, 0], { color: 0xf4efe2 }); p.dispose(); });
    part('vinyl', () => { for (const a of [.2, 16.8]) { const y = Y(KAL, a, 0); for (const sd of [-1, 1]) for (let j = 0; j < 6; j++) { const b = sd * (.98 + j * .37), e = b + sd * .36, p = (bb, yy) => [KAL.X(a, bb), y + yy, KAL.Z(a, bb)]; s.quad(p(b, .88), p(e, .88), p(e, 2.45), p(b, 2.45), { cell: vinyl }); } } });
    const inset = [wisp[0] + .006, wisp[1] + .012, wisp[2] - .006, wisp[3] - .012]; mine = steam.length; steam.push([0, -99, 0, 0], [0, -99, 0, 0]); // the last two are the player's bowls
    part('steam', () => { for (let i = 0; i < steam.length * 2; i++) s.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], { cell: inset, normal: [0, 1, 0] }); });
    yield; mist = s.mesh({ transparent: true, side: T.DoubleSide, forceSinglePass: true, roughness: .55, alphaTest: .012 }); mist.castShadow = false; mist.name = 'site-namdaemun-dishes'; mist.renderOrder = 2;
    posA = mist.geometry.attributes.position; colA = mist.geometry.attributes.color; pos = posA.array; col = colA.array; base = pos.slice();
    mist.geometry.boundingSphere = new T.Sphere(new T.Vector3(-75, 50, 785), 105); for (const k in parts) if (k !== 'vinyl' && k !== 'steam') hide(k); posA.setUsage(T.DynamicDrawUsage); colA.setUsage(T.DynamicDrawUsage);
    mist.visible = false; kit.scene.add(mist);
  }
  const hide = k => { const [a, b] = parts[k]; for (let i = a * 3; i < b * 3; i++) pos[i] = 0; posA.needsUpdate = true; };
  const put = (k, x, y, z, yaw) => { const [a, b] = parts[k], c = cos(yaw), s = sin(yaw); for (let i = a; i < b; i++) { const j = i * 3, u = base[j], w = base[j + 2]; pos[j] = x + u * c + w * s; pos[j + 1] = y + base[j + 1]; pos[j + 2] = z - u * s + w * c; } posA.needsUpdate = true; };
  function plumes() {
    const cam = globalThis.__game?.camera?.position || st.pos, [a0] = parts.steam, wind = sin(now * .7) * .05;
    for (let i = 0; i < steam.length; i++) {
      const q = steam[i], dx = cam.x - q[0], dz = cam.z - q[2], d = hypot(dx, dz) || 1, on = q[3] && d < 30 && (i >= mine || doors[q[0] > -70 ? 'kal' : hypot(q[0] - HOT.x, q[2] - HOT.z) < 3 ? 'hotteok' : 'galchi']), rx = dz / d, rz = -dx / d;
      for (let k = 0; k < 2; k++) {
        const v = a0 + (i * 2 + k) * 4, u = (now * .34 + k * .5 + i * .37) % 1, w = on ? q[3] * (.65 + .75 * u) : 0, h = w * 1.6, y = q[1] - .06 + u * q[3] * 1.1, sx = wind * u + sin(i * 9 + k) * .03, al = on ? round(250 * sin(PI * u) * min(1, d / 1.4)) : 0;
        for (let e = 0; e < 4; e++) { const j = (v + e) * 3, side = e === 1 || e === 2 ? .5 : -.5; pos[j] = q[0] + rx * w * side + sx; pos[j + 1] = y + (e > 1 ? h : 0); pos[j + 2] = q[2] + rz * w * side; col[(v + e) * 4 + 3] = al; }
      }
    }
    posA.needsUpdate = colA.needsUpdate = true;
  }

  // ---------------------------------------------------------------- people: owners behind the counters, guests on the benches, the hotteok queue
  const hr = () => kit.hour(), info = () => net.date();
  const slotXZ = (i, o) => { const a = -.3 - i * .72, b = -1.12 - (i ? .12 * (i % 2) : 0); o.x = HOT.X(a, b); o.z = HOT.Z(a, b); return o; };
  // closed alleys look closed: sheets down, lamps nearly out, no steam
  const range = [], doors = { kal: true, galchi: true, hotteok: true }; let shut = '', unlight = null, lit = -1;
  function light(on) { if (on === lit) return; lit = on; unlight?.(); unlight = kit.glow(mesh.material, on ? 1.5 : .12, on ? .16 : 0); }
  function closing(near) {
    const h = hr(), { day } = info(); for (const k in doors) doors[k] = openFood(k, h, day);
    const key = `${doors.kal}${doors.galchi}`; if (key !== shut) { shut = key; mesh.geometry.setDrawRange(0, range[!doors.kal ? 2 : !doors.galchi ? 1 : 0]); }
    light(+(near ? doors.galchi || doors.hotteok : doors.kal));
  }
  function company() {
    const h = hr(), P = st.pos, ds = SPOTS.map(([x, z]) => hypot(P.x - x, P.z - z)), k = ds.indexOf(min(...ds)); closing(k);
    if (ds[k] > 42) { list = null; return net.people(null); }
    const { day } = info(), wants = k ? [1, 2].filter(i => ds[i] < 42) : [0], open = wants.map(i => openFood(['kal', 'galchi', 'hotteok'][i], h, day)); // the lane and the cart are neighbours
    const key = [wants, open, floor(h * 2), eating?.seat && seats.indexOf(eating.seat), wants.includes(2) ? line.map(q => q.id) : 0].join('/');
    if (key !== listKey) {
      listKey = key; list = [];
      for (const [j, w] of wants.entries()) {
        const kind = w ? 'galchi' : 'kal'; if (w === 2) { if (open[j]) { list.push(...people.hot); for (const q of line) if (!q.me) list.push(q); } continue; }
        if (open[j]) list.push(...(w ? people.galchi : [...people.kal].sort((a, b) => hypot(P.x - a.x, P.z - a.z) - hypot(P.x - b.x, P.z - b.z)).slice(0, 6)));
        const c = open[j] ? crowd(h) : 0, seed = floor(h * 2) + day * 50; let n = 0;
        for (const [i, q] of seats.entries()) if (q.kind === kind && q !== eating?.seat) { q.taken = n < (w ? 5 : 9) && rnd(i * 3.3 + seed) < c * (w ? .7 : .45); if (q.taken) { n++; list.push(q.who); } }
      }
    }
    net.people(list);
  }
  let made = 0;
  function newcomer(i) { const n = made++; const q = { id: 'ndm-line-' + n % 40, uid: 'ndm-line-' + n % 40, sex: rnd(n * 5) < .6 ? '여자' : '남자', age: 19 + floor(rnd(n * 11) * 46), mode: 'stand', x: 0, z: 0, y: 0, yaw: 0, i: i + 2 }; place(q, i + 2); return q; }
  function place(q, i) { slotXZ(i, q); q.y = kit.ground(q.x, q.z); }
  function queue(dt) {
    const { day } = info(), want = queueLen(hr(), day, net.wx());
    if (!line.length && want) for (let i = 0; i < want; i++) { const q = newcomer(i); q.i = i; line.push(q); }
    if (!want && !me) line.length = 0;
    if ((serveT -= dt) <= 0) {
      serveT = me ? 4.2 : 11; const q = line[0];
      if (q?.me) served(); else if (q) { line.shift(); if (line.length < want + (me ? 1 : 0)) line.push(newcomer(line.length)); }
    }
    const back = atan2(HOT.c, -HOT.s); // they look along the line towards the cart
    for (let i = 0; i < line.length; i++) { const q = line[i], m = min(.9 * dt, Math.abs(q.i - i) * .72) / .72; if (m > 1e-4) { q.i += q.i > i ? -m : m; q.mode = 'walk'; } else { q.i = i; q.mode = 'stand'; } slotXZ(q.i, q); q.y = kit.ground(q.x, q.z); q.yaw = i ? back : atan2(HOT.s, HOT.c); }
  }
  const KINDS = [['야채호떡', '🥞'], ['꿀씨앗호떡', '🍯'], ['단팥호떡', '🫘']];
  function join(k) {
    if (me) return; const q = me = { me: true, k, id: 'me', i: line.length + 1 }; line.push(q); place(q, q.i); serveT = min(serveT, 3);
    kit.toast(line.length > 1 ? '줄 끝에 섰어요. 앞에 {n}명 있어요. 움직이면 줄에서 나와요.' : '바로 앞이에요. 막 뒤집은 걸로 드릴게요!', { n: line.length - 1 });
    ride = kit.ride({ leave: true, at: () => me === q ? q : null, done: () => { if (me === q) { me = null; line = line.filter(e => e !== q); } } });
  }
  async function served() {
    const q = me; me = null; line.shift(); ride?.stop(); const p = st.pos; p.x = HOT.X(-.3, -2.2); p.z = HOT.Z(-.3, -2.2);
    if (await kit.pay(PRICE.hotteok) === false) return;
    kit.sfx('chime'); kit.act('eat', KINDS[q.k][1]); const w = net.wx(), m = info().month;
    snack = 9; kit.toast(w === 'snow' || m >= 11 || m <= 2 ? '앗 뜨거워! 손이 금방 녹아요. 후후 불어서 한 입, 바삭하고 쫀득해요.' : w === 'rain' ? '종이컵 속에서 김이 올라와요. 비 냄새와 기름 냄새가 섞여서 더 맛있어요.' : '겉은 바삭하고 속은 잡채처럼 촉촉해요. 간장 소스가 짭조름해요.');
    if (await kit.once('hotteok', 25)) kit.toast('줄 서서 먹는 호떡, 처음 맛봤어요! 경험치 {n}', { n: 25 });
  }
  let snack = 0; // seconds the hotteok is still in the hand

  // ---------------------------------------------------------------- sitting down and eating
  function order(seat, dish, price) {
    return Promise.resolve(kit.pay(price)).then(ok => {
      if (ok === false) return false;
      const e = eating = { seat, dish, t: 0, last: '' }; listKey = ''; kit.sfx('chime');
      kit.toast(seat.kind === 'galchi' ? '갈치조림 하나! 냄비 바로 올릴게요.' : '네, 앉으세요! 금방 말아 드릴게요.');
      ride = kit.ride({ sit: .47, leave: true, at: () => eating === e ? seat : null, done: () => { if (eating !== e) return; eating = null; if (parts.spoon) clear(); st.pos.x = seat.ax; st.pos.z = seat.az; st.pos.y = kit.ground(seat.ax, seat.az); listKey = ''; } });
      st.camYaw = seat.yaw + PI + .7; st.camPitch = .5; return true;
    });
  }
  const SET = { kal: [['rice', -.19, .02], ['noodle', 0, 0], ['naeng', .2, .02], ['kimchi', .02, .17]], galchi: [['stew', 0, .2], ['egg', -.17, .06], ['grain', -.02, -.04], ['kimchi', .15, .06]] };
  function clear() { for (const k in parts) if (k !== 'vinyl' && k !== 'steam') hide(k); steam[mine][3] = steam[mine + 1][3] = 0; }
  function eat(dt) {
    const e = eating, q = e.seat, m = meal(q.kind, e.t += dt); if (m.grain === undefined) m.grain = m.rice;
    const key = SET[q.kind].map(([k]) => m[k]).join();
    if (key !== e.last) {
      const first = e.last && key.split(',').some((v, i) => v !== '-1' && e.last.split(',')[i] === '-1'); e.last = key; clear(); if (first) kit.sfx('tap');
      const c = cos(q.yaw + PI), s = sin(q.yaw + PI), y = q.y + (q.top ?? TOP) + .002; // local x to the guest's right, z towards the guest
      for (const [k, x, d] of SET[q.kind]) if (m[k] >= 0) { const X = q.tx + x * c - d * s, Z = q.tz - x * s - d * c; put(k + m[k], X, y, Z, q.yaw); if ((k === 'noodle' || k === 'stew' || k === 'egg') && m[k] < 2) { const o = steam[mine + (k === 'egg' ? 1 : 0)]; o[0] = X; o[1] = y + .09; o[2] = Z; o[3] = .24 - m[k] * .07; } }
      put('spoon', q.tx + .29 * c + .02 * s, y, q.tz - .29 * s + .02 * c, q.yaw);
    }
    if (m.end) finish(q, e.dish);
  }
  async function finish(q, dish) {
    ride?.stop(); eating = null; kit.act('eat', q.kind === 'galchi' ? '🐟' : '🍜');
    kit.toast(q.kind === 'galchi' ? '무 한 조각까지 싹 비웠어요. 밥 한 공기로는 모자란 맛이에요.' : dish === 'kal' ? '칼국수 하나 시켰는데 보리밥에 냉면까지! 배가 든든해요.' : '비빔밥 먹고 따라 나온 칼국수 국물까지. 배가 든든해요.');
    if (await kit.once(q.kind === 'galchi' ? 'galchi' : 'kal', 30)) kit.toast(q.kind === 'galchi' ? '갈치조림 골목의 맛을 알았어요. 경험치 {n}' : '칼국수 골목의 덤 인심을 맛봤어요. 경험치 {n}', { n: 30 });
  }
  function stall(q) {
    const h = hr(), { month } = info(), say = [kit.tr('주인과 이야기하기'), null, () => { kit.toast(talk(q.kind, hr(), net.wx(), month)); return false; }];
    if (!openFood(q.kind, h, 1)) return kit.menu(kit.tr(q.name), kit.fill('솥 불을 껐어요. {a}에 다시 열어요.', { a: clock(HOURS[q.kind][0]) }), []);
    if (q.kind === 'galchi') return kit.menu('🐟 ' + kit.tr(q.name), '갈치조림에 계란찜과 반찬이 같이 나와요.', [['갈치조림', PRICE.galchi, () => order(q, 'galchi', PRICE.galchi)], say]);
    kit.menu('🍜 ' + kit.tr(q.name), '무엇을 시켜도 비빔냉면이 따라 나와요. 칼국수에는 보리밥, 밥에는 칼국수가 덤이에요.', [['손칼국수', PRICE.kal, () => order(q, 'kal', PRICE.kal)], ['보리비빔밥', PRICE.bori, () => order(q, 'bori', PRICE.bori)], ['찰밥', PRICE.chal, () => order(q, 'chal', PRICE.chal)], say]);
  }
  function hotteok() {
    const { day, month } = info(), h = hr(), n = line.length;
    if (!openFood('hotteok', h, day)) return kit.menu('🥞 ' + kit.tr('야채호떡'), day === 0 ? '일요일은 쉬어요. 월요일 아침 8시에 다시 만나요.' : '지금은 철판이 식었어요. 아침 8시부터 저녁 6시 반까지 구워요.', []);
    kit.menu('🥞 ' + kit.tr('야채호떡'), kit.fill('지금 {n}명이 줄을 서 있어요. 하나 {w}원, 차례가 오면 내요.', { n, w: won(PRICE.hotteok) }), [...KINDS.map(([t], k) => [t, null, () => { join(k); }]), [kit.tr('굽는 모습 구경하기'), null, () => { kit.toast(talk('hotteok', h, net.wx(), month)); kit.sfx('tap'); return false; }]]);
  }

  return {
    far: (x, z) => min(...SPOTS.map(p => hypot(p[0] - x, p[1] - z))), busy: () => !!eating || !!me,
    get parts() { return { mesh, mist, seats, line: () => line, eating: () => eating, build: state }; },
    near(x, z, out) {
      if (state < 2 || eating || me) return;
      let b = null, bd = 1e9; for (const q of seats) if (!q.taken) { const d = hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } }
      if (b) kit.point(out, x, z, { x: b.x, z: b.z, r: 2.4, y: b.y, icon: b.kind === 'kal' ? '🍜' : '🐟', name: b.name, label: b.kind === 'kal' ? '긴 의자에 앉아 칼국수 먹기' : '갈치조림 먹기', run: () => stall(b) });
      kit.point(out, x, z, { x: HOT.X(-.2, -1.1), z: HOT.Z(-.2, -1.1), r: 2.4, icon: '🥞', name: '야채호떡', label: '호떡 줄 서기', run: hotteok });
    },
    show(on, far) { close = far; if (on && !state) { state = 1; net.build(build(), () => { state = 2; mesh.visible = shown; }); } if (on !== shown) { shown = on; if (mesh) mesh.visible = on; } if (mist) mist.visible = on && far < 45; if (state === 2 && on) company(); else if (list) { list = null; listKey = ''; } },
    step(dt) {
      if (state < 2) return; now += dt; if (mist.visible && (clockT += dt) > .032) { clockT = 0; plumes(); }
      if (hypot(st.pos.x - HOT.x, st.pos.z - HOT.z) < 48) queue(dt);
      if (eating) eat(dt);
      if (snack > 0) { snack -= dt; if (snack <= 0 || st.mode !== 'walk') { snack = 0; hide('hotteok'); } else { const y = st.yaw; put('hotteok', st.pos.x + sin(y) * .3 - cos(y) * .12, st.pos.y + 1.12, st.pos.z + cos(y) * .3 + sin(y) * .12, y); } }
    },
    dispose() { ride?.stop(); eating = me = null; for (const f of off) f(); unlight?.(); shape?.dispose(); live?.dispose(); },
  };
}
