// Pictures of the Seongsu pop-ups on one sheet each: bricks, raw concrete, wrapped fronts, signs, a mural, what is seen behind the windows.
// Everything is drawn here. All names (내음공작소, 쌀잠상회, 느린창고) and pictures are made up.
import { sheet } from './shapes.js';
const { sin } = Math;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const FONT = "'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif";
export const PERSIMMON = '#b9562f', RICE = '#ddd3bd', SAGE = '#6f7d63', INK = '#2a2521';

// ---- surfaces, drawn into a cell of w by h
export function brick(g, w, h, seed = 3) { // 3 m by 3 m, 15 bricks by 45 courses: the joints meet again at the edges
  const R = rng(seed), n = 15, m = 45, bw = w / n, bh = h / m; g.fillStyle = '#a79c8e'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < m; j++) for (let i = -1; i < n; i++) {
    const o = j & 1 ? .5 : 0, q = R(), t = 128 + R() * 44 | 0, k = q > .9 ? .62 : q < .07 ? 1.16 : 1, id = i < 0 ? 1 : 0;
    g.fillStyle = `rgb(${t * k | 0},${t * k * .60 | 0},${t * k * .485 | 0})`; if (id && !o) continue;
    g.fillRect((i + o) * bw + .8, j * bh + .8, bw - 1.6, bh - 1.7);
    if (R() < .3) { g.fillStyle = `rgba(${R() < .5 ? '40,24,18' : '225,200,180'},${.08 + R() * .12})`; g.fillRect((i + o) * bw + 1 + R() * bw * .5, j * bh + 1, bw * .4, bh - 2); }
  }
}
export function concrete(g, w, h, seed = 5, panels = true) {
  const R = rng(seed); g.fillStyle = '#a5a29b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const r = 6 + R() * w * .16, x = R() * w, y = R() * h, q = g.createRadialGradient(x, y, 0, x, y, r), c = R() < .5 ? '80,78,74' : '196,193,186'; q.addColorStop(0, `rgba(${c},.10)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .6 ? '60,58,55' : '215,212,205'},${R() * .3})`; g.fillRect(R() * w, R() * h, 1, 1); }
  if (!panels) return; g.strokeStyle = 'rgba(70,68,64,.55)'; g.lineWidth = 1.2; g.strokeRect(0, 0, w, h);
  for (const x of [.2, .8]) for (const y of [.2, .8]) { g.fillStyle = '#5d5b57'; g.beginPath(); g.arc(x * w, y * h, w * .013, 0, 7); g.fill(); }
}
export function wood(g, w, h, seed = 9, base = [138, 100, 66]) {
  const R = rng(seed), n = 6; for (let i = 0; i < n; i++) {
    const k = .82 + R() * .3; g.fillStyle = `rgb(${base.map(v => v * k | 0)})`; g.fillRect(0, i * h / n, w, h / n); g.strokeStyle = 'rgba(50,30,15,.18)'; g.lineWidth = 1;
    for (let j = 0; j < 7; j++) { const y = (i + R()) * h / n; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + R() * 5 - 2.5, w * .6, y + R() * 5 - 2.5, w, y); g.stroke(); } g.fillStyle = 'rgba(25,14,6,.6)'; g.fillRect(0, i * h / n, w, 1.4);
  }
}
export function words(g, t, x, y, px, color, { w = 800, align = 'center', max, ls } = {}) { g.font = `${w} ${px}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; if (ls != null && 'letterSpacing' in g) g.letterSpacing = ls + 'px'; g.fillText(t, x, y, max); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
function board(g, w, h, bg, t, ink, sub, k = .5) { g.fillStyle = bg; g.fillRect(0, 0, w, h); words(g, t, w / 2, sub ? h * .4 : h * .53, h * k, ink, { max: w * .9 }); if (sub) words(g, sub, w / 2, h * .78, h * .2, ink, { w: 600, max: w * .9 }); }
// A room behind a big steel window: shelves, plants, bare lamps, people as dark shapes
function room(g, w, h, seed, warm) {
  const R = rng(seed), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, warm ? '#6b5034' : '#4c5250'); q.addColorStop(.6, warm ? '#a37a4c' : '#7d8783'); q.addColorStop(1, warm ? '#4a3524' : '#3a403e'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(30,22,16,.7)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, h * (.1 + i * .05)); g.lineTo(w, h * (.05 + i * .06)); g.stroke(); }
  for (let j = 0; j < 3; j++) { const y = h * (.42 + j * .13); g.fillStyle = 'rgba(40,28,18,.8)'; g.fillRect(w * .05, y, w * .42, 3); for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${20 + R() * 60},${20 + R() * 25}%,${35 + R() * 35}%)`; const b = h * (.03 + R() * .06); g.fillRect(w * (.06 + i * .045), y - b, w * .03, b); } }
  for (let i = 0; i < 3; i++) { const x = w * (.56 + i * .15), k = h * (.36 + R() * .05); g.fillStyle = ['#241d18', '#37302b', '#2c3438'][i]; g.beginPath(); g.ellipse(x, h * .52 + 4, k * .06, k * .085, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, h * .52 + k * .40, k * .13, k * .33, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 5; i++) { const x = w * (.1 + i * .2), y = h * (.2 + (i & 1) * .07), l = g.createRadialGradient(x, y, 0, x, y, w * .13); l.addColorStop(0, 'rgba(255,240,200,1)'); l.addColorStop(.12, 'rgba(255,215,150,.9)'); l.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = l; g.fillRect(x - w * .13, y - w * .13, w * .26, w * .26); g.strokeStyle = '#1c1613'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 3); g.stroke(); }
}
// A bottle, a squeeze bulb and rising scent as flat shapes
function plume(g, x, y, s, c) { g.strokeStyle = c; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { g.lineWidth = s * (.10 - k * .015); g.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, px = x + s * (k * .34 - .5) + sin(t * 7 + k * 1.3) * s * .16 * (.4 + t), py = y - t * s * 1.9; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } }
function grain(g, x, y, r, a, c) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r, r * .42, 0, 0, 7); g.fill(); g.restore(); }

