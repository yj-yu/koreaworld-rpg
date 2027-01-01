import { at, cell, cover, pitch, width, height, position, release, ticks } from './snow-alley.js';
import { square } from './snow-sweep.js';

export const w = 576, h = 478;
const side = 60, x0 = 18, z0 = 46;
const colours = ['#046789', '#b44430', '#7955a2', '#356345'];
const screen = p => [x0 + side / 2 + p.x * side / pitch, z0 + side / 2 + p.z * side / pitch];

export function pick(x, y) {
  const i = Math.floor((x - x0) / side), j = Math.floor((y - z0) / side);
  return i >= 0 && i < width && j >= 0 && j < height ? j * width + i : -1;
}

function pen(c) {
  function box(x, y, a, b, r, colour) {
    c.fillStyle = colour;
    if (!r || !c.roundRect) return c.fillRect(x, y, a, b);
    c.beginPath();
    c.roundRect(x, y, a, b, r);
    c.fill();
  }
  function oval(x, y, rx, ry, colour) {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function text(x, y, value, colour, size = 16) {
    c.fillStyle = colour;
    c.font = 'bold ' + size + 'px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(String(value), x, y);
  }
  function line(x, y, a, b, colour, stroke) {
    c.strokeStyle = colour;
    c.lineWidth = stroke;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  return { box, oval, text, line };
}

function car(c, x, y, body) {
  const { box, oval } = pen(c);
  oval(x + 34, y + 12, 59, 22, '#425a7b42');
  for (const a of [x - 12, x + 58]) {
    box(a, y - 23, 15, 48, 4, '#253342');
  }
  box(x - 24, y - 23, 108, 45, 12, body);
  box(x - 21, y - 26, 102, 41, 10, '#e1ecf5');
  box(x - 2, y - 24, 64, 36, 8, '#3f5d70');
  box(x + 5, y - 25, 42, 36, 8, body);
  box(x + 6, y - 28, 40, 32, 7, '#fcffff');
  for (const a of [-15, 7]) {
    box(x + 78, y + a, 6, 8, 3, '#ffe09a');
    box(x - 24, y + a, 5, 9, 2, '#d85036');
  }
  for (let i = 0; i < 6; i++) oval(x + 4 + i * 8, y - 8 + i % 2 * 4, 5, 5, '#fff');
}

export function winterLayer(doc, map) {
  const layer = doc.createElement('canvas');
  layer.width = w * 2;
  layer.height = h * 2;
  const c = layer.getContext('2d');
  c.scale(2, 2);
  const { box, line, oval } = pen(c);
  box(0, 0, w, h, 0, '#334860');
  for (let i = 0; i < 6; i++) {
    const x = i * 96;
    box(x + 1, 0, 94, 47, 3, ['#966056', '#6c8793', '#937666'][i % 3]);
    for (const offset of [16, 60]) {
      box(x + offset, 11, 20, 21, 1, '#483839');
      box(x + offset + 2, 13, 16, 17, 0, i % 4 ? '#ffda89' : '#99c6d4');
      line(x + offset + 10, 13, x + offset + 10, 31, '#594246', 2);
      line(x + offset, 20, x + offset + 20, 20, '#594246', 2);
      box(x + offset - 2, 29, 24, 5, 2, '#effaff');
    }
    box(x - 2, -2, 100, 10, 4, '#ffffff');
    for (let n = 0; n < 7; n++) oval(x + n * 15, 41, 11, 5 + n % 3, '#dbe7f7');
  }
  const ice = c.createLinearGradient(0, z0, w, h);
  ice.addColorStop(0, '#e8f5fc');
  ice.addColorStop(.55, '#c8deef');
  ice.addColorStop(1, '#edf8fc');
  box(x0, z0, width * side, height * side, 7, ice);
  box(x0, z0 + 3 * side, width * side, side, 0, '#accbdc');
  for (const off of [5, 52]) {
    for (let i = x0; i < w - x0; i += 21) box(i, z0 + 3 * side + off, 14, 3, 1, '#e3f5fb');
  }
  for (let i = 0; i < 310; i++) {
    const x = x0 + (i * 341 % 539), y = z0 + (i * 207 % 419);
    oval(x, y, 1 + i % 3, 1.1, i % 3 ? '#ffffffac' : '#8bacc14d');
  }
  for (let i = 0; i < width * height; i++) {
    const [x, y] = screen(at(i));
    if (!cover(map, i)) oval(x, y, 2, 2, '#7ca4ba89');
  }
  map.cars.forEach((n, i) => car(c, ...screen(at(n)), ['#b94d48', '#497783', '#77649d', '#35516f'][i]));
  for (const i of map.banks) {
    const [x, y] = screen(at(i));
    oval(x + 4, y + 7, 26, 15, '#89a8bb');
    oval(x, y, 25, 18, '#e5f0ff');
    oval(x - 2, y - 9, 19, 14, '#fff');
  }
  return layer;
}

function child(c, p, time, sweep) {
  const { oval, line, box, text } = pen(c);
  const [x, y] = screen(p);
  const colour = colours[sweep ? p.id : p.side];
  const leg = p.route?.length || sweep ? Math.sin(time * 12 + p.id) * 4 : 0;
  oval(x + 2, y + 6, 16, 6, '#45648552');
  if (p.shield) oval(x, y, 18, 8, '#ffffffc0');
  for (const s of [-1, 1]) {
    box(x + s * 6 - 4, y - 6 + s * leg, 8, 12, 4, '#313a51');
    line(x, y - 14, x + s * 12, y - 8 - s * leg, colour, 8);
  }
  box(x - 10, y - 20, 20, 20, 6, colour);
  const offset = p.pack ? 6 : 0;
  oval(x, y - 26 + offset, 11, 12, '#f3bc94');
  for (const s of [-1, 1]) oval(x + s * 4, y - 24 + offset, 1.5, 1.8, '#463335');
  box(x - 13, y - 41 + offset, 26, 14, 7, colour);
  box(x - 13, y - 32 + offset, 26, 5, 2, p.id === 0 ? '#ffcf52' : '#faf8eb');
  oval(x, y - 42 + offset, 5, 5, '#fff');
  text(x, y - 4, p.id + 1, '#fff', 14);
  if (p.ready) oval(x + 13, y - 12, 6, 6, '#fff');
  if (sweep) {
    line(x + 8, y - 18, x + 14, y + 3, '#7b4826', 3);
    box(x + 6, y, 17, 8, 2, colour);
  }
}

function snowman(c, man) {
  const [x, y] = screen(at(square));
  const { oval, line, box } = pen(c);
  const body = 44 * man.r1, head = 44 * man.r2;
  const top = y - body * 1.85 - head;
  oval(x, y, body + 8, 8, '#56688466');
  for (const s of [-1, 1]) line(x, y - body, x + s * (body + 14), y - body - 11, '#79482f', 3);
  oval(x, y - body, body, body, '#fcffff');
  oval(x, top, head, head, '#fff');
  box(x - head, top + head - 4, head * 2, 7, 3, '#c95147');
  for (const s of [-1, 1]) oval(x + s * 6, top - 2, 2, 2, '#263446');
  line(x, top + 4, x + 10, top + 3, '#e97323', 4);
}

export function paintWinter(canvas, layer, s, ui) {
  const c = canvas.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.drawImage(layer, 0, 0, w, h);
  const { box, oval, text, line } = pen(c);
  const time = s.frame / ticks;
  if (ui.board) {
    const { board, work, frame, man } = ui;
    if (man) {
      snowman(c, man);
      s.kids.forEach((p, i) => child(c, { id: i, ...at([29, 30, 32, 33][i]) }, 0, true));
      return;
    }
    work.routes.forEach((path, i) => {
      if (!path.stops.length) return;
      const xy = path.cells.map(j => screen(at(j)));
      for (let j = 1; j < xy.length; j++) line(...xy[j - 1], ...xy[j], colours[i] + '88', 3);
    });
    board.piles.forEach((n, j) => {
      if (frame.cleaned.has(j)) return;
      const [x, y] = screen(at(n));
      const owner = work.routes.findIndex(r => r.stops.includes(j));
      oval(x, y, 20, 15, '#fff');
      oval(x, y - 5, 17, 17, owner < 0 ? '#34495f' : colours[owner]);
      text(x, y + 1, 'ABCDEFGH'[j], '#fff', 18);
    });
    frame.people.forEach(p => child(c, p, ui.step, true));
    return;
  }
  const player = s.kids[0];
  if (s.visitor) {
    const [x, y] = screen(s.visitor);
    oval(x, y + 3, 15, 7, '#54647588');
    box(x - 11, y - 30, 22, 30, 5, '#776453');
    oval(x, y - 38, 11, 11, '#efc9a7');
    box(x - 12, y - 51, 24, 10, 4, '#fff');
    line(x + 12, y - 18, x + 15, y + 2, '#60546b', 3);
    text(x - 21, y - 22, '!', '#872829', 26);
  }
  for (const i of player.route) oval(...screen(at(i)), 4, 4, '#235574');
  if (ui.target >= 0) {
    const [x, y] = screen(at(ui.target));
    box(x - 25, y - 25, 50, 50, 7, '#ffd04659');
    if (player.ready) {
      const b = release(player, at(ui.target), ui.high);
      for (let n = 1; n <= 14; n++) {
        const pos = position(b, b.v.T * n / 14), [a, d] = screen(pos);
        oval(a, d - pos.y * 23, 2.5, 2.5, '#365676');
      }
    }
  }
  for (const p of s.kids) child(c, p, time, false);
  for (const b of s.shots) {
    const [x, y] = screen(b);
    oval(x, y, 5, 3, '#385d8166');
    oval(x, y - b.y * 23, 7, 7, '#8fa9cc');
    oval(x, y - b.y * 23 - 1, 6, 6, '#fff');
  }
  for (const p of s.sprays) {
    const t = (s.frame - p.born) / 14, [x, y] = screen(p);
    for (let i = 0; i < 10; i++) oval(x + Math.sin(i * 7) * t * 25,
      y - p.y * 23 + Math.cos(i * 7) * t * 25, 4 - 3 * t, 4 - 3 * t, '#fff');
  }
  for (let i = 0; i < 54; i++) oval((111 * i + 12 * time) % w, (217 * i + (22 + i % 7) * time) % h, 1.6, 1.6, '#fff');
}
