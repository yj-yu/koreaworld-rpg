// What the visit to the tower draws: one picture sheet, the ring room of T5, the ticket hall at the base, the lift (ceiling film and doors),
// and the coloured evening light on the outside. Measures of the room are taken from the model (models/heroes/namsan-tower.glb):
// storey between 120.3 and 123.6 m, glass 12.7 m from the axis. The furniture inside is an estimate.
import { CITIES, SIGHTS, GRADES, SCOPES, panes, way, wind, ADULT, CHILD } from './namsan-tower-rules.js';
const { sin, cos, PI, max, min, round, abs } = Math, D = PI / 180;
export const FLOOR = 120.3, CEIL = 3.2, CORE = 5.6, GLASS = 12.3, RAIL = 11.65, N = 32;
export const LIFT = 180, SHOP = 292, POST = 0; // directions (degrees) of the lift door, the counter and the postbox on the core
const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
/** x, y, z of a point at bearing a (degrees), r metres from the axis */
export const at = (a, r, y = 0) => [sin(a * D) * r, y, -cos(a * D) * r];
export const inward = a => -a * D, outward = a => PI - a * D; // yaw of a box whose front looks at the axis, or away from it

const rnd = s => () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296);
const speck = (c, w, h, base, d, n, seed) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const R = rnd(seed); for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${d * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } };
const text = (c, s, x, y, size, color, align = 'left', weight = 600, wide) => { c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y, wide); };

