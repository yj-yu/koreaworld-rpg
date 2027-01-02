import { pigments } from '../ornament.js';
import { tile } from './canal.js';

function oval(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}

function cutout(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fill();
}

function halo(ctx, x, y, tint, size) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size);
  light.addColorStop(0, tint);
  light.addColorStop(1, 'transparent');
  oval(ctx, x, y, size, size, light);
}

function bank(ctx, canal, earned, done) {
  const dusk = ctx.createLinearGradient(0, 0, 0, 85);
  dusk.addColorStop(0, canal.sky[1]);
  dusk.addColorStop(1, canal.sky[0]);
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, 340, 85);
  for (let i = 0; i < 42; i++) oval(ctx, i * 73 % 340, i * 37 % 61, 1, 1, '#ffe9b4');
  halo(ctx, 261, 41, '#ffd894', 50);
  oval(ctx, 261, 41, 20, 20, '#ffedba');
  if (!done) oval(ctx, 253, 35, 18, 18, canal.sky[1]);
  cutout(ctx, [[0,46],[38,30],[64,40],[108,25],[179,56],[215,39],[289,67],[340,24],[340,90],[0,90]], '#193248');
  for (const [x, y] of [[22,58],[79,48],[130,62],[179,54],[305,53]]) {
    ctx.fillStyle = '#0e1e30';
    ctx.fillRect(x - 19, y, 38, 85 - y);
    cutout(ctx, [[x - 32,y - 2],[x - 17,y - 4],[x,y - 15],[x + 17,y - 4],[x + 32,y - 2],
      [x + 21,y + 4],[x - 21,y + 4]], '#101d31');
    ctx.fillStyle = '#ffb760';
    for (let k = -1; k < 2; k++) ctx.fillRect(x + k * 10 - 3, y + 8, 6, 9);
  }
  ctx.strokeStyle = '#211f32';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(168, 35, 340, 4);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const x = 29 + 47 * i, y = 28 - (i - 3) ** 2;
    const item = earned[i];
    if (item) halo(ctx, x, y, '#ffc75d', 22);
    oval(ctx, x, y, 8, 10, item ? 'rgb(' + pigments[item.color].base.join(',') + ')' : '#293f52');
    oval(ctx, x, y, 4, 8, item ? '#ffe9b1' : '#395061');
    ctx.fillStyle = item ? '#ffcd81' : '#6e8594';
    ctx.fillRect(x - 4, y + 9, 8, 2);
    ctx.fillRect(x - 1, y + 11, 2, 4);
  }
}

function boat(ctx, x, y, side, docked, cargo) {
  const color = side === 0 ? '#ffb252' : '#71f6de';
  halo(ctx, x, y, color, 30);
  cutout(ctx, [[x - 21,y + 5],[x + 21,y + 5],[x + 13,y + 13],[x - 12,y + 13]], '#ad6848');
  cutout(ctx, [[x - 21,y + 5],[x + 21,y + 5],[x,y + 9]], '#ffdd94');
  if (cargo) {
    const { form, glaze } = cargo;
    const outline = form.shape.map((radius, i) => [x - radius * 1.6, y + 6 - 4 * i]);
    cutout(ctx, [...outline, ...outline.slice().reverse().map(([a, b]) => [2 * x - a, b])],
      'rgb(' + pigments[glaze].base.join(',') + ')');
    oval(ctx, x, y - 18, form.shape.at(-1) * 1.6, 2, color);
  } else oval(ctx, x, y - 4, 12, 13, color);
  oval(ctx, x, y - 4, cargo ? 7 : 9, cargo ? 9 : 12, side ? '#c2fff4' : '#ffeba6');
  ctx.fillStyle = '#20273c';
  ctx.font = 'bold 15px system-ui';
  ctx.fillText(side ? 'B' : 'A', x, y - 3);
  ctx.fillStyle = color;
  ctx.fillRect(x - 7, y + 16, 14, 2);
  ctx.fillRect(x - 4, y + 20, 8, 1);
  if (docked) ctx.fillText('✓', x + 15, y - 15);
}

export function river(canvas, race, view, prizes, cargo) {
  canvas.width = 680;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { canal } = race;
  const { state } = view;
  bank(ctx, canal, prizes, view.done);
  ctx.fillStyle = '#111f33';
  ctx.fillRect(0, 82, 340, 328);
  const xAt = id => 42 + (id % 5) * 64;
  const yAt = id => 118 + Math.floor(id / 5) * 64;
  for (let id = 0; id < 25; id++) {
    const x = xAt(id), y = yAt(id);
    const surface = tile(canal, id);
    ctx.fillStyle = id % 2 ? '#18465a' : '#173c52';
    ctx.fillRect(x - 31, y - 31, 62, 62);
    ctx.fillStyle = '#5bb8ba55';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x - 27 + ((i * 19 + id * 13) % 42), y - 24 + 9 * i, 11, 1);
    }
    if (surface === '#') {
      oval(ctx, x, y + 6, 27, 15, '#0e2739');
      cutout(ctx, [[x - 24,y + 6],[x - 13,y - 13],[x + 8,y - 21],[x + 24,y + 4],[x,y + 14]], '#587173');
      cutout(ctx, [[x - 24,y + 6],[x + 8,y - 21],[x,y + 14]], '#839892');
      oval(ctx, x + 11, y + 12, 12, 6, '#89a66c');
    }
    const direction = '^>v<'.indexOf(surface);
    if (direction >= 0) {
      ctx.fillStyle = '#afeaf4';
      ctx.font = 'bold 24px system-ui';
      const occupied = id === state.a || id === state.b;
      ctx.fillText('↑→↓←'[direction], x + (occupied ? 19 : 0), y - (occupied ? 15 : 0));
    }
    if (surface === 's' || surface === 'm') {
      const closed = surface === 'ms'[state.phase];
      ctx.fillStyle = closed ? '#ac7959' : '#96dcc6';
      for (let j = -2; j <= 2; j++) {
        if (closed || Math.abs(j) === 2) ctx.fillRect(x + j * 11 - 3, y - 21, 6, 42);
      }
      ctx.font = 'bold 19px system-ui';
      ctx.fillStyle = '#fff2cb';
      ctx.fillText(surface === 's' ? '☀' : '☾', x - 18, y - 17);
    }
    const dock = canal.docks.indexOf(id);
    if (dock >= 0) {
      ctx.strokeStyle = dock ? '#71f6de' : '#ffb252';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 27, y - 27, 54, 54);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = 'bold 14px system-ui';
      ctx.fillText(dock ? 'B' : 'A', x - 18, y - 15);
    }
  }
  [state.a, state.b].forEach((id, i) => boat(ctx, xAt(id), yAt(id), i, canal.docks[i] === id, cargo[i]));
}
