import { stairs, rise } from './plan.js';
import { atlas } from '../labels.js';
import { dice } from '../forms.js';

const names = ['Path to History', 'Prehistory and Ancient History', 'Medieval and Early Modern History',
  'Calligraphy and Painting', 'Donated Works', 'Room of Quiet Contemplation', 'Sculpture and Crafts', 'World Art'];
const floor = [1, 1, 1, 2, 2, 2, 3, 3];
const font = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// Original ink studies for the display of scrolls. Not scans of the collection.
function landscape(g, seed) {
  g.fillStyle = '#e4d9b8';
  g.fillRect(0, 0, 240, 336);
  for (let row = 0; row < 4; row++) {
    const y = 145 + row * 42;
    for (let i = 0; i < 240; i++) {
      const z = y - 86 * Math.pow((1 + Math.sin(i * .037 + seed + row)) * .5, 2) - 27 * Math.sin(i * .13 + row) - dice(i, row) * 14;
      g.fillStyle = 'rgba(28,40,39,' + (.12 + row * .07) + ')';
      g.fillRect(i, z, 1, (y - z + 24) * .91);
      if (i % 17 === 1) g.fillRect(i, z - 6, 3, 15);
    }
  }
  g.fillStyle = '#a64228';
  g.fillRect(21, 292, 13, 13);
}

export function labels(T, m, P) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), cell = [];
  const w = canvas.width = 1536, h = canvas.height = 1024;
  const paint = (x, y, dx, dy, fn) => {
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, dx, dy); g.clip();
    g.fillStyle = '#232528'; g.fillRect(0, 0, dx, dy);
    fn(); g.restore();
    return cell.push([(x + 1) / w, 1 - (y + dy - 1) / h, (x + dx - 1) / w, 1 - (y + 1) / h]) - 1;
  };
  const line = (msg, x, y, size, ink, limit, weight = 500) => {
    g.font = weight + ' ' + size + 'px ' + font;
    const scale = Math.min(1, limit / Math.max(1, g.measureText(msg).width));
    g.font = weight + ' ' + Math.floor(size * scale) + 'px ' + font;
    g.fillStyle = ink; g.fillText(msg, x, y);
  };
  const cream = '#f4f1e6', brass = '#dabb82';
  m.halls.forEach((q, i) => paint(i % 3 * 512, Math.floor(i / 3) * 128, 512, 128, () => {
    line(floor[i] + 'F', 21, 84, 48, brass, 82, 700);
    line(q.ko, 112, 62, 41, cream, 388, 600);
    line(names[i], 112, 101, 21, '#cccac4', 382);
  }));
  const exit = paint(1024, 256, 512, 128, () => {
    line('나가는 곳     Exit', 77, 82, 42, cream, 365);
  });
  const board = paint(0, 384, 768, 512, () => {
    line(m.ko, 30, 68, 43, cream, 670, 600);
    line('National Museum of Korea', 31, 110, 27, brass, 700);
    for (const n of [3, 2, 1]) {
      const y = 154 + (3 - n) * 114;
      line(n + 'F', 36, y + 58, 42, brass, 82);
      line(m.halls.filter((_, i) => floor[i] === n).map(o => o.ko).join('   /   '), 125, y + 52, 32, cream, 613);
      g.fillStyle = '#887957'; g.fillRect(32, y, 698, 2);
    }
  });
  const info = paint(768, 384, 512, 128, () => line('안내   Information', 39, 80, 43, cream, 435));
  const art = [0, 1, 2].map(i => paint(768 + 256 * i, 534, 240, 336, () => landscape(g, i + 1)));
  const pagoda = paint(0, 896, 512, 128, () => {
    line('경천사 십층석탑', 25, 59, 37, cream, 450);
    line('Gyeongcheonsa Pagoda     1348', 26, 102, 23, brass, 457);
  });
  const up = paint(512, 896, 512, 128, () => line('↑   2층   Galleries', 32, 85, 47, cream, 448));
  const up3 = paint(1024, 896, 512, 128, () => line('↑   3층   Galleries', 32, 85, 47, cream, 448));
  return atlas(T, { canvas, cell }, put => {
    const sign = (id, x, y, z, width, yaw = 0) => put(id, x, y, z, width, width / 4, yaw, 0, .91);
    for (const s of P.signs) sign(s.id, s.x, s.y, s.z, 4.38, -s.side * Math.PI / 2);
    P.panels.forEach((p, i) => sign(i, p.x, p.y + 1.35, p.z, 2.6, p.yaw));
    put(board, P.board.x, .3, P.board.z + .19, 3.14, 2.09, 0, 0, 1);
    sign(info, P.desk.x, .25, P.desk.z + .684, 2.38);
    sign(exit, 0, 3.575, -1.21, 1.96, Math.PI);
    sign(pagoda, 0, .018, -99.33, 1.07);
    for (const side of [-1, 1]) {
      for (const s of stairs) sign(s.level ? up3 : up, 12 * side, s.level * rise + 3.84, -s.start + .61, 2.6);
    }
    for (const c of P.cases) if (c.level === 1 && c.side < 0) {
      for (let i = 0; i < 2; i++) put(art[(c.k + i) % 3], c.x - .33, c.y + .95, c.z + .73 - i * 1.46, .94, 1.316, Math.PI/2, 0, .77);
    }
  });
}