/** draws the sheet in steps, so that no frame waits for all of it */
export function* sheet(kit) {
  const s = new kit.Shape(kit.THREE, { w: 1024, h: 1024 }), C = { city: [], sight: {} };
  // names on the glass: letters only, the rest of the cell is cut away by alphaTest
  const clear = (w, h, draw) => {
    const cell = s.cell(w, h), x = round(cell[0] * s.w), y = round((1 - cell[3]) * s.h);
    for (const c of [s.day, s.lit]) { c.save(); c.beginPath(); c.rect(x - 4, y - 4, w + 8, h + 8); c.clip(); c.clearRect(x - 4, y - 4, w + 8, h + 8); if (c === s.day) { c.fillStyle = 'rgba(255,255,255,.02)'; c.fillRect(x - 4, y - 4, w + 8, h + 8); } c.translate(x, y); draw(c, w, h); c.restore(); }
    return cell;
  };
  let k = 0;
  for (const [ko, en, la, lo] of CITIES) {
    const km = way(la, lo).km;
    C.city.push(clear(232, 56, (c, w) => {
      text(c, ko, 3, 17, 27, '#fff', 'left', 700, 128); text(c, en, 3, 43, 17, '#fff', 'left', 600, 100);
      text(c, km.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), w - 34, 41, 23, '#fff', 'right', 700, 96); text(c, 'km', w - 3, 43, 17, '#fff', 'right', 600);
    }));
    if (++k % 7 === 0) yield;
  }
  yield;
  for (const p of SIGHTS) C.sight[p.id] = s.cell(120, 28, (c, w, h) => { c.fillStyle = '#20262c'; c.fillRect(0, 0, w, h); text(c, p.ko, w / 2, 10, 13, '#f3f5f7', 'center', 600, w - 8); const d = way(...p.at); text(c, d.km.toFixed(1) + ' km', w / 2, 22, 9, '#9fb4c4', 'center'); },
    (c, w, h) => { c.fillStyle = '#0a0d10'; c.fillRect(0, 0, w, h); text(c, p.ko, w / 2, 10, 13, '#a8b2ba', 'center', 600, w - 8); text(c, way(...p.at).km.toFixed(1) + ' km', w / 2, 22, 9, '#6f8290', 'center'); });
  C.winds = [0, 1, 2, 3].map(i => s.cell(120, 28, (c, w, h) => { c.fillStyle = '#20262c'; c.fillRect(0, 0, w, h); text(c, wind(i * 90)[0] + '  ' + 'NESW'[i], w / 2, 15, 18, '#ffd98a', 'center', 700); }, (c, w, h) => { c.fillStyle = '#0a0d10'; c.fillRect(0, 0, w, h); text(c, wind(i * 90)[0] + '  ' + 'NESW'[i], w / 2, 15, 18, '#b89a5c', 'center', 700); }));
  yield;
  C.floor = s.cell(128, 128, (c, w, h) => { speck(c, w, h, '#6a6660', .1, 900, 3); c.strokeStyle = 'rgba(20,18,16,.55)'; c.strokeRect(.5, .5, w - 1, h - 1); }, (c, w, h) => { c.fillStyle = '#4a433b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c1916'; c.strokeRect(.5, .5, w - 1, h - 1); });
  C.ceil = s.cell(128, 128, (c, w, h) => { speck(c, w, h, '#3a3d42', .06, 500, 5); c.fillStyle = '#24272b'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h); }, (c, w, h) => { c.fillStyle = '#26262b'; c.fillRect(0, 0, w, h); });
  C.wall = s.cell(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9d4ca'); g.addColorStop(1, '#b9b2a6'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#8b8479'; c.fillRect(0, 0, 1, h); c.fillRect(0, h - 9, w, 9); }, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#94805e'); g.addColorStop(.45, '#54452f'); g.addColorStop(1, '#2c2419'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  C.steel = s.cell(64, 128, (c, w, h) => { c.fillStyle = '#a5abb0'; c.fillRect(0, 0, w, h); const R = rnd(9); for (let x = 0; x < w; x++) { c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '30,36,42'},${.16 * R()})`; c.fillRect(x, 0, 1, h); } }, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#56606c'); g.addColorStop(1, '#20252b'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  C.door = s.cell(96, 192, (c, w, h) => { c.fillStyle = '#9aa1a7'; c.fillRect(0, 0, w, h); const R = rnd(4); for (let x = 0; x < w; x++) { c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '30,36,42'},${.14 * R()})`; c.fillRect(x, 0, 1, h); } c.fillStyle = '#3c4349'; c.fillRect(w / 2 - 1, 0, 2, h); c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); c.fillRect(0, 0, w, 3); }, (c, w, h) => { c.fillStyle = '#1c2126'; c.fillRect(0, 0, w, h); });
  const sign = (w, h, bg, draw) => s.cell(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); draw(c, 1); }, (c) => { c.fillStyle = '#0c1014'; c.fillRect(0, 0, w, h); draw(c, .75); });
  C.price = sign(248, 184, '#f4f1ea', c => { const k = '#22303c'; if (c === s.lit) { c.fillStyle = '#8f8c84'; c.fillRect(0, 0, 248, 184); } text(c, '관람 요금', 14, 22, 21, k, 'left', 700); c.fillStyle = '#c4483a'; c.fillRect(14, 38, 220, 2);
    [['어른', ADULT], ['어린이', CHILD]].forEach(([a, b], i) => { text(c, a, 14, 58 + i * 28, 18, k); text(c, b.toLocaleString() + '원', 234, 58 + i * 28, 20, k, 'right', 700); }); text(c, '36개월부터 초등학생까지', 14, 106, 11, '#5f6b75');
    c.fillStyle = '#c9c4b8'; c.fillRect(14, 118, 220, 1); text(c, '평일 10:00 ~ 22:30', 14, 133, 14, k); text(c, '주말, 공휴일 10:00 ~ 23:00', 14, 152, 14, k); text(c, '문 닫기 30분 전까지 올라갈 수 있어요', 14, 171, 11, '#a03c30'); });
  C.cards = s.cell(120, 120, (c, w, h) => { c.fillStyle = '#e8e4da'; c.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { const x = 5 + i % 5 * 23, y = 5 + (i / 5 | 0) * 29, H = [205, 24, 232, 95, 340][(i * 7) % 5]; c.fillStyle = `hsl(${H},55%,62%)`; c.fillRect(x, y, 19, 25); c.fillStyle = `hsl(${H},35%,32%)`; c.beginPath(); c.moveTo(x, y + 25); c.lineTo(x + 4, y + 17); c.lineTo(x + 10, y + 13); c.lineTo(x + 19, y + 20); c.lineTo(x + 19, y + 25); c.fill(); c.fillStyle = '#fff'; c.fillRect(x + 9, y + 4, 1.6, 11); c.fillRect(x + 7.6, y + 7, 4.4, 2.6); } }, (c, w, h) => { c.fillStyle = '#3a372f'; c.fillRect(0, 0, w, h); });
  yield;
  const shelf = (c, w, h, lit) => { c.fillStyle = lit ? '#2a2016' : '#7c5b3c'; c.fillRect(0, 0, w, h); const R = rnd(21); for (let r = 0; r < 4; r++) { const y = r * h / 4; c.fillStyle = lit ? '#6b563a' : '#b88f62'; c.fillRect(0, y, w, h / 4 - 4); for (let x = 4; x < w - 8;) { const a = 7 + R() * 12, b = 12 + R() * 14, t = R(); c.fillStyle = `hsl(${[205, 350, 45, 150, 20][t * 5 | 0]},${45 + 25 * R()}%,${lit ? 30 : 48 + 22 * R()}%)`;
      if (r === 1) { c.fillRect(x + a / 2 - 1.5, y + h / 4 - 5 - b, 3, b); c.fillRect(x + a / 2 - 4, y + h / 4 - 5 - b * .72, 8, 4); c.fillRect(x + a / 2 - 5, y + h / 4 - 8, 10, 3); } else if (r === 2) { c.beginPath(); c.arc(x + a / 2, y + h / 4 - 5 - a / 2, a / 2, 0, 7); c.fill(); } else c.fillRect(x, y + h / 4 - 4 - b, a, b);
      x += a + 3; } c.fillStyle = lit ? '#1a130c' : '#5a3f28'; c.fillRect(0, y + h / 4 - 4, w, 4); } };
  C.shelf = s.cell(248, 128, (c, w, h) => shelf(c, w, h, 0), (c, w, h) => shelf(c, w, h, 1));
  // four seasons of the hill, painted by hand for the core wall
  C.seasons = [['#bfe0f5', '#f3b8cd', '#8fb56a', '봄'], ['#7fc4ee', '#3f8f4a', '#2f6f3c', '여름'], ['#f6c48a', '#c9572c', '#8f4a26', '가을'], ['#1d2c50', '#dfe8f2', '#a9bccf', '겨울']].map(([sky, tree, hill, name], q) => {
    const draw = (c, w, h, lit) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sky); g.addColorStop(1, q === 3 ? '#54638a' : '#fff4e2'); c.fillStyle = g; c.fillRect(0, 0, w, h); const R = rnd(31 + q);
      c.fillStyle = q === 3 ? '#8193b4' : '#a9b9c6'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * .62 - 12 * sin(x * .05 + q) - R() * 6); c.lineTo(w, h); c.fill();
      c.fillStyle = hill; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, h * .95 - h * .33 * Math.exp(-(((x - w * .6) / (w * .3)) ** 2))); c.lineTo(w, h); c.fill();
      for (let i = 0; i < 150; i++) { const x = R() * w, y = h * .97 - R() * h * .33 * Math.exp(-(((x - w * .6) / (w * .3)) ** 2)); c.fillStyle = i % 3 ? tree : hill; c.beginPath(); c.arc(x, y, 2 + R() * 3.4, 0, 7); c.fill(); }
      const X = w * .6, Y = h * .64; c.fillStyle = q === 3 ? '#cfe0ff' : '#f7f4ee'; c.fillRect(X - 2, Y - 42, 4, 44); c.fillRect(X - 7, Y - 53, 14, 12); c.fillRect(X - 5, Y - 57, 10, 4); c.fillStyle = q === 3 ? '#ffd890' : '#4b6478'; c.fillRect(X - 7, Y - 51, 14, 2); c.fillRect(X - 7, Y - 46, 14, 2); c.fillStyle = '#c4483a'; c.fillRect(X - .8, Y - 82, 1.6, 26);
      if (q === 3) { c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) c.fillRect(R() * w, R() * h, 1.6, 1.6); }
      text(c, name, 8, 14, 15, q === 3 ? '#fff' : '#33404a', 'left', 700); if (lit) { c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(0, 0, w, h); } };
    return s.cell(120, 120, (c, w, h) => draw(c, w, h, 0), (c, w, h) => draw(c, w, h, 1));
  });
  yield;
  C.light = sign(248, 120, '#141a21', c => { text(c, '밤에 타워가 알려 주는 공기', 124, 18, 15, '#fff', 'center', 700); GRADES.forEach((g, i) => { const x = 31 + i * 62; c.fillStyle = '#' + g.hex.toString(16).padStart(6, '0'); c.beginPath(); c.arc(x, 56, 17, 0, 7); c.fill(); text(c, g.air, x, 86, 12, '#dfe6ec', 'center'); }); text(c, '초미세먼지 15, 35, 75 ㎍/㎥에서 바뀌어요', 124, 107, 11, '#93a3b1', 'center'); });
  C.head = sign(376, 56, '#1d2a38', c => { text(c, '남산서울타워 전망대', 14, 21, 27, '#fff', 'left', 700, 236); text(c, 'OBSERVATORY  T5', 15, 44, 14, '#9fc4e6'); text(c, '표 사는 곳', 362, 22, 19, '#ffd98a', 'right', 700, 92); text(c, 'TICKETS', 362, 44, 13, '#c9b27c', 'right'); });
  C.t5 = sign(120, 120, '#1d2a38', c => { text(c, 'T5', 60, 48, 56, '#fff', 'center', 800); text(c, '전망대', 60, 92, 21, '#ffd98a', 'center', 700); });
  C.post = sign(120, 120, '#c8281e', c => { text(c, '느린', 60, 26, 24, '#fff', 'center', 700); text(c, '우체통', 60, 52, 24, '#fff', 'center', 700); c.fillStyle = '#5c0f0a'; c.fillRect(20, 74, 80, 9); text(c, '다른 날 도착해요', 60, 102, 11, '#ffe3df', 'center'); });
  C.screen = sign(64, 48, '#0b1a26', c => { c.strokeStyle = '#69d2ff'; c.lineWidth = 2; c.beginPath(); c.arc(32, 24, 13, 0, 7); c.moveTo(32, 6); c.lineTo(32, 42); c.moveTo(12, 24); c.lineTo(52, 24); c.stroke(); });
  C.lamp = s.cell(16, 16, (c, w, h) => { c.fillStyle = '#fff3dc'; c.fillRect(0, 0, w, h); }, (c, w, h) => { c.fillStyle = '#ffd9a0'; c.fillRect(0, 0, w, h); });
  C.dark = s.cell(16, 16, (c, w, h) => { c.fillStyle = '#23282d'; c.fillRect(0, 0, w, h); });
  C.glass = s.cell(64, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5d7689'); g.addColorStop(.5, '#2a3a46'); g.addColorStop(1, '#4a6273'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c89a58'); g.addColorStop(1, '#5a4224'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  yield;
  s.C = C; return s;
}

