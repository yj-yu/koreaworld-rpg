import { pigments } from '../ornament.js';

export const marks = ['A', 'B', 'C'];
const colors = ['#ffd378', '#79edfa', '#feb2e4'];
const center = v => v * 40 + 40;
const edge = v => Math.max(10, Math.min(310, center(v)));
function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function label(ctx, letter, x, y, color) {
  circle(ctx, x, y, 9, color);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#0d1a2b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y + .6);
}

function plinth(ctx, order, lit, i, x, y) {
  const color = colors[i];
  if (lit) {
    const aura = ctx.createRadialGradient(x, y, 0, x, y, 32);
    aura.addColorStop(0, color);
    aura.addColorStop(1, color + '00');
    circle(ctx, x, y, 32, aura);
  }
  ctx.fillStyle = lit ? color : '#576979';
  ctx.fillRect(x - 14, y + 11, 28, 5);
  ctx.fillStyle = '#091525';
  ctx.fillRect(x - 14, y + 14, 28, 2);
  const shape = order.form.shape;
  const h = 15 + order.form.height / 14;
  const body = ctx.createLinearGradient(x - 12, y, x + 12, y);
  const rgb = pigments[order.glaze].base;
  body.addColorStop(0, '#223347');
  body.addColorStop(.32, 'rgb(' + rgb.join(',') + ')');
  body.addColorStop(.52, 'white');
  body.addColorStop(1, '#1d293c');
  ctx.beginPath();
  for (let j = 0; j < 7; j++) ctx.lineTo(x - shape[j] * 1.15, y + 10 - j * h / 6);
  for (let j = 6; j >= 0; j--) ctx.lineTo(x + shape[j] * 1.15, y + 10 - j * h / 6);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  label(ctx, marks[i], x + 10, y - 10, color);
}

export function floor(canvas, book, room, result) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const stone = ctx.createLinearGradient(0, 0, 320, 320);
  stone.addColorStop(0, '#24334a');
  stone.addColorStop(1, '#0e1326');
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, 320, 320);
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#203248' : '#1c2a3d';
      ctx.fillRect(center(x) - 19, center(y) - 19, 38, 38);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  result.beams.forEach((beam, i) => {
    ctx.beginPath();
    for (const [x, y] of beam.path) ctx.lineTo(edge(x), edge(y));
    for (const [w, alpha] of [[12, .07], [6, .17], [2, .85]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = w;
      ctx.strokeStyle = colors[i];
      ctx.stroke();
    }
    // Distinct pulse spacings help distinguish overlapping tracks.
    ctx.setLineDash([[3, 8], [8, 5], [2, 4]][i]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'white';
    ctx.stroke();
    ctx.setLineDash([]);
  });
  ctx.restore();
  room.lamps.forEach(([x, y], i) => label(ctx, marks[i], edge(x), edge(y), colors[i]));
  room.pots.forEach(([x, y], i) => plinth(ctx, book.orders[i], result.lit[i], i, center(x), center(y)));
}
