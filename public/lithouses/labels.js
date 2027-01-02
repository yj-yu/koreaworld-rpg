// What is written in a literature house (public/walkin/sheet.js): the board of the writer, a panel for every year of the life, the hours, covers and plates of the
// books, a plate for the scene and for the writer's room. No portrait stands anywhere: names and dates only.
import { clock } from '../walkin/hours.js';
import { FONT, createSheet } from '../walkin/sheet.js';
import { STAND } from './plan.js';
import { restLines } from './text.js';
const { cos, sin } = Math;
const YEAR = [256, 192], COVER = [96, 136], INK = '#2b2723', PALE = '#efe9dc', RED = '#8f3b2c';
const COVERS = { cloth: ['#4f5f58', '#efe6cf'], paper: ['#d9ccac', '#3a2f26'], thread: ['#b08a4e', '#2b2118'], set: ['#6d3a30', '#efe2c4'] };
export const LEAN = .42;                       // how far a book leans back on its stand
export const bookSize = q => (q.bind === 'thread' ? [.2, .3] : [.15, .212]);

/** wide: metres of one panel of the life */
export const panels = P => { const n = P.count, length = P.life.z0 - P.life.z1, gap = .08; return { wide: Math.min(.95, (length - gap * (n - 1)) / n), gap, length }; };

export function createLabels(THREE, h, P) {
  const S = createSheet(1024), { g, write, wrap } = S;
  const text = (t, x, y, px, colour, wide, step, most, weight = 400) => { g.font = `${weight} ${px}px ${FONT}`; const rows = wrap(t, wide).slice(0, most); rows.forEach((q, i) => write(q, x, y + i * step, px, colour, weight)); return y + rows.length * step; };
  const years = h.life.map(([year, t], i) => S.cell(i % 4 * YEAR[0], Math.floor(i / 4) * YEAR[1], ...YEAR, PALE, w => {
    write(String(year), 16, 52, 40, RED, 700); g.fillStyle = RED; g.fillRect(16, 66, w - 32, 2);
    text(t, 16, 96, 20, INK, w - 30, 27, 4, 500);
  }));
  const { ko, from, to } = h.writer, top = YEAR[1] * 3;
  const title = S.cell(0, top, 384, 224, '#33403b', w => {
    write(ko, 26, 86, 52, '#f3ecdb', 700); write(from ? `${from} ~ ${to}` : '소설가', 28, 128, 26, '#d9c48f', 500); g.fillStyle = '#d9c48f'; g.fillRect(28, 148, w - 56, 2);
    text(h.ko, 28, 184, 22, '#f3ecdb', w - 50, 26, 2);
  });
  const hours = S.cell(384, top, 384, 224, PALE, w => {
    write('관람 안내', 22, 42, 28, INK, 700); g.fillStyle = INK; g.fillRect(22, 54, w - 44, 2);
    let y = 84;
    for (const [a, b, open, shut] of h.hours) { write(`${h.hours.length > 1 ? `${+a.slice(0, 2)}월~${+b.slice(0, 2)}월  ` : ''}${clock(open)} ~ ${clock(shut)}`, 22, y, 21, INK, 500); y += 29; }
    write(h.fee ? `어른 ${h.fee.toLocaleString('en-US')}원` : '무료', 22, y, 21, RED, 700); y += 28;
    for (const [t] of restLines(h.rest)) y = text(t.slice(3), 22, y, 16, INK, w - 40, 20, 2);
  });
  const plate = (x, y, name, note) => S.cell(x, y, 256, 112, '#ece6d8', w => { const at = text(name, 14, 32, 21, INK, w - 26, 25, 1, 700); text(note, 14, at + 1, 14, '#4c463e', w - 26, 18, 4); });
  const scene = plate(768, top, h.scene.ko, h.scene.text), room = plate(768, top + 112, h.room.ko, h.room.text), low = top + 224;
  const books = h.books.map((q, i) => {
    const [back, ink] = COVERS[q.bind], x = i * COVER[0];
    const cover = S.cell(x, low, ...COVER, back, (w, d) => {
      if (q.bind === 'thread') { g.fillStyle = '#efe3c3'; g.fillRect(8, 8, 22, 96); g.fillStyle = RED; for (let k = 0; k < 5; k++) g.fillRect(w - 12, 12 + k * 26, 12, 2); g.fillRect(w - 13, 0, 1, d); } else { g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(6, 6, w - 12, d - 12); }
      const letters = [...q.ko.replace(/ /g, '')], px = Math.min(q.bind === 'thread' ? 16 : 19, 104 / Math.ceil(letters.length / (letters.length > 7 ? 2 : 1))), half = letters.length > 7 ? Math.ceil(letters.length / 2) : letters.length;
      letters.forEach((c, k) => write(c, (q.bind === 'thread' ? 11 : w / 2 - px / 2 + (letters.length > 7 ? (k < half ? 11 : -11) : 0)), 27 + k % half * px * 1.08, px, q.bind === 'thread' ? INK : ink, 700));
    });
    return { cover, plate: S.cell(288 + i * 244, low, 240, 80, '#ece6d8', w => { const y = text(`『${q.ko}』${q.y ? ` ${q.y}` : ''}`, 10, 24, 18, INK, w - 18, 21, 1, 700); text(q.n, 10, y, 13, '#4c463e', w - 18, 17, 3); }) };
  });
  const line = h.line && S.cell(288, low + 82, 512, 50, '#f4efe2', () => { write(h.line.ko, 18, 33, 24, INK, 500); g.textAlign = 'right'; write(`「${h.line.of}」`, 494, 33, 17, RED, 500); g.textAlign = 'left'; });

  const s = P.side, { wide, gap, length } = panels(P), first = (length - wide * P.count - gap * (P.count - 1)) / 2 + wide / 2;
  years.forEach((id, i) => S.put(id, P.life.x, 1.12, P.life.z0 - first - i * (wide + gap), wide, wide * YEAR[1] / YEAR[0], P.life.yaw, 0, .92));
  S.put(title, 0, 1.55, -5.6 + .19, 1.75, 1.02, 0, 0, 1);
  S.put(hours, P.board.x, 1.05, P.board.z, 1.55, .9, P.board.yaw, 0, 1);
  if (line) S.put(line, s * (6.4 - .19), 2.2, -2.5, 2.4, .235, -s * Math.PI / 2, 0, 1);
  S.put(room, 0, .5, P.room.z + .23, .62, .27, 0, .55, .95);
  S.put(scene, P.scene.x, .46, P.scene.z + P.scene.half + .012, .62, .27, 0, 0, .9);
  P.books.forEach((b, i) => {
    const fx = sin(b.yaw), fz = cos(b.yaw), [w, d] = bookSize(b.q), out = .03 + .0125 * cos(LEAN);
    S.put(books[i].cover, b.x + fx * out, STAND.h + .035 + .0125 * sin(LEAN), b.z + fz * out, w - .004, d - .004, b.yaw, LEAN, .95);
    S.put(books[i].plate, b.x + fx * (STAND.d / 2 + .006), STAND.h - .27, b.z + fz * (STAND.d / 2 + .006), .56, .187, b.yaw, 0, .9);
  });
  return S.mesh(THREE, 'lithouse-labels');
}