const MAT = { roughness: .72, alphaTest: .4, envMapIntensity: .5 };
/** the ring room, with the axis of the tower as its origin and y 0 on its floor. Built in steps, returns the mesh */
export function* room(s) {
  const C = s.C, w = 360 / N, P = at, inn = (a0, a1, r, y0, y1, o) => s.quad(P(a0, r, y0), P(a1, r, y0), P(a1, r, y1), P(a0, r, y1), o), out = (a0, a1, r, y0, y1, o) => s.quad(P(a1, r, y0), P(a0, r, y0), P(a0, r, y1), P(a1, r, y1), o);
  const flat = (a0, a1, r0, r1, y, up, o) => up ? s.quad(P(a0, r0, y), P(a1, r0, y), P(a1, r1, y), P(a0, r1, y), o) : s.quad(P(a1, r0, y), P(a0, r0, y), P(a0, r1, y), P(a1, r1, y), o);
  const lift = round(LIFT / w);
  for (let i = 0; i < N; i++) {
    if (i && i % 6 === 0) yield;
    const a0 = (i - .5) * w, a1 = (i + .5) * w, a = i * w;
    // floor: stone rings, a dark band by the glass
    for (let r = 0; r < 4; r++) flat(a0, a1, CORE + r * 1.45, CORE + (r + 1) * 1.45, 0, 1, { cell: C.floor, color: r % 2 ? 0xe9e2d6 : 0xffffff });
    flat(a0, a1, CORE + 5.8, GLASS + .15, 0, 1, { cell: C.floor, color: 0x77716a });
    // ceiling with two rings of light
    flat(a0, a1, CORE, 7.3, CEIL, 0, { cell: C.ceil }); flat(a0, a1, 7.3, 7.42, CEIL - .02, 0, { cell: C.lamp }); flat(a0, a1, 7.42, 10.4, CEIL, 0, { cell: C.ceil }); flat(a0, a1, 10.4, 10.46, CEIL - .02, 0, { cell: C.lamp }); flat(a0, a1, 10.46, GLASS + .15, CEIL, 0, { cell: C.ceil, color: 0xb0b0b0 });
    // the wall of the core, open where the lift is
    if (i === lift) out(a0, a1, CORE, 2.2, CEIL, { cell: C.wall }); else out(a0, a1, CORE, 0, CEIL, { cell: C.wall });
    // sill, sloping name board, head and the thin frame between two panes
    inn(a0, a1, GLASS - .05, 0, .24, { cell: C.dark }); flat(a0, a1, GLASS - .05, GLASS + .2, .24, 1, { cell: C.steel }); inn(a0, a1, GLASS - .02, CEIL - .32, CEIL, { cell: C.dark });
    s.box(...P(a0, GLASS, .24), .055, CEIL - .56, .12, { yaw: inward(a0), cell: C.steel, color: 0x8d959c, skip: 'tbn' });
    // hand rail
    const [x, , z] = P(a0, RAIL); s.box(x, 0, z, .05, .98, .05, { yaw: inward(a0), cell: C.steel, skip: 'tb' });
    s.bar(P(a0, RAIL, 1), P(a1, RAIL, 1), .032, { sides: 6, cell: C.steel });
    s.bar(P(a0, RAIL, .55), P(a1, RAIL, .55), .014, { sides: 4, cell: C.steel });
  }
  // the names of what lies out there, on the slope under the glass, each over its true direction
  const board = (a, cell, wide = 1.05) => { const h = wide / 2 / 12 / D; s.quad(P(a - h, RAIL + .2, .96), P(a + h, RAIL + .2, .96), P(a + h, RAIL + .43, 1.13), P(a - h, RAIL + .43, 1.13), { cell }); };
  const taken = []; for (const p of SIGHTS) { let a = way(...p.at).az; while (taken.some(b => abs(((a - b + 540) % 360) - 180) < 5.4)) a += .5; taken.push(a); board(a, C.sight[p.id]); }
  C.winds.forEach((c, i) => { let a = i * 90; while (taken.some(b => abs(((a - b + 540) % 360) - 180) < 5.4)) a += .5; board(a, c); });
  // letters on the glass at 1.2 to 1.7 m, where the city and not the sky is behind them
  for (const p of panes()) { const a = p.pane * w, h = w * .4, y = 1.12 + p.row * .5; inn(a - h, a + h, GLASS - .06, y, y + .46, { cell: C.city[p.i] }); }
  yield;
  // telescopes
  for (const b of SCOPES) {
    const a = b + 4, [x, , z] = P(a, RAIL - .55); s.bar([x, 0, z], [x, .06, z], .24, { sides: 12, cell: C.dark }); s.bar([x, 0, z], [x, 1.12, z], .055, { sides: 8, cell: C.steel });
    const f = P(a, .38); s.box(x, 1.12, z, .3, .3, .52, { yaw: outward(a), cell: C.steel, color: 0xdfe5ea, skip: '' });
    s.bar([x + f[0] * .5, 1.29, z + f[2] * .5], [x + f[0] * 1.35, 1.31, z + f[2] * 1.35], .085, { sides: 10, cell: C.dark });
    const u = P(a, -.275), q = P(a + 90, .13); s.quad([x + u[0] - q[0], 1.18, z + u[2] - q[2]], [x + u[0] + q[0], 1.18, z + u[2] + q[2]], [x + u[0] + q[0], 1.38, z + u[2] + q[2]], [x + u[0] - q[0], 1.38, z + u[2] - q[2]], { cell: C.screen });
  }
  const pic = (a, wide, y0, y1, cell, off = .05) => { const h = wide / 2, c = P(a, CORE + off), t = P(a + 90, 1); s.quad([c[0] + t[0] * h, y0, c[2] + t[2] * h], [c[0] - t[0] * h, y0, c[2] - t[2] * h], [c[0] - t[0] * h, y1, c[2] - t[2] * h], [c[0] + t[0] * h, y1, c[2] + t[2] * h], { cell }); };
  // lift lobby: the frame, the second lift (shut), the floor sign
  for (const d of [-1, 1]) { const p = P(LIFT + d * 6.1, CORE + .02); s.box(p[0], 0, p[2], .12, 2.3, .14, { yaw: outward(LIFT), cell: C.dark }); }
  { const p = P(LIFT, CORE + .06); s.box(p[0], 2.2, p[2], 1.3, .1, .14, { yaw: outward(LIFT), cell: C.dark }); }
  pic(LIFT - 24, 1.1, 0, 2.2, C.door); pic(LIFT + 21, .95, 1.1, 2.05, C.t5); pic(LIFT + 42, 1.75, 1.05, 1.9, C.light);
  C.seasons.forEach((c, i) => pic(LIFT - 52 - i * 14.5, 1.25, 1, 2.25, c));
  yield;
  // the counter of the gift shop, its shelves and the rack of cards
  for (const k of [-1, 0, 1]) { pic(SHOP + k * 18, 1.7, .5, 2.5, C.shelf, .06); const p = P(SHOP + k * 14, CORE + 1.9); s.box(p[0], 0, p[2], 1.86, .98, .5, { yaw: outward(SHOP + k * 14), cell: C.wall, color: 0x94775a, top: C.dark }); const q = P(SHOP + k * 14, CORE + 2.0); s.box(q[0], .98, q[2], 1.3, .2, .24, { yaw: outward(SHOP + k * 14), cell: C.shelf }); }
  { const a = SHOP + 40, p = P(a, CORE + .55); s.box(p[0], .25, p[2], .62, 1.45, .3, { yaw: outward(a), cell: C.cards }); }
  // the postbox stands before the window to the north
  { const p = P(POST, CORE + .5); s.box(p[0], 0, p[2], .36, .5, .3, { yaw: outward(POST), cell: C.dark }); s.box(p[0], .5, p[2], .62, .86, .5, { yaw: outward(POST), cell: C.post, color: 0xffffff }); s.add(new s.T.CylinderGeometry(.25, .25, .62, 12, 1, false, 0, PI), new s.T.Matrix4().makeRotationZ(PI / 2).setPosition(p[0], 1.36, p[2]), { color: 0xc8281e }); }
  // cab of the lift, behind the opening
  { const a = LIFT, q = (r, u) => { const c = P(a, r), t = P(a + 90, u); return [c[0] + t[0], c[2] + t[2]]; }, wall = (r0, u0, r1, u1, y0, y1) => { const A = q(r0, u0), B = q(r1, u1); s.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], { cell: C.steel }); };
    wall(3.3, 1, 5.44, 1, 0, 2.5); wall(5.44, -1, 3.3, -1, 0, 2.5); wall(3.3, -1, 3.3, 1, 0, 2.5); wall(5.44, 1, 5.44, .55, 0, 2.5); wall(5.44, -.55, 5.44, -1, 0, 2.5); wall(5.44, .55, 5.44, -.55, 2.15, 2.5);
    const A = q(3.3, -1), B = q(3.3, 1), E = q(5.62, 1), F = q(5.62, -1); s.quad([A[0], .005, A[1]], [B[0], .005, B[1]], [E[0], .005, E[1]], [F[0], .005, F[1]], { cell: C.dark, normal: [0, 1, 0] });
    for (const u of [-.97, .97]) s.bar([...ins(q(3.4, u), .95)], [...ins(q(5.3, u), .95)], .022, { sides: 6, cell: C.steel }); }
  yield; const m = s.mesh(MAT); m.castShadow = false; return m;
}
const ins = ([x, z], y) => [x, y, z];