// The hand of a shoemaker with last, thread and awl: flat fields of muted colour with a drawn line
function mural(g, w, h) {
  g.fillStyle = '#d2c4a8'; g.fillRect(0, 0, w, h); const P = (c, a) => { g.fillStyle = c; g.beginPath(); a.forEach(([x, y], i) => i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)); g.fill(); };
  P('#3f5a5c', [[0, .55], [.4, .38], [1, .62], [1, 1], [0, 1]]); P('#b0643f', [[.55, 0], [1, 0], [1, .42], [.72, .5]]); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(w * .24, h * .22, w * .13, 0, 7); g.fill();
  g.lineJoin = g.lineCap = 'round'; // last of a shoe
  const shoe = () => { g.beginPath(); g.moveTo(w * .22, h * .74); g.bezierCurveTo(w * .20, h * .60, w * .26, h * .46, w * .36, h * .44); g.bezierCurveTo(w * .47, h * .43, w * .46, h * .54, w * .56, h * .58); g.bezierCurveTo(w * .72, h * .63, w * .86, h * .62, w * .87, h * .74); g.closePath(); };
  g.fillStyle = '#7a4a2c'; shoe(); g.fill(); g.fillStyle = '#2b211b'; g.fillRect(w * .215, h * .74, w * .66, h * .028); g.fillRect(w * .215, h * .765, w * .16, h * .055);
  g.strokeStyle = '#ecdcb8'; g.lineWidth = w * .006; g.setLineDash([w * .014, w * .012]); g.beginPath(); g.moveTo(w * .25, h * .71); g.bezierCurveTo(w * .5, h * .69, w * .7, h * .71, w * .85, h * .71); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#c98f68'; g.beginPath(); g.moveTo(w, h * .30); g.bezierCurveTo(w * .82, h * .28, w * .70, h * .34, w * .60, h * .46); g.bezierCurveTo(w * .56, h * .52, w * .62, h * .56, w * .67, h * .51); g.lineTo(w * .74, h * .45); g.bezierCurveTo(w * .66, h * .56, w * .70, h * .62, w * .75, h * .56); g.lineTo(w * .82, h * .47); g.bezierCurveTo(w * .78, h * .58, w * .83, h * .61, w * .87, h * .55); g.lineTo(w, h * .47); g.fill(); g.strokeStyle = '#5d3a28'; g.lineWidth = w * .007; g.stroke();
  g.strokeStyle = '#f0e6cf'; g.lineWidth = w * .006; g.beginPath(); g.moveTo(w * .61, h * .50); g.bezierCurveTo(w * .5, h * .2, w * .4, h * .5, w * .24, h * .28); g.stroke();
  for (const [x, c] of [[.10, '#a8432f'], [.30, '#476a4e'], [.50, '#d9a441']]) { g.fillStyle = '#e6d9bb'; g.fillRect(w * x, h * .87, w * .13, h * .02); g.fillRect(w * x, h * .98, w * .13, h * .02); g.fillStyle = c; g.fillRect(w * (x + .015), h * .89, w * .10, h * .09); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w * (x + .015), h * (.895 + i * .012)); g.lineTo(w * (x + .115), h * (.89 + i * .012)); g.stroke(); } }
  const R = rng(8); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${R() < .5 ? '40,30,24' : '240,230,210'},${R() * .12})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
}
const faded = (g, w, h, t) => { brick(g, w, h, 12); g.globalAlpha = .62; words(g, t, w / 2, h / 2, h * .62, '#e4dccb', { max: w * .94, w: 900 }); g.globalAlpha = 1; const R = rng(2); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(140,76,56,.55)'; g.fillRect(R() * w, R() * h, 2 + R() * 5, 1 + R() * 2); } };

// ---- sheets: name, x, y, w, h, draw(g, w, h). Returns { map, uv: { name: [u0, v0, u1, v1] } }
export function build(THREE, W, H, list) {
  const uv = {}; const map = sheet(THREE, W, H, g => {
    g.fillStyle = '#8a857c'; g.fillRect(0, 0, W, H);
    for (const [n, x, y, w, h, f] of list) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (typeof f === 'string') { g.fillStyle = f; g.fillRect(0, 0, w, h); } else f(g, w, h); g.restore(); uv[n] = [(x + .8) / W, 1 - (y + h - .8) / H, (x + w - .8) / W, 1 - (y + .8) / H]; }
  });
  return { map, uv };
}
const wrapA = (g, w, h) => { // the front of the scent pop-up, 8 m wide
  g.fillStyle = PERSIMMON; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,28,12,.20)'; g.beginPath(); g.arc(w * .82, h * .62, h * .55, 0, 7); g.fill(); plume(g, w * .80, h * .96, h * .46, 'rgba(240,205,170,.55)');
  words(g, '내음', w * .33, h * .40, h * .46, '#f3e7d6', { w: 900 }); words(g, '서울을 맡는 열흘', w * .33, h * .73, h * .085, '#f3e7d6', { w: 700 }); words(g, '내음공작소  성수 창고', w * .33, h * .85, h * .055, '#efd3b8', { w: 600 });
  g.strokeStyle = 'rgba(60,20,8,.25)'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(w * i / 8, 0); g.lineTo(w * i / 8, h); g.stroke(); }
};
const wrapB = (g, w, h) => {
  g.fillStyle = RICE; g.fillRect(0, 0, w, h); const R = rng(4); for (let i = 0; i < 90; i++) grain(g, R() * w, R() * h, h * .03, R() * 3, R() < .5 ? 'rgba(255,252,243,.9)' : 'rgba(178,160,128,.5)');
  g.fillStyle = SAGE; g.beginPath(); g.ellipse(w * .31, h * .46, w * .28, h * .33, 0, 0, 7); g.fill(); words(g, '쌀잠상회', w * .31, h * .42, h * .25, '#f6f0e0', { w: 900 }); words(g, '밥이 되기 전, 쌀도 한숨 잡니다', w * .31, h * .62, h * .075, '#f6f0e0', { w: 600 });
  g.strokeStyle = 'rgba(90,80,60,.22)'; g.lineWidth = 1; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(w * i / 10, 0); g.lineTo(w * i / 10, h); g.stroke(); }
};
const sack = (g, w, h) => { g.fillStyle = '#d8ccb2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,70,.10)'; for (let i = 0; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 3) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  g.fillStyle = SAGE; g.fillRect(w * .10, h * .12, w * .8, h * .045); g.fillRect(w * .10, h * .84, w * .8, h * .045); words(g, '쌀잠', w / 2, h * .44, h * .36, '#51604a', { w: 900 }); words(g, '한숨 잔 쌀 10 kg', w / 2, h * .72, h * .095, '#51604a', { w: 700 }); };
const stand = (bg, ink, t, sub, art) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); art?.(g, w, h); t.forEach((s, i) => words(g, s, w / 2, h * (.14 + i * .12), h * .10, ink, { max: w * .88, w: 900 })); sub.forEach((s, i) => words(g, s, w / 2, h * (.78 + i * .07), h * .045, ink, { max: w * .88, w: 600 })); };
export const outside = THREE => build(THREE, 1024, 1024, [
  ['brick', 0, 0, 512, 512, brick], ['concrete', 512, 0, 256, 256, concrete], ['roomA', 768, 0, 256, 256, (g, w, h) => room(g, w, h, 4, true)], ['roomB', 512, 256, 256, 256, (g, w, h) => room(g, w, h, 11, false)],
  ['mural', 768, 256, 256, 256, mural], ['wrapA', 0, 512, 512, 330, wrapA], ['wrapB', 512, 512, 512, 208, wrapB], ['sack', 512, 720, 256, 176, sack],
  ['cafe', 768, 720, 256, 64, (g, w, h) => board(g, w, h, '#23211f', '느린창고', '#e9dfc9', 'COFFEE  GALLERY')], ['old', 768, 784, 256, 52, (g, w, h) => faded(g, w, h, '성동정밀제화')], ['old2', 768, 836, 256, 52, (g, w, h) => faded(g, w, h, '가죽 부자재 도매')],
  ['in', 768, 888, 128, 48, (g, w, h) => board(g, w, h, PERSIMMON, '입구', '#f6eadb', '', .62)], ['in2', 896, 888, 128, 48, (g, w, h) => board(g, w, h, SAGE, '입구', '#f6f0e0', '', .62)],
  ['standA', 0, 842, 96, 176, stand(PERSIMMON, '#f3e7d6', ['내 서울', '한 병'], ['현장 대기 약 10분', '입장 무료'], (g, w, h) => plume(g, w / 2, h * .74, h * .17, 'rgba(240,205,170,.6)'))],
  ['standB', 96, 842, 96, 176, stand(RICE, '#4f5c47', ['도장 셋', '선물 하나'], ['현장 대기 약 5분', '입장 무료'], (g, w, h) => { for (let i = 0; i < 9; i++) grain(g, w * (.2 + i % 3 * .3), h * (.44 + (i / 3 | 0) * .1), h * .05, i, '#fffaf0'); })],
  ['standC', 192, 842, 96, 176, stand('#23211f', '#e9dfc9', ['오늘의', '원두'], ['아메리카노 5,000원', '흑임자라테 6,500원'], (g, w, h) => { g.fillStyle = '#7a4a2c'; g.beginPath(); g.arc(w / 2, h * .54, h * .13, 0, 7); g.fill(); g.fillStyle = '#d9b88c'; g.beginPath(); g.arc(w / 2, h * .54, h * .07, 0, 7); g.fill(); })],
  ['posters', 288, 842, 160, 176, (g, w, h) => { const C = ['#c4b28e', '#3f5a5c', '#a8432f', '#d9a441', '#5d5148', '#8d9a86'], T = ['가죽 공방', '일요 장터', '빈 벽 삽니다', '구두 수선', '밤 산책', '새 창고전']; for (let i = 0; i < 6; i++) { const x = i % 3 * w / 3, y = (i / 3 | 0) * h / 2; g.fillStyle = C[i]; g.fillRect(x + 1, y + 1, w / 3 - 2, h / 2 - 2); g.fillStyle = 'rgba(255,245,225,.35)'; g.beginPath(); i & 1 ? g.arc(x + w / 6, y + h * .3, w * .1, 0, 7) : g.rect(x + w * .07, y + h * .18, w * .19, h * .2); g.fill(); words(g, T[i], x + w / 6, y + h * .085, h * .062, '#f5ecd9', { max: w * .28 }); } }],
  ['screen', 448, 842, 64, 90, (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); words(g, '대기 등록', w / 2, h * .16, h * .11, INK); g.fillStyle = '#c9cfcb'; for (let i = 0; i < 12; i++) g.fillRect(w * (.14 + i % 3 * .26), h * (.34 + (i / 3 | 0) * .14), w * .2, h * .1); }],
  ['warm', 448, 932, 32, 32, '#ffd59a'], ['paper', 480, 932, 32, 32, '#f4e6cc'], ['carton', 448, 964, 64, 54, (g, w, h) => { g.fillStyle = '#a9825a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a77c'; g.fillRect(0, h * .42, w, h * .16); g.fillStyle = '#ece6da'; g.fillRect(w * .55, h * .62, w * .34, h * .26); }],
  ['shutter', 512, 896, 128, 122, (g, w, h) => { for (let y = 0; y < h; y += 7) { g.fillStyle = '#7e827f'; g.fillRect(0, y, w, 5); g.fillStyle = '#565a58'; g.fillRect(0, y + 5, w, 2); } }],
  ['tin', 640, 896, 128, 122, (g, w, h) => { for (let x = 0; x < w; x += 8) { const q = g.createLinearGradient(x, 0, x + 8, 0); q.addColorStop(0, '#6d6f6c'); q.addColorStop(.5, '#a3a5a0'); q.addColorStop(1, '#5e605e'); g.fillStyle = q; g.fillRect(x, 0, 8, h); } const R = rng(6); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,70,40,${R() * .25})`; g.fillRect(R() * w, R() * h, 3, 6 + R() * 22); } }],
  ['wood', 768, 936, 256, 82, wood],
]);
export { room, plume, grain, board };
