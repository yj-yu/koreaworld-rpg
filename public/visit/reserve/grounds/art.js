// The picture of the training site: signs, windows, doors, flag. Drawn once per visit. Shop names are kinds of shop, no real business or unit is named.
import { CELL, PAGE } from './cells.js';
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const INKS = [['#1f7f46', '#fff'], ['#f2f2ee', '#1c8a4d'], ['#d8472b', '#fff3c9'], ['#2c5fa8', '#fff'], ['#e9eceb', '#1d4b8f'], ['#5b2f86', '#ffe36b'], ['#e8c23a', '#2a2a2a'], ['#33464f', '#fff'], ['#e6e7e2', '#24543b']];

export function paint(THREE, plan) {
  const cv = document.createElement('canvas'); [cv.width, cv.height] = PAGE; const g = cv.getContext('2d');
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  g.fillStyle = '#888'; g.fillRect(0, 0, ...PAGE); g.textAlign = 'center'; g.textBaseline = 'middle';
  const board = (cell, bg, ink, text, size, mark) => {
    const [x, y, w, h] = CELL[cell], m = mark ? 40 : 0; R(bg, x, y, w, h); R('rgba(0,0,0,.18)', x, y + h - 3, w, 3);
    if (mark) { R(ink, x + 14, y + 14, 36, 36); R(bg, x + 20, y + 28, 24, 8); R(bg, x + 28, y + 20, 8, 24); }
    g.fillStyle = ink; do g.font = `800 ${size}px ${FONT}`; while (g.measureText(text).width > w - 24 - m && --size > 12); g.fillText(text, x + (w + m) / 2, y + h / 2 + 2);
  };
  plan.houses.forEach(q => board('sign' + q.ink, ...INKS[q.ink % INKS.length], q.name, 42, q.name === '약국'));
  board('town', '#2f4236', '#f3f3ea', '시가지 전투 교장', 44); board('site', '#34463b', '#f3f3ea', plan.name, 42);
  for (const h of plan.halls) board(h.id, '#34463b', '#f3f3ea', h.name, 38); board('cpr', '#34463b', '#f3f3ea', '심폐소생술 교육장', 38);
  const pane = (x, y, w, h) => { const q = g.createLinearGradient(x, y, x + w * .5, y + h); q.addColorStop(0, '#6d8290'); q.addColorStop(.5, '#3d4d58'); q.addColorStop(1, '#2a353d'); g.fillStyle = q; g.fillRect(x, y, w, h); R('rgba(220,230,235,.12)', x, y, w, h * .25); };
  for (const [cell, frame] of [['slider', '#eceeed'], ['pane', '#dfe1df']]) { const [x, y, w, h] = CELL[cell]; R(frame, x, y, w, h); const m = w / 2; pane(x + 4, y + 4, m - 6, h - 8); pane(x + m + 2, y + 4, m - 6, h - 8); }
  { const [x, y, w, h] = CELL.glass; R('#4a5157', x, y, w, h); for (let i = 0; i < 4; i++) pane(x + 4 + i * 37, y + 24, 34, h - 28); pane(x + 4, y + 4, w - 8, 16); for (const e of [-7, 4]) R('#d5d8da', x + w / 2 + e, y + 66, 3, 28); }
  { const [x, y, w, h] = CELL.shut; R('#5a6468', x, y, w, h); for (const e of [0, 1]) { R('#717c80', x + 5 + e * 74, y + 6, 70, h - 8); R('#667074', x + 13 + e * 74, y + 18, 54, 42); R('#667074', x + 13 + e * 74, y + 70, 54, 46); } R('#c9cdcf', x + 68, y + 66, 5, 16); R('#c9cdcf', x + 82, y + 66, 5, 16); }
  { // Taegukgi, 3 : 2
    const [x, y, w, h] = CELL.flag, a = h / 4, X = x + w / 2, Y = y + h / 2, red = '#c8202e', blue = '#12419a'; R('#fbfbf9', x, y, w, h); g.save(); g.translate(X, Y); g.rotate(Math.atan2(2, 3));
    const disc = (c, u, r, from, to) => { g.fillStyle = c; g.beginPath(); g.arc(u, 0, r, from, to); g.fill(); };
    disc(red, 0, a, Math.PI, 0); disc(blue, 0, a, 0, Math.PI); disc(red, -a / 2, a / 2, 0, 7); disc(blue, a / 2, a / 2, 0, 7); g.restore();
    for (const [sx, sy, gaps] of [[-1, -1, 0], [1, 1, 7], [1, -1, 2], [-1, 1, 5]]) { g.save(); g.translate(X + sx * h * .485, Y + sy * h * .325); g.rotate((sx * sy > 0 ? -1 : 1) * Math.atan2(3, 2)); for (let i = 0; i < 3; i++) { R('#1a1a1a', -8, -6 + i * 4.4, 16, 3); if (gaps >> i & 1) R('#fbfbf9', -1, -6 + i * 4.4, 2, 3); } g.restore(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
