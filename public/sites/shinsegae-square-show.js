// The big curved screen: when it plays, what it shows and how a picture of it is graded.
//   Everything on it is our own drawing. The scenes are little cut-outs of one sheet moved by step(): one mesh, one draw call,
//   no canvas is drawn again and nothing is uploaded but the corners of the cut-outs, 24 times a second and only while it is looked at.
// Facts: 71.8 x 17.9 m when it opened in 2024 (https://news.samsung.com/ca/samsung-electronics-showcases-massive-outdoor-led-signage-at-shinsegae-department-store-ushering-in-a-new-seoul-landmark),
//   61.3 m2 more since 2025, 1,353.64 m2 in all, which is 75.6 m at the same height (https://ceoscoredaily.com/page/view/2025110717263648695).
//   Winter show from 6 November to 31 January, every day 17:00 to 24:00 (https://m.seoul.co.kr/news/economy/2026/11/06/20261106032003).
// Estimates (추정): the hours of the other seasons (same evening), a day programme from 08:00, the start month of each other season.
//   The real film runs 3 min 40 s. Ours runs 100 s with a break of 20 s, so that nobody has to wait long.
const { min, max, sin, cos, floor, abs, PI, hypot } = Math;
export const LONG = 75.6, HIGH = 17.9, SHOW = 100, LOOP = 120, OPEN = 17, DAY = 8;
/** the three seconds everybody waits for: lights go up, the traveller passes the moon, the star is lit */
export const PEAKS = [30, 52, 84];
export const SHOWS = {
  winter: { name: '눈 내리는 궁의 밤', peaks: ['등불이 한꺼번에 떠오르는 순간', '밤 기차가 달 앞을 지나는 순간', '나무 꼭대기 별이 켜지는 순간'] },
  spring: { name: '벚꽃 궁의 아침', peaks: ['꽃등이 한꺼번에 떠오르는 순간', '학이 해 앞을 지나는 순간', '벚나무가 활짝 피는 순간'] },
  summer: { name: '한여름 밤바다', peaks: ['반딧불이 한꺼번에 떠오르는 순간', '고래가 달 앞을 지나는 순간', '가장 큰 불꽃이 터지는 순간'] },
  autumn: { name: '단풍 기차와 보름달', peaks: ['소원 등이 한꺼번에 떠오르는 순간', '단풍 기차가 보름달 앞을 지나는 순간', '은행나무에 불이 들어오는 순간'] },
};
/** month 1 to 12, day of the month */
export const seasonOf = (m, d) => m === 12 || m === 1 || m === 11 && d >= 6 ? 'winter' : m >= 2 && m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
/** hour 0 to 24, now in seconds. mode: off, day, show, rest. t: second of the show, next: seconds until the next one starts */
export function screenAt(hour, now, eve = false) {
  if (hour < OPEN) return { mode: hour >= DAY ? 'day' : eve && hour < .5 ? 'show' : 'off', t: ((now % LOOP) + LOOP) % LOOP, next: 0 };
  const t = ((now % LOOP) + LOOP) % LOOP;
  return t < SHOW ? { mode: 'show', t, next: LOOP - t } : { mode: 'rest', t, next: LOOP - t };
}
/** 3 the very second, 2 good, 1 a little early or late, 0 no great moment near. which: 0 to 2. early: seconds before (+) or after (-) */
export function shutter(t) {
  let which = 0, best = 1e9; PEAKS.forEach((p, i) => { if (abs(p - t) < abs(best)) { best = p - t; which = i; } });
  const d = abs(best); return { grade: d <= .45 ? 3 : d <= 1.1 ? 2 : d <= 2.6 ? 1 : 0, which, early: best };
}
/** how many people stop to watch: more in winter, at weekends and in the days around Christmas and New Year, few in rain */
export function audience(hour, season, weekend, m, d, wet) {
  if (hour < OPEN) return hour >= 11 ? 3 : 0;
  const n = season === 'winter' ? 22 : 9, late = hour >= 22 ? .5 : hour >= 18 ? 1 : .7;
  const feast = m === 12 && (d >= 23 && d <= 25 || d === 31) ? 1.6 : weekend ? 1.25 : 1;
  return min(34, Math.round(n * late * feast * (wet ? .4 : 1)));
}