/** solids of the room for kit.solid: a floor and a ceiling to stand on, the glass, the counter. cx, y, cz: axis and floor in the world */
export function roomSolids(cx, y, cz) {
  const out = [], side = GLASS * cos(PI / 8) * .985;
  for (let i = 0; i < 4; i++) for (const [a, b] of [[-.35, 0], [CEIL, CEIL + .3]]) out.push({ x: cx, z: cz, w: side * 2, d: 2 * GLASS * sin(PI / 8), yaw: i * PI / 4, y0: y + a, y1: y + b, roof: true });
  for (let i = 0; i < 16; i++) { const p = at(i * 22.5, RAIL + .2); out.push({ x: cx + p[0], z: cz + p[2], w: 4.9, d: .3, yaw: inward(i * 22.5), y0: y, y1: y + CEIL }); }
  for (const k of [-1, 0, 1]) { const p = at(SHOP + k * 14, CORE + 1.2); out.push({ x: cx + p[0], z: cz + p[2], w: 1.9, d: 1.9, yaw: outward(SHOP + k * 14), y0: y, y1: y + 1 }); }
  return out;
}

/** the ticket hall at the foot: a glazed bay before the wall of the building. Origin: middle of the wall foot, +z away from the wall */
export function desk(s) {
  const C = s.C, W = 6.4, H = 3.3, d = 2.6;
  s.box(0, H, d / 2 + .15, W + .5, .22, d + .9, { cell: C.steel, skip: '' });                                 // flat roof
  s.quad([-W / 2, H + .23, d + .62], [W / 2 - .02, H + .23, d + .62], [W / 2 - .02, H + 1.1, d + .62], [-W / 2, H + 1.1, d + .62], { cell: C.head }); s.box(0, H + .21, d + .55, W + .1, .92, .12, { cell: C.dark, skip: 'b' });
  for (const x of [-W / 2, W / 2]) { s.box(x, -.8, d, .18, H + .8, .18, { cell: C.steel, skip: 'tb' }); s.wall([x, 0, x < 0 ? 0 : d], [x, 0, x < 0 ? d : 0], [x, H, x < 0 ? d : 0], [x, H, x < 0 ? 0 : d], { cell: C.glass, tile: 1.3, tileY: 1.65 }); s.wall([x, 0, x < 0 ? d : 0], [x, 0, x < 0 ? 0 : d], [x, H, x < 0 ? 0 : d], [x, H, x < 0 ? d : 0], { cell: C.glass, tile: 1.3, tileY: 1.65 }); }
  s.box(0, -1.2, d / 2 + .3, W + .4, 1.24, d + 1, { cell: C.floor, tile: 1.2, skip: 'bn' });                       // floor slab, deep enough for the slope
  s.quad([-3.3, -1.06, 5.4], [3.3, -1.06, 5.4], [3.3, .04, 3.44], [-3.3, .04, 3.44], { cell: C.floor, color: 0xc9c4bc }); for (const x of [-3.3, 3.3]) s.box(x, -1.3, 3.5, .08, 1.3, .1, { cell: C.steel, skip: 'b' }); // ramp down to the slope
  s.quad([-W / 2, 0, .1], [W / 2, 0, .1], [W / 2, H, .1], [-W / 2, H, .1], { cell: C.wall });
  for (const x of [-2.2, -.9]) { s.quad([x - .55, .04, .16], [x + .55, .04, .16], [x + .55, 2.24, .16], [x - .55, 2.24, .16], { cell: C.door }); s.box(x, 2.3, .14, 1.2, .1, .1, { cell: C.lamp }); }
  s.box(1.75, .04, 1.05, 2.4, 1.02, .55, { cell: C.wall, color: 0x9a7a58, top: C.dark }); s.quad([.6, 1.35, .15], [2.35, 1.35, .15], [2.35, 2.65, .15], [.6, 2.65, .15], { cell: C.price });
  s.quad([2.4, 1.7, .15], [3.15, 1.7, .15], [3.15, 2.45, .15], [2.4, 2.45, .15], { cell: C.t5 }); s.box(1.2, 1.06, 1, .34, .26, .06, { yaw: PI, cell: C.screen });
  for (const x of [-2, 0, 2]) s.quad([x - .5, H - .01, 1.6], [x + .5, H - .01, 1.6], [x + .5, H - .01, 1.2], [x - .5, H - .01, 1.2], { cell: C.lamp, normal: [0, -1, 0] }), s.quad([x - .5, H - .01, 1.2], [x + .5, H - .01, 1.2], [x + .5, H - .01, 1.6], [x - .5, H - .01, 1.6], { cell: C.lamp, normal: [0, -1, 0] });
  for (const x of [-2.9, -.2]) { s.bar([x, .04, 1.9], [x, .98, 1.9], .03, { cell: C.steel }); s.bar([x, .04, 2.05], [x, .07, 2.05], .16, { sides: 10, cell: C.dark }); }
  s.bar([-2.9, .93, 1.9], [-.2, .93, 1.9], .018, { cell: C.post, color: 0xc8281e });
  s.box(W / 2 + 1.05, -.6, d - .1, 1.75, 2.5, .12, { cell: C.dark, skip: 'b' }); s.quad([W / 2 + .23, .95, d - .03], [W / 2 + 1.87, .95, d - .03], [W / 2 + 1.87, 1.78, d - .03], [W / 2 + .23, 1.78, d - .03], { cell: C.light });
  return s.mesh(MAT);
}
/** the hall's floor and the ramp down to the slope, for the registry of traffic-ext/moving-solids.js: [side, ahead] from the wall foot, y 0 on the floor */
export const SLAB = [{ low: -2, top: 0, pts: [[-3.4, 0], [3.4, 0], [3.4, 3.45], [-3.4, 3.45]] }, { low: -3, top: 0, rise: [3.45, 0, 5.4, -1.1], pts: [[-3.4, 3.45], [3.4, 3.45], [3.4, 5.4], [-3.4, 5.4]] }];
export const deskSolids = (x, y, z, yaw) => { const c = cos(yaw), s = sin(yaw), b = (u, v, w, d, h) => ({ x: x + u * c + v * s, z: z - u * s + v * c, w, d, yaw, y0: y - 1.2, y1: y + h }); return [b(-3.2, 1.3, .2, 2.6, 3.3), b(3.2, 1.3, .2, 2.6, 3.3), b(1.75, 1.05, 2.4, .6, 1.1), b(4.25, 2.5, 1.75, .3, 1.9)]; };

