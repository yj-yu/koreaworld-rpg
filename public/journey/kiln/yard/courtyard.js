import { size, green, xy, neighbour } from './routes.js';
import { pigments } from '../ornament.js';

const span = 48, margin = 24;
const palettes = [
  ['#39655c', '#91ae84', '#d6cda4', '#99532f', '#d6925d', '#512f2a'],
  ['#795041', '#d59b6a', '#e4c298', '#385264', '#718798', '#2a3542'],
  ['#122134', '#41627c', '#415367', '#522f44', '#935362', '#1c253a'],
];
const centre = cell => xy(cell).map(n => margin + (n + .5) * span);

function circle(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}
function stroke(ctx, color, width, ...points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function label(ctx, x, y, text, size, color) {
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function roof(ctx, x, y, colors, cell) {
  const [, , , body, ridge, dark] = colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#22172259';
  ctx.fillRect(-19, -18, 45, 44);
  ctx.fillStyle = dark;
  ctx.fillRect(-21, -21, 42, 42);
  ctx.fillStyle = body;
  ctx.fillRect(-20, -20, 37, 37);
  if (cell % 3 === 0) ctx.rotate(Math.PI / 2);
  for (let i = -18; i <= 18; i += 6) {
    stroke(ctx, dark, 3, [i, -20], [i + 1, 20]);
    stroke(ctx, ridge, 2, [i - 1, -20], [i, 20]);
  }
  stroke(ctx, dark, 6, [-22, -3], [-15, 0], [15, 0], [22, -3]);
  stroke(ctx, ridge, 3, [-22, -5], [-15, -2], [15, -2], [22, -5]);
  ctx.restore();
}

function ground(canvas, map) {
  const ctx = canvas.getContext('2d');
  const colors = palettes[map.index];
  ctx.scale(2, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 432, 432);
  for (let i = 0; i < size; i++) {
    const at = margin + (i + .5) * span;
    label(ctx, at, 12, 'ABCDEFGH'[i], 15, '#fff0cb');
    label(ctx, 12, at, i + 1, 15, '#fff0cb');
  }
  for (const [id, tile] of map.tiles.entries()) {
    const [x, y] = centre(id);
    if (tile === '#') continue;
    ctx.fillStyle = colors[1];
    ctx.fillRect(x - 23, y - 23, 46, 46);
    ctx.fillStyle = colors[2];
    ctx.fillRect(x - 22, y - 22, 44, 44);
    for (let j = -19; j <= 19; j += 9) {
      const n = (id * 17 + j * j) % 29;
      stroke(ctx, '#24192619', 1, [x + n - 15, y + j], [x + n - 9, y + j - 1]);
    }
    if (tile === 'S') {
      ctx.strokeStyle = colors[0];
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 16, y - 16, 32, 32);
      label(ctx, x, y + 1, 'S', 18, '#fff3cf');
    }
  }
  map.tiles.forEach((tile, cell) => {
    const [x, y] = centre(cell);
    if (tile === '#') roof(ctx, x, y, colors, cell);
    if (map.index !== 2 || tile !== '#') return;
    const glow = ctx.createRadialGradient(x, y + 18, 2, x, y + 18, 42);
    glow.addColorStop(0, '#fdb46297');
    glow.addColorStop(1, '#fdb46200');
    circle(ctx, x, y + 18, 42, glow);
    circle(ctx, x, y + 17, 6, '#b64135');
    circle(ctx, x, y + 17, 4, '#ffda80');
  });
}

function cart(ctx, state, glaze, ghost) {
  const [x, y] = centre(state.cart);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(state.dir * Math.PI / 2);
  if (ghost) {
    ctx.strokeStyle = '#ffe695';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(-19, -19, 38, 38);
    stroke(ctx, '#ffe695', 4, [0, -19], [0, -48]);
  } else {
    for (const side of [-1, 1]) {
      stroke(ctx, '#543021', 5, [side * 11, -8], [side * 9, -48]);
      stroke(ctx, '#e7b664', 2, [side * 11, -8], [side * 9, -48]);
      stroke(ctx, '#202230', 6, [side * 18, -9], [side * 18, 9]);
    }
    stroke(ctx, '#462c21', 6, [-10, -48], [10, -48]);
    stroke(ctx, '#11353e', 9, [-11, -50], [0, -61], [11, -50]);
    stroke(ctx, '#fff6c4', 4, [-11, -50], [0, -61], [11, -50]);
    ctx.fillStyle = '#623d2b';
    ctx.fillRect(-16, -17, 32, 34);
    ctx.fillStyle = '#deb275';
    ctx.fillRect(-14, -15, 28, 30);
    circle(ctx, 0, 0, 13, '#352c27');
    circle(ctx, 0, 0, 12, 'rgb(' + pigments[glaze].base.join(',') + ')');
    circle(ctx, 0, 0, 8, '#ffe297');
    circle(ctx, 0, 0, 6, 'rgb(' + pigments[glaze].ink.join(',') + ')');
    circle(ctx, -5, -7, 2, '#ffffffaf');
  }
  ctx.restore();
}

export function courtyard(canvas, map, glaze) {
  const base = document.createElement('canvas');
  canvas.width = base.width = 864;
  canvas.height = base.height = 864;
  ground(base, map);
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineCap = 'round';
  return (state, ghost, past) => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(base, 0, 0, 432, 432);
    if (past) stroke(ctx, '#1a5167aa', 3, ...past.map(frame => centre(frame.cart)));
    map.tiles.forEach((tile, i) => {
      if (!/^[0-3]$/.test(tile)) return;
      const [x, y] = centre(i);
      const open = green(tile, state.phase);
      ctx.fillStyle = '#192d38';
      ctx.fillRect(x - 22, y - 22, 44, 44);
      const color = open ? '#86eda9' : '#fa9987';
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.strokeRect(x - 19, y - 19, 38, 38);
      label(ctx, x, y, open ? '○' : '×', 28, color);
    });
    map.stops.forEach((cell, i) => {
      const [x, y] = centre(cell);
      const current = i === state.served;
      if (current) {
        ctx.strokeStyle = '#ffce54';
        ctx.lineWidth = 4;
        ctx.strokeRect(x - 21, y - 21, 42, 42);
      }
      circle(ctx, x, y, 16, current ? '#982f23' : '#24474c');
      label(ctx, x, y, i < state.served ? '✓' : i + 1, 20, '#ffefc3');
    });
    if (ghost) cart(ctx, ghost, glaze, true);
    cart(ctx, state, glaze, false);
    const tip = neighbour(state.cart, state.dir);
    if (tip === map.stops[state.served]) {
      const [x, y] = centre(tip);
      circle(ctx, x, y + 12, 9, '#a32f22');
      label(ctx, x, y + 12, state.served + 1, 13, 'white');
    }
  };
}