// ---- the curve ----
// Outline of the store front in the store's own metres (x along the north wall, z south), read from models/heroes/shinsegae-main.glb:
// the north wall, a round corner and the long wall to the south east. The screen stands 1.4 m before the wall, clear of the balcony.
const N = -22.7, R = 7.7, DX = .5231, DZ = .8523, AX = 20.06, AZ = -8.5; // AX, AZ: a point of the south east line
export const LINE = (() => {
  const cz = N + R, cx = AX + (-R + (cz - AZ) * DX) / DZ, turn = Math.acos(DX), east = cx - LONG_WEST(), out = [];
  out.push([east, N]);
  for (let i = 0; i <= 8; i++) { const a = turn * i / 8; out.push([cx + sin(a) * R, cz - cos(a) * R]); }
  const [x, z] = out.at(-1), rest = LONG - (cx - east) - R * turn; out.push([x + DX * rest, z + DZ * rest]);
  out.reverse(); // from the left of the viewer (south east) to the right (west)
  let s = 0; return out.map(([x, z], i) => { if (i) s += hypot(x - out[i - 1][0], z - out[i - 1][1]); return [s, x, z]; });
})();
function LONG_WEST() { return 31.6; } // length of the straight part on the north wall
/** metres along the screen where its round corner has its middle */
export const MID = (LINE[1][0] + LINE[9][0]) / 2;
/** a place on the screen: metres along it -> [x, z] of the store */
export function along(s) { let i = 1; while (i < LINE.length - 1 && s > LINE[i][0]) i++; const a = LINE[i - 1], b = LINE[i], k = (s - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }

// ---- the pictures ----
const LOOK = {
  winter: { sky: ['#101f66', '#5f78cf'], sky2: ['#0a1450', '#4a63bd'], sky3: ['#141a5c', '#7d5ab0'], hill: '#7f94d6', ground: '#cfdcf5', bit: '#ffffff', glow: '#ffc46b' },
  spring: { sky: ['#5a8fd6', '#ffd9e2'], sky2: ['#6b7fd0', '#ffc7b0'], sky3: ['#2a2f6e', '#f0a0b8'], hill: '#7c9ac4', ground: '#b9d58c', bit: '#ffc4d6', glow: '#ffe0a8' },
  summer: { sky: ['#05182f', '#0f4a63'], sky2: ['#041a38', '#0d6d86'], sky3: ['#040b22', '#2b2c66'], hill: '#1d4d5c', ground: '#1c5a4e', bit: '#d8ff7a', glow: '#bff27a' },
  autumn: { sky: ['#1b1440', '#c8643c'], sky2: ['#120d33', '#8a3c40'], sky3: ['#140f36', '#a4562f'], hill: '#6d4460', ground: '#a8743a', bit: '#ff9a3c', glow: '#ffbe5c' },
};
export async function drawSheet(Shape, THREE, season, breathe) {
  const S = new Shape(THREE, { w: 1024, h: 1024 }); S.lit.canvas.width = S.lit.canvas.height = 1;
  S.day.clearRect(18, 0, 1006, 1024); S.day.clearRect(0, 18, 1024, 1006);
  const C = { plain: S.plain }, snow = season === 'winter', list = [], cell = (...a) => list.push(a);
  const P = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  // a tiled roof with lifted corners: x, y of the eave line, half width, height, half width of the ridge
  const roof = (c, x, y, w, h, r, t = 9) => {
    c.beginPath(); c.moveTo(x - w, y - h * .22); c.quadraticCurveTo(x - r - (w - r) * .35, y - h * .28, x - r, y - h); c.lineTo(x + r, y - h); c.quadraticCurveTo(x + r + (w - r) * .35, y - h * .28, x + w, y - h * .22);
    c.quadraticCurveTo(x + w * .6, y + 1, x, y + 2); c.quadraticCurveTo(x - w * .6, y + 1, x - w, y - h * .22); c.closePath();
    c.fillStyle = snow ? lin(c, 0, y - h, 0, y, '#f4f8ff', '#c4d2ee', '#7f8db4') : lin(c, 0, y - h, 0, y, '#6a7284', '#39404f'); c.fill(); c.save(); c.clip();
    c.strokeStyle = snow ? 'rgba(80,96,140,.35)' : 'rgba(15,18,26,.6)'; c.lineWidth = 1.5;
    for (let i = -w; i <= w; i += t) { const k = i / w; c.beginPath(); c.moveTo(x + k * r, y - h); c.quadraticCurveTo(x + k * (r + (w - r) * .5), y - h * .35, x + i, y + 3); c.stroke(); }
    c.restore(); c.fillStyle = snow ? '#fff' : '#2a2f3b'; c.fillRect(x - r - 5, y - h - 5, r * 2 + 10, 7);
    c.strokeStyle = '#1f6b5c'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - w * .93, y - h * .13); c.quadraticCurveTo(x, y + h * .22, x + w * .93, y - h * .13); c.stroke();
  };
  const bays = (c, x, y, w, h, n) => { // painted beams, red columns, paper doors lit from inside
    c.fillStyle = '#17443f'; c.fillRect(x, y, w, h); const b = w / n;
    for (let i = 0; i < n; i++) {
      const X = x + i * b + b * .13, W = b * .74, Y = y + h * .3, H = h * .7; c.fillStyle = lin(c, 0, Y, 0, Y + H, '#ffe9b0', '#ffb347', '#d9762a'); c.fillRect(X, Y, W, H);
      c.strokeStyle = 'rgba(96,44,18,.85)'; c.lineWidth = 1.4; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(X + W * k / 5, Y); c.lineTo(X + W * k / 5, Y + H * .72); c.stroke(); } for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(X, Y + H * .145 * k); c.lineTo(X + W, Y + H * .145 * k); c.stroke(); }
      c.fillStyle = '#7c2a1c'; c.fillRect(X, Y + H * .74, W, H * .26);
    }
    for (let i = 0; i <= n; i++) { c.fillStyle = lin(c, x + i * b - 4, 0, x + i * b + 4, 0, '#7a1f18', '#c9402e', '#6b1a14'); c.fillRect(x + i * b - 3.5, y + h * .22, 7, h * .78); }
    for (let i = 0; i < n * 4; i++) { c.fillStyle = ['#2f8f7a', '#d9a13a', '#3b67b0', '#c2473a'][i % 4]; c.fillRect(x + i * b / 4 + 1, y + h * .06, b / 4 - 2, h * .1); }
  };
  cell('hall', 440, 236, (c, w, h) => {
    c.fillStyle = snow ? '#dfe7f6' : '#b8b2a4'; for (const [k, y] of [[0, 214], [14, 200], [28, 188]]) { c.globalAlpha = 1 - k / 90; c.fillRect(10 + k, y, w - 20 - 2 * k, 14); } c.globalAlpha = 1;
    c.fillStyle = 'rgba(60,66,90,.55)'; for (let x = 24; x < w - 20; x += 12) c.fillRect(x, 190, 2, 9); c.fillStyle = '#8d8a84'; for (let i = 0; i < 6; i++) c.fillRect(190 - i * 2, 190 + i * 7, 60 + i * 4, 4);
    bays(c, 62, 128, 316, 62, 7); roof(c, 220, 130, 208, 48, 132); bays(c, 108, 62, 224, 30, 5); roof(c, 220, 66, 162, 58, 92);
  });
  cell('wing', 240, 112, (c, w) => { c.fillStyle = snow ? '#d6dff2' : '#a8a294'; c.fillRect(8, 98, w - 16, 14); bays(c, 26, 58, w - 52, 42, 5); roof(c, 120, 62, 116, 48, 78); });
  cell('wall', 256, 60, (c, w, h) => { c.fillStyle = '#9b8f86'; c.fillRect(0, 22, w, h); for (let y = 24; y < h; y += 9) for (let x = (y % 2) * 8 - 8; x < w; x += 18) { c.fillStyle = ['#b2a498', '#a5968b', '#8e8078'][(x * 7 + y) % 3 | 0] || '#a5968b'; c.fillRect(x, y, 16.5, 7.5); } c.fillStyle = snow ? '#eef4ff' : '#424a5a'; c.fillRect(0, 6, w, 14); c.fillStyle = snow ? '#8d9cc4' : '#20252f'; for (let x = 0; x < w; x += 8) c.fillRect(x, 16, 4, 6); });
  cell('hill', 512, 96, (c, w, h) => { for (const [k, col] of [[0, 'rgba(255,255,255,.55)'], [1, '#fff']]) { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) { const q = x / w * PI * 2; c.lineTo(x, h * (k ? .55 : .3) - 22 * sin(q * 2 + k) - 12 * sin(q * 5 + k * 2) - 3 * sin(q * 17)); } c.lineTo(w, h); c.closePath(); c.fillStyle = k ? lin(c, 0, 20, 0, h, col, '#8b8b9b') : col; c.fill(); } });
  cell('city', 512, 100, (c, w, h) => { // a skyline of our own, with the tower on the hill
    let x = 0, i = 0; c.fillStyle = '#1a2148'; c.beginPath(); c.moveTo(150, h); c.quadraticCurveTo(255, 26, 380, h); c.fill(); c.fillRect(258, 6, 4, 50); c.fillRect(252, 26, 16, 9); c.fillStyle = '#7fe0ff'; c.fillRect(253, 29, 14, 3);
    while (x < w) { const b = 16 + (i * 37 % 23), H = 24 + (i * 53 % 46) * (x > 190 && x < 330 ? .5 : 1); c.fillStyle = ['#232b5a', '#1b2249', '#2c3566'][i % 3]; c.fillRect(x, h - H, b, H); for (let a = x + 3; a < x + b - 3; a += 5) for (let y = h - H + 4; y < h - 3; y += 6) if ((a * 31 + y * 17 + i) % 7 < 3) { c.fillStyle = (a + y) % 4 ? '#ffd98a' : '#bfe4ff'; c.fillRect(a, y, 2.6, 3); } x += b; i++; }
  });
  cell('curtain', 100, 250, (c, w, h) => { for (let x = 0; x < w; x++) { const k = .5 + .5 * sin(x / w * PI * 6), v = 60 + 150 * k; c.fillStyle = `rgb(${v | 0},${v * .1 | 0},${v * .16 | 0})`; c.fillRect(x, 0, 1, h); } c.fillStyle = lin(c, 0, 0, 0, h, 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)'); c.fillRect(0, 0, w, h); c.fillStyle = '#ffcf6a'; c.fillRect(0, h - 12, w, 4); for (let x = 2; x < w; x += 5) c.fillRect(x, h - 8, 2, 8); });
  if (season === 'winter' || season === 'autumn') {
    const wagon = (c, w, h, front) => {
      c.fillStyle = '#15182c'; for (const x of front ? [38, 74, 118, 146] : [28, 52, 124, 148]) { c.beginPath(); c.arc(x, h - 9, 9, 0, 7); c.fill(); } c.fillRect(4, h - 20, w - 8, 7);
      const g = lin(c, 0, 14, 0, h - 16, season === 'winter' ? '#d8433a' : '#2d7d6b', season === 'winter' ? '#7d1c24' : '#174a45');
      if (front) { c.fillStyle = g; c.fillRect(94, 10, 74, h - 28); c.fillStyle = lin(c, 0, 26, 0, h - 16, '#3b4163', '#171a30'); c.beginPath(); c.roundRect(12, 28, 90, h - 46, 12); c.fill(); c.fillRect(24, 8, 14, 24); c.fillRect(20, 4, 22, 7); c.fillRect(58, 18, 16, 12); c.fillStyle = '#ffd77a'; for (const x of [48, 84]) c.fillRect(x, 28, 4, h - 46); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(12, 44, 8, 0, 7); c.fill(); c.fillRect(110, 20, 18, 18); c.fillRect(138, 20, 18, 18); }
      else { c.fillStyle = g; c.beginPath(); c.roundRect(4, 12, w - 8, h - 30, 5); c.fill(); c.fillStyle = '#ffd77a'; c.fillRect(4, h - 26, w - 8, 3); for (let i = 0; i < 6; i++) { c.fillStyle = lin(c, 0, 22, 0, 44, '#fff6cf', '#ffc15a'); c.fillRect(14 + i * 26, 22, 18, 20); c.fillStyle = 'rgba(90,40,30,.75)'; if (i % 3 !== 1) { c.beginPath(); c.arc(23 + i * 26, 33, 4, 0, 7); c.fill(); c.fillRect(18 + i * 26, 36, 10, 6); } } }
      c.fillStyle = snow ? '#fff' : '#d8a13c'; if (front) c.fillRect(90, 6, 82, 6); else c.fillRect(2, 8, w - 4, 6);
    };
    cell('head', 176, 76, (c, w, h) => wagon(c, w, h, true)); cell('car', 176, 76, (c, w, h) => wagon(c, w, h, false));
  } else if (season === 'spring') cell('head', 176, 120, (c, w, h) => { // a crane in flight
    P(c, [[4, 58], [40, 50], [78, 56], [82, 64], [44, 60]], '#fbfbff'); c.fillStyle = '#d23b3b'; c.beginPath(); c.arc(24, 51, 4, 0, 7); c.fill(); P(c, [[0, 59], [16, 55], [16, 60]], '#3a3a44');
    P(c, [[66, 54], [120, 52], [150, 62], [118, 70], [76, 66]], '#ffffff'); P(c, [[80, 58], [104, 4], [140, 0], [128, 30], [122, 58]], '#eef1fb'); P(c, [[104, 4], [140, 0], [134, 14], [112, 22]], '#2b2f3d'); P(c, [[82, 64], [96, 104], [130, 118], [126, 90], [116, 64]], '#dfe5f5'); P(c, [[96, 104], [130, 118], [128, 104], [104, 92]], '#2b2f3d'); P(c, [[140, 60], [174, 66], [172, 70], [140, 66]], '#3a3a44');
  }); else cell('head', 300, 130, (c, w, h) => { // a whale
    c.fillStyle = lin(c, 0, 20, 0, 110, '#7fc3e8', '#2f6fa3', '#d8f0fa'); c.beginPath(); c.moveTo(8, 66); c.bezierCurveTo(20, 14, 130, 8, 210, 50); c.quadraticCurveTo(245, 64, 262, 48); c.quadraticCurveTo(268, 22, 296, 18); c.quadraticCurveTo(290, 46, 274, 58); c.quadraticCurveTo(290, 70, 298, 96); c.quadraticCurveTo(272, 92, 258, 74); c.bezierCurveTo(200, 104, 90, 126, 34, 98); c.quadraticCurveTo(10, 86, 8, 66); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(16 + i * 5, 78 + i * 5); c.quadraticCurveTo(70, 104 + i * 2, 130 - i * 6, 106 - i * 3); c.stroke(); } c.fillStyle = '#12304a'; c.beginPath(); c.arc(48, 62, 4, 0, 7); c.fill(); P(c, [[104, 90], [150, 126], [134, 88]], '#2a6493');
  });
  cell('arch', 128, 84, (c, w, h) => { c.fillStyle = lin(c, 0, 0, 0, h, '#c9c3e6', '#6d6ba6'); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(50,46,90,.4)'; for (let y = 12; y < h; y += 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(w / 2, 62, 46, PI, 0); c.lineTo(w / 2 + 46, h); c.lineTo(w / 2 - 46, h); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = snow ? '#f2f6ff' : '#b9a58c'; c.fillRect(0, 0, w, 6); });
  cell('tree', 260, 340, (c, w, h) => {
    if (snow) { // a fir: many layers of drooping twigs, lit from the left, snow on their backs
      for (let k = 0; k < 17; k++) { const y = 12 + k * 17.4, r = 9 + k * 6.9, m = 16 + k * 3; for (let i = 0; i < m; i++) { const j = (i * 67 + k * 29) % 97 / 97, a = i / (m - 1) * 2 - 1, d = 20 + 15 * (1 - a * a) + j * 9, x = 130 + a * r * (.88 + j * .14); P(c, [[130 + a * r * .45, y - 10], [x - 5, y + d - 4], [x, y + d], [x + 5, y + d - 6]], a < -.3 ? ['#2a8a62', '#237a56', '#1d6b4c'][(i + k) % 3] : a < .35 ? ['#1c6448', '#17583f', '#227250'][(i + k) % 3] : ['#114534', '#0e3b2c', '#165240'][(i + k) % 3]); if ((i * 5 + k * 3) % 4 === 0) { c.fillStyle = a < .3 ? 'rgba(246,250,255,.92)' : 'rgba(190,206,236,.8)'; c.beginPath(); c.ellipse(x * .8 + 26, y + d * .62, 5 + j * 4, 2.2, a * .5, 0, 7); c.fill(); } } } c.fillStyle = '#5a3524'; c.fillRect(120, 316, 20, 24); }
    else { c.strokeStyle = '#4a2f28'; c.lineCap = 'round'; const branch = (x, y, a, l, t) => { const X = x + cos(a) * l, Y = y - sin(a) * l; c.lineWidth = t; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (t > 2) for (const d of [-.5, .1, .6]) branch(X, Y, a + d, l * .72, t * .58); }; branch(130, 340, PI / 2, 92, 20);
      const cols = season === 'spring' ? ['#ffd3e0', '#ffb3cb', '#fff0f5', '#f796b8'] : season === 'summer' ? ['#2c8a58', '#3ba56b', '#1f6b46', '#5cc07f'] : ['#ffc93c', '#f5a623', '#ffe08a', '#e58a1c'];
      const q = i => { const v = sin(i * 12.9898) * 43758.5453; return v - floor(v); }, lobe = [[130, 112, 92, 84], [72, 142, 62, 54], [190, 140, 62, 56], [104, 70, 60, 52], [164, 74, 60, 54]]; // five round masses of leaves, darker below
      for (let i = 0; i < 1500; i++) { const [x, y, w, h] = lobe[i % 5], a = q(i) * 7, r = Math.sqrt(q(i + 3000)), Y = y + sin(a) * r * h; c.fillStyle = cols[(q(i + 6000) * 4) | 0]; c.beginPath(); c.ellipse(x + cos(a) * r * w, Y, 4 + q(i + 9000) * 4, 3.4, a, 0, 7); c.fill(); if (sin(a) * r > .25 && i % 2) { c.fillStyle = 'rgba(70,30,20,.2)'; c.fill(); } } }
  });
  cell('moon', 110, 110, (c) => { const g = c.createRadialGradient(48, 46, 4, 55, 55, 54); g.addColorStop(0, '#fffdf0'); g.addColorStop(.9, season === 'autumn' ? '#ffd68a' : '#f3ecd0'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(55, 55, 54, 0, 7); c.fill(); c.fillStyle = 'rgba(170,150,120,.22)'; for (const [x, y, r] of [[40, 40, 11], [66, 58, 15], [48, 76, 8], [74, 34, 6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
  cell('glow', 96, 96, c => { const g = c.createRadialGradient(48, 48, 1, 48, 48, 47); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); });
  cell('star', 72, 72, c => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 6 : 35; c.lineTo(36 + sin(a) * r, 36 - cos(a) * r); } c.closePath(); c.fill(); });
  cell('five', 80, 80, c => { c.fillStyle = lin(c, 0, 0, 80, 80, '#fff8d8', '#ffc83c'); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 16 : 38; c.lineTo(40 + sin(a) * r, 41 - cos(a) * r); } c.closePath(); c.fill(); });
  cell('lamp', 56, 76, (c, w, h) => { // a silk lantern, red above and blue below
    c.fillStyle = '#7a4a1c'; c.fillRect(26, 0, 4, 10); c.fillStyle = lin(c, 6, 0, 50, 0, '#b3202a', '#ff8a5c', '#b3202a'); c.beginPath(); c.roundRect(8, 10, 40, 26, 8); c.fill(); c.fillStyle = lin(c, 6, 0, 50, 0, '#1c4fa8', '#7cc4ff', '#1c4fa8'); c.beginPath(); c.roundRect(8, 34, 40, 24, 8); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(8, 33, 40, 4); c.fillStyle = '#ffcf5a'; c.fillRect(24, 58, 8, 4); for (const x of [23, 27, 31]) c.fillRect(x, 60, 2, 14); });
  cell('bit', 30, 30, c => { c.translate(15, 15); if (snow) { c.strokeStyle = '#fff'; c.lineWidth = 2.4; for (let i = 0; i < 6; i++) { c.rotate(PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 13); c.moveTo(0, 8); c.lineTo(4, 12); c.moveTo(0, 8); c.lineTo(-4, 12); c.stroke(); } } else if (season === 'summer') { const g = c.createRadialGradient(0, 0, 1, 0, 0, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-15, -15, 30, 30); } else { c.rotate(.7); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, season === 'spring' ? 7 : 6, 13, 0, 0, 7); c.fill(); if (season === 'autumn') { c.strokeStyle = 'rgba(120,50,10,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 13); c.stroke(); } } });
  cell('gift', 60, 60, c => { c.fillStyle = '#fff'; c.fillRect(4, 18, 52, 42); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(4, 18, 52, 5); c.fillStyle = '#ffd35c'; c.fillRect(26, 18, 8, 42); c.beginPath(); c.ellipse(20, 12, 11, 6, .5, 0, 7); c.ellipse(40, 12, 11, 6, -.5, 0, 7); c.fill(); });
  const font = (c, px) => { c.font = `700 ${px}px "Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; };
  for (let i = 0; i < 10; i++) cell('n' + i, 40, 60, (c, w, h) => { font(c, 58); c.fillStyle = '#fff'; c.fillText(i, w / 2, h / 2 + 2); });
  cell('bye', 460, 60, (c, w, h) => { font(c, 33); c.fillStyle = '#fff4d2'; c.fillText({ winter: '모두 따뜻한 겨울 보내세요', spring: '당신의 봄이 활짝 피기를', summer: '시원한 여름밤 되세요', autumn: '보름달처럼 넉넉한 가을' }[season], w / 2, h / 2 + 2); });
  cell('soon', 400, 60, (c, w, h) => { font(c, 32); c.fillStyle = '#ffe6ae'; c.fillText('빛의 공연  오후 5시부터', w / 2, h / 2 + 2); });
  cell('next', 300, 60, (c, w, h) => { font(c, 36); c.fillStyle = '#ffe6ae'; c.fillText('다음 공연까지', w / 2, h / 2 + 2); });
  // tall pictures first, so that the rows of the sheet are filled well
  for (const [n, w, h, f] of list.sort((a, b) => b[2] - a[2])) { C[n] = S.cell(w, h, f); await breathe(); }
  return { S, C };
}

/** store: { x, y, z, ry } of the model, low: height of the lower edge above it */
export async function createScreen(kit, store, season, low, breathe) {
  const { THREE } = kit, { S, C } = await drawSheet(kit.Shape, THREE, season, breathe), L = LOOK[season], MAX = 1000;
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, K = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, Array.isArray(v) ? v.map(lin) : lin(v)]));
  const W = [1, 1, 1], GOLD = lin('#ffd070'), RED = lin('#ff5a4a'), NIGHT = lin('#070a18'), DARK = lin('#020308'), TINT = ['#ff5a5a', '#ffd35c', '#6cc7ff', '#9df07a', '#ff9ad0', '#ffffff'].map(lin), GIFTS = ['#d8433a', '#3d7bd0', '#2f9a68', '#c765b8'].map(lin);
  const rnd = new Float32Array(1024); for (let i = 0, s = 7; i < 1024; i++) { s = s * 16807 % 2147483647; rnd[i] = s / 2147483647; }
  const pos = new Float32Array(MAX * 12), uv = new Uint16Array(MAX * 8), col = new Uint16Array(MAX * 16), idx = new Uint16Array(MAX * 6), cut = LINE.map(p => p[0]);
  for (let i = 0; i < MAX; i++) { const k = i * 4; idx.set([k, k + 1, k + 2, k, k + 2, k + 3], i * 6); }
  const geo = new THREE.BufferGeometry(), A = (a, n, norm) => { const b = new THREE.BufferAttribute(a, n, norm); b.setUsage(THREE.DynamicDrawUsage); return b; };
  const aP = A(pos, 3), aU = A(uv, 2, true), aC = A(col, 4, true); geo.setAttribute('position', aP); geo.setAttribute('uv', aU); geo.setAttribute('color', aC); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setDrawRange(0, 0);
  const [mx, mz] = along(MID); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx - 6, low + HIGH / 2, mz + 6), 42);
  const map = new THREE.CanvasTexture(S.day.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false }), mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'shinsegae-screen'; mesh.position.set(store.x, store.y, store.z); mesh.rotation.y = store.ry; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.renderOrder = 1;
  let seen = true, n = 0, F = 1; mesh.onBeforeRender = () => { seen = true; };

  // one corner: metres along s and up y, uv, colour
  let ci = 1; const corner = (k, s, y, u, v, c, a) => {
    while (ci > 1 && s < cut[ci - 1]) ci--; while (ci < cut.length - 1 && s > cut[ci]) ci++;
    const p = LINE[ci - 1], q = LINE[ci], t = (s - p[0]) / (q[0] - p[0]), i = k * 3, j = k * 4;
    pos[i] = p[1] + (q[1] - p[1]) * t; pos[i + 1] = low + y; pos[i + 2] = p[2] + (q[2] - p[2]) * t; uv[k * 2] = u * 65535; uv[k * 2 + 1] = v * 65535;
    col[j] = min(1, c[0] * F) * 65535; col[j + 1] = min(1, c[1] * F) * 65535; col[j + 2] = min(1, c[2] * F) * 65535; col[j + 3] = a * 65535;
  };
  // a picture with its lower left corner at s, y; c1: colour of the upper edge. It is cut at the edges of the screen and bent round the corner.
  const put = (s, y, w, h, cell, c = W, a = 1, c1 = c) => {
    let s0 = max(0, s), s1 = min(LONG, s + w); const y0 = max(0, y), y1 = min(HIGH, y + h); if (s1 <= s0 || y1 <= y0 || a <= .004) return;
    const du = (cell[2] - cell[0]) / w, dv = (cell[3] - cell[1]) / h, v0 = cell[1] + (y0 - y) * dv, v1 = cell[1] + (y1 - y) * dv, end = s1; let i = 1; while (i < cut.length - 1 && cut[i] <= s0 + .001) i++;
    for (; s0 < end - .001 && n < MAX; i++) { s1 = i < cut.length - 1 ? min(end, cut[i]) : end; const u0 = cell[0] + (s0 - s) * du, u1 = cell[0] + (s1 - s) * du, k = n * 4; corner(k, s0, y0, u0, v0, c, a); corner(k + 1, s1, y0, u1, v0, c, a); corner(k + 2, s1, y1, u1, v1, c1, a); corner(k + 3, s0, y1, u0, v1, c1, a); n++; s0 = s1; }
  };
  const mid = (s, y, w, h, cell, c, a) => put(s - w / 2, y - h / 2, w, h, cell, c, a);
  const ease = (t, a, b) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, near = (t, p, w) => max(0, 1 - abs(t - p) / w);
  const sky = q => { put(0, 0, LONG, HIGH, C.plain, q[1], 1, q[0]); };
  const stars = (t, m, a) => { for (let i = 0; i < m; i++) { const z = .35 + rnd[i + 40] * .6; mid(rnd[i] * LONG, 7 + rnd[i + 100] * 10.5, z, z, C.star, W, a * (.35 + .65 * abs(sin(t * (.7 + rnd[i + 200]) + i)))); } };
  const bits = (t, m, a, burst = 0) => { // snow, petals, fireflies or leaves
    for (let i = 0; i < m; i++) {
      const near = rnd[i + 300], z = .28 + near * .62, v = season === 'summer' ? -.35 : .7 + near * 1.1, sway = sin(t * (.6 + rnd[i + 400]) + i) * (.5 + near), y = ((rnd[i + 500] * 19 - t * v) % 19 + 19) % 19 - .6, x = ((rnd[i + 600] * LONG + sway + t * (season === 'winter' ? .3 : .9)) % LONG + LONG) % LONG;
      const tw = season === 'summer' ? .3 + .7 * abs(sin(t * 1.3 + i)) : 1; mid(x, y, z * (season === 'winter' ? 1 : .35 + .65 * abs(sin(t * 1.4 + i))), z, C.bit, i % 5 && season !== 'winter' ? K.bit : W, a * tw * (.45 + .55 * near) + burst * .2);
    }
  };
  const burst = (s, y, age, c, r = 7, m = 22) => { if (age < 0 || age > 2.6) return; const k = 1 - (1 - min(1, age / 1.3)) ** 3, a = 1 - ease(age, 1, 2.6); for (let i = 0; i < m; i++) { const q = i / m * PI * 2 + (i % 2) * .1, d = r * k * (i % 2 ? 1 : .62), z = 1.5 + .9 * (1 - k), x = s + cos(q) * d, Y = y + sin(q) * d - age * age * .35; mid(x, Y, z, z, C.glow, c, a); mid(x, Y, z * .45, z * .45, C.glow, W, a); mid(s + cos(q) * d * .82, y + sin(q) * d * .82 - age * age * .3, z * .55, z * .55, C.glow, c, a * .55); } mid(s, y, r * 2.2, r * 2.2, C.glow, c, a * .5 * (1 - k * .5)); };
  const palace = (t, u) => { // u: seconds into the scene, the lights go up at 24
    sky(K.sky); if (season !== 'spring') stars(t, 40, .8); mid(MID + 15 - u * .1, 14, 3.6, 3.6, C.moon, W, .95); mid(MID + 15 - u * .1, 14, 9, 9, C.glow, K.glow, .22);
    for (let i = -1; i < 3; i++) put(i * 38 - 4 - u * .12, 3.6, 38.2, 8.4, C.hill, K.hill, 1); put(0, 0, LONG, 3.2, C.plain, K.ground);
    for (let i = 0; i < 7; i++) if (abs(i * 11.4 + 5.7 - MID) > 10) put(i * 11.4, 2.6, 11.45, 2.6, C.wall);
    for (const d of [-26, -17.6, 17.6, 26]) put(MID + d - 5.5, 2.4, 11, 5.1, C.wing); put(MID - 12.2, 1.6, 24.4, 13.1, C.hall, W);
    const lit = ease(u, 2, 20); mid(MID, 6, 22, 9, C.glow, K.glow, .28 * lit);
    const up = max(0, u - 24); // lanterns are lit one by one in the yard, then all rise together
    for (let i = 0; i < 30; i++) {
      const on = ease(u, 3 + i * .55, 4 + i * .55); if (on <= 0) continue; const x = 3 + i * 2.42 + sin(i * 9) * .5, y = 1.7 + (i % 3) * .55 + up * (.7 + rnd[i] * .6) + up * up * .1 + (up > 0 ? sin(t + i) * .3 : 0), z = 1.05 + (i % 3) * .16;
      mid(x, y, z * 4.2, z * 4.2, C.glow, K.glow, .5 * on * (1 + near(u, 24, 1) * .8)); mid(x, y, z, z * 1.36, C.lamp, W, on);
    }
    for (let i = 0; up > 0 && i < 44; i++) { const y = 3 + up * (1.1 + rnd[i + 700] * 1.5) - rnd[i + 740] * 5, z = .45 + rnd[i + 780] * .45, x = rnd[i + 820] * LONG + sin(t * .6 + i) * .5; if (y > 3) { mid(x, y, z * 4, z * 4, C.glow, K.glow, .55); mid(x, y, z, z * 1.36, C.lamp); } }
    bits(t, 90, .95); mid(MID, 8, 60, 26, C.glow, K.glow, .5 * near(u, 24, .55));
  };
  const ride = (t, u) => { // something crosses the whole wall and passes the moon in the corner at u = 18
    sky(K.sky2); stars(t, 60, 1); const m = season === 'spring' ? GOLD : W; mid(MID, 10.6, 11.5, 11.5, C.moon, m, 1); mid(MID, 10.6, 26, 26, C.glow, K.glow, .3 + .3 * near(u, 18, 2));
    for (let i = -1; i < 3; i++) put(i * 34 - 6 - u * .5, .2, 34.2, 6.5, C.hill, K.hill, 1);
    const head = MID + (18 - u) * (season === 'summer' ? 2.6 : 4.2);
    if (C.car) { // the viaduct with a string of lights, trees behind and before it, and the train
      for (let i = 0; i < 9; i++) { const z = 4.6 + rnd[i + 20] * 2.6; put(((i * 9.1 - u * .8) % 82 + 82) % 82 - 6, 3.4, z * .765, z, C.tree, K.hill); }
      put(0, 0, LONG, 1.4, C.plain, K.ground, 1); for (let i = 0; i < 9; i++) put(i * 8.4, .9, 8.42, 4.7, C.arch); put(0, 5.5, LONG, .16, C.plain, GOLD, 1);
      for (let i = 0; i < 34; i++) mid(i * 2.25 + 1.1, 5.1 - .5 * abs(sin(i * PI / 4)), .8, .8, C.glow, i % 2 ? GOLD : RED, .7 + .3 * sin(t * 3 + i));
      for (let i = 0; i < 7; i++) put(head - 4.8 + i * 10.8, 5.6, 11, 4.75, i ? C.car : C.head); mid(head - 9, 7.8, 13, 5, C.glow, GOLD, .75);
      for (let i = 0; i < 9; i++) { const q = (u * .9 + i / 9 * 5) % 5; mid(head - 2.9 + q * 3.9, 10.8 + q * .9, 1.3 + q, 1.3 + q, C.glow, W, .6 * (1 - q / 5)); }
      for (let i = 0; i < 6; i++) { const z = 5.4 + rnd[i + 60] * 2.4; put(((i * 14.7 - u * 1.9) % 88 + 88) % 88 - 8, -.7, z * .765, z, C.tree); } }
    else if (season === 'summer') { put(0, 0, LONG, 5, C.plain, K.sky2[1], .5, K.sky2[0]); mid(head, 9.6 + sin(u * .7) * 1.1, 23, 10, C.head); for (let i = 0; i < 24; i++) { const q = (u * .5 + rnd[i] * 4) % 4; mid(head - 9 + rnd[i + 9] * 20, 11 + q * 2, .5, .5, C.bit, W, 1 - q / 4); } }
    else for (let i = 0; i < 7; i++) { const k = (i + 1) >> 1, side = i % 2 ? 1 : -1; mid(head + k * 5.6, 10.6 + side * k * 1.5 + sin(u * 2 + i) * .3, 6.4, 4.4 * (.75 + .25 * abs(sin(u * 2.4 + i))), C.head); }
    for (let i = 0; i < 3; i++) { const q = u - 5 - i * 8; if (q > 0 && q < 1.4) for (let j = 0; j < 8; j++) mid(LONG * (.2 + .27 * i) + q * 14 - j * .8, 16 - q * 4 + j * .23, .8 - j * .08, .8 - j * .08, C.glow, W, (1 - j / 8) * (1.4 - q)); }
    bits(t, 60, .8); mid(MID, 10.6, 70, 30, C.glow, W, .45 * near(u, 18, .55));
  };
  const tree = (t, u) => { // the lights climb the tree, the star or the greatest firework comes at u = 20
    sky(K.sky3); stars(t, 40, .8); for (let i = 0; i < 3; i++) put(i * 27 - 2, 1.6, 27.1, 5.6, C.city); put(0, 0, LONG, 2, C.plain, K.ground, 1);
    const grow = .72 + .28 * ease(u, 0, 7), h = 16.4 * grow, w = h * .765; for (const [d, z] of [[-31, 7], [-22, 9.4], [-13.5, 7.4], [13.5, 7.8], [22, 9.8], [30.5, 7]]) { put(MID + d - z * .38, 1, z * .765, z, C.tree); for (let i = 0; i < 9; i++) mid(MID + d + sin(i * 2.4) * z * .3 * (1 - i / 10), 2.2 + i / 9 * z * .8, .75, .75, C.glow, TINT[(i + 1) % 6], ease(u, 3 + i * .3, 4 + i * .3) * (.6 + .4 * sin(t * 3 + i + d))); }
    mid(MID, 7, 24, 22, C.glow, K.glow, .25 + .25 * ease(u, 6, 20)); put(MID - w / 2, .9, w, h, C.tree);
    for (let i = 0; i < 54; i++) { const k = i / 54, on = ease(u, 5 + k * 12, 5.6 + k * 12); if (!on) continue; const r = (snow ? 1 - k * .93 : sin((k * .66 + .17) * PI)) * w * .43, a = i * 2.4 + t * .25, y = snow ? 2.6 + k * (h - 4.4) : h * .38 + k * h * .54; if (cos(a) < -.3) continue; const c = TINT[i % 6], z = .55 + .2 * sin(t * 3 + i); mid(MID + sin(a) * r, y, z * 2.6, z * 2.6, C.glow, c, .75 * on); mid(MID + sin(a) * r, y, z * .55, z * .55, C.glow, W, on); }
    if (snow) for (let i = 0; i < 9; i++) { const d = (i - 4) * 2.5, fall = max(0, 1 - ease(u, 8 + i * .7, 9 + i * .7)); if (fall < 1 && abs(d) > 1) put(MID + d - 1.1, .7 + fall * 14, 2.1, 2.1, C.gift, GIFTS[i % 4]); }
    const top = 1 + h - .6, come = ease(u, 14, 20); if (u < 20) for (let i = 0; i < 26; i++) { const a = i * 2.4 + u * .9, d = (1 - come) * (18 + rnd[i] * 14); mid(MID + cos(a) * d, top - 2 + sin(a) * d * .35, .8, .8, C.star, GOLD, ease(u, 9, 13)); }
    const k = u >= 20 ? 1 : 0; if (snow || season === 'autumn') { mid(MID, min(16.4, top), 2 + k * 1.3, 2 + k * 1.3, C.five, k ? W : GOLD, k ? 1 : .35); mid(MID, min(16.4, top), 11 + 2 * sin(t * 5), 11, C.glow, GOLD, k * .75); }
    burst(MID, 11.5, u - 20, GOLD, 12, 32); for (let i = 0; i < 9; i++) burst(6 + rnd[i + 70] * 64, 9 + rnd[i + 80] * 6, u - 20.7 - i * .8, TINT[i % 6], 5 + rnd[i] * 3);
    bits(t, 80, .9); mid(MID, 9, 90, 40, C.glow, W, .6 * near(u, 20, .5)); if (u > 24.5) mid(MID, 4, 26, 3.4, C.bye, W, ease(u, 24.5, 26));
  };
  const snow = season === 'winter';
  const curtain = (open, t) => { // open 0 to 1: the two halves are drawn to the ends
    const half = LONG / 2 * (1 - open) + 1.6 * open, w = half / 7; for (let i = 0; i < 7; i++) { const sway = sin(t * .9 + i) * .06; put(i * w, -.1 + sway, w + .03, HIGH + .4, C.curtain); put(LONG - (i + 1) * w, -.1 - sway, w + .03, HIGH + .4, C.curtain); }
    for (let i = 0; i < 40; i++) { const x = (i + .5) / 40 * LONG; mid(x, HIGH - .9 - .7 * abs(sin(x * .33)), .9, .9, C.glow, GOLD, .55 + .45 * sin(t * 2 + i * 1.9)); }
  };
  const number = (v, s, y, h, c = W) => { const text = String(max(0, v | 0)), w = h * .64; for (let i = 0; i < text.length; i++) mid(s + (i - (text.length - 1) / 2) * w, y, w, h, C['n' + text[i]], c, 1); };

  let wait = 0;
  return {
    mesh, get quads() { return n; },
    /** at: screenAt(), count: seconds to midnight on New Year's Eve or null, far: metres to the viewer. light: brightness by day or night */
    step(dt, now, at, far, light, count = null) {
      if ((wait -= dt) > 0 || !seen) return; wait = far < 150 ? 1 / 24 : 1 / 8; seen = false; n = 0; F = 1; const t = at.t, clock = now % 3600; mat.color.setScalar(light);
      if (at.mode === 'off') put(0, 0, LONG, HIGH, C.plain, DARK, 1, NIGHT);
      else if (count != null && count <= 60) { sky(K.sky3); stars(clock, 60, 1); bits(clock, 80, .9); for (let i = 0; i < 3; i++) put(i * 27 - 2, 0, 27.1, 5.6, C.city); if (count > 0) { const p = count % 1; mid(MID, 9.5, 22, 22, C.glow, GOLD, .5 * p); number(Math.ceil(count), MID, 9.5, 9 + 2 * p, W); } }
      else if (at.mode === 'day') { palace(clock, 12 + sin(clock * .05) * 6); put(MID - 18.7, 13.6, 14, 2.1, C.soon, W, .95); }
      else if (at.mode === 'rest') { curtain(0, clock); mid(MID, 11, 26, 26, C.glow, GOLD, .16); mid(MID, 11.6, 13, 2.6, C.next); number(Math.ceil(at.next), MID, 7.2, 5, GOLD); }
      else {
        F = min(1, 1 - near(t, 34, .9), 1 - near(t, 64, .9)); if (t < 34) palace(clock, t - 6); else if (t < 64) ride(clock, t - 34); else tree(clock, t - 64); F = 1;
        const open = min(ease(t, 1, 6), 1 - ease(t, 95, 99.5)); if (open < 1) curtain(open, clock);
      }
      geo.setDrawRange(0, n * 6); for (const [a, k] of [[aP, 12], [aU, 8], [aC, 16]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); map.dispose(); },
  };
}