/** ceiling film and doors of the cab. The film is a picture that repeats at half its size, so that turning up its scale flies upward for ever. */
export function film(T) {
  const S = 256, e = document.createElement('canvas'); e.width = e.height = S; const c = e.getContext('2d'), m = S / 2; c.fillStyle = '#8a94a0'; c.fillRect(0, 0, S, S); c.translate(m, m);
  const R = rnd(77), dots = Array.from({ length: 46 }, () => [R() * 7, R(), R()]);
  for (let o = 1; o > -7; o--) { const k = 2 ** o, r = m * k; // each octave paints a ring, the smaller ones on top
    const g = c.createRadialGradient(0, 0, r * .5, 0, 0, r); g.addColorStop(0, '#d6ecff'); g.addColorStop(.35, '#7fb6ee'); g.addColorStop(1, '#d6ecff'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    for (const [a, q, z] of dots) { const d = r * (.52 + .44 * q), y = r * .075 * (.4 + z); c.fillStyle = z > .55 ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.34)'; c.beginPath(); if (z > .55) c.arc(cos(a) * d, sin(a) * d, y * .16, 0, 7); else c.ellipse(cos(a) * d, sin(a) * d, y * 1.7, y * .55, a, 0, 7); c.fill(); } }
  c.fillStyle = '#fff'; c.fillRect(-1, -1, 2, 2);
  const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; map.center.set(.5, .5);
  const g = new T.BufferGeometry(), p = [], u = [], k = [], ix = [], P = (r, w, y) => { const a = at(LIFT, r), t = at(LIFT + 90, w); return [a[0] + t[0], y, a[2] + t[2]]; };
  const quad = (v, uv, col) => { const n = p.length / 3; v.forEach((q, i) => { p.push(...q); u.push(...uv[i]); k.push(...col); }); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }, one = [[.5, .5], [.5, .5], [.5, .5], [.5, .5]];
  quad([P(5.4, -.95, 2.46), P(5.4, .95, 2.46), P(3.35, .95, 2.46), P(3.35, -.95, 2.46)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
  for (const [a, b] of [[-.56, -.004], [.004, .56]]) for (const f of [0, 1]) { const r = f ? 5.53 : 5.5, y0 = .01, y1 = 2.17, A = f ? a : b, B = f ? b : a; quad([P(r, A, y0), P(r, B, y0), P(r, B, y1), P(r, A, y1)].map(q => q), one, f ? [.34, .36, .38] : [.4, .42, .45]); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(k), 3)); g.setIndex(ix); g.computeBoundingSphere();
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, fog: false, side: T.DoubleSide })), base = Float32Array.from(p), t = at(LIFT + 90, 1), side = i => base[i * 3] * t[0] + base[i * 3 + 2] * t[2]; mesh.matrixAutoUpdate = false; let was = 0;
  return { mesh, /** 0 shut, 1 open */ doors(o) { if (o === was) return; was = o; const q = g.attributes.position; for (let i = 4; i < 20; i++) { const w = side(i), d = max(-.6, min(.6, w + (i < 12 ? -1 : 1) * .56 * o)) - w; /* the leaves end behind the frame */ q.setX(i, base[i * 3] + t[0] * d); q.setZ(i, base[i * 3 + 2] + t[2] * d); } q.needsUpdate = true; },
    /** how high the film has flown, in octaves, and how near space it is (0 to 1) */ fly(o, high) { const f = ((o % 1) + 1) % 1; map.repeat.setScalar(.5 * 2 ** -f); mesh.material.color.setRGB(1 - .72 * high, 1 - .68 * high, 1 - .38 * high); },
    dispose() { mesh.removeFromParent(); g.dispose(); map.dispose(); mesh.material.dispose(); } };
}

/** the coloured light on the outside, a thin skin that only adds light: visible from across the city. Origin: foot of the tower's axis */
export function wash(T) {
  const p = [], k = [], ix = [], n = 24, ring = (r, y, v) => { const a = p.length / 3; for (let i = 0; i <= n; i++) { const w = i * 2 * PI / n, lamp = .72 + .28 * cos(w * 6); p.push(sin(w) * r, y, -cos(w) * r); k.push(v * lamp, v * lamp, v * lamp); } return a; };
  const band = rows => { let a = -1; for (const r of rows) { const b = ring(...r); if (a >= 0) for (let i = 0; i < n; i++) ix.push(a + i, b + i + 1, a + i + 1, a + i, b + i, b + i + 1); a = b; } };
  band([[5.95, 16, 0], [5.85, 21, .85], [5.7, 28, .62], [5.5, 40, .36], [5.5, 60, .2], [5.5, 80, .26], [5.5, 94, .5], [5.5, 100, .8]]);                                           // shaft, lit from the foot and from under the head
  band([[5.6, 101, .9], [7.7, 105.7, 1], [9.95, 108.3, .95], [12.9, 110.2, .8]]); for (const [r, a, b] of [[13.55, 110.4, 111.5], [14, 114.8, 115.9], [14, 119.2, 120.3], [14.45, 123.6, 124.7], [11.1, 128.9, 130], [11.3, 133.1, 134.2]]) band([[r, a, .85], [r, b, .6]]);
  band([[3.6, 141, .5], [3.2, 155, .4], [2.9, 178, .3], [2, 203, .2], [1.6, 219, .1]]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(k), 3)); g.setIndex(ix); g.computeBoundingSphere();
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; return m;
}
