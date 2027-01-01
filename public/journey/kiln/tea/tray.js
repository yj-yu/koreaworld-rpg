import { line } from './pour.js';
import { pigments } from '../ornament.js';

const carafe = { shape: [5, 7, 9, 9, 9, 7, 6], height: 190 };

function profile(ctx, x, width, height, shape) {
  ctx.beginPath();
  for (let i = 0; i < shape.length; i++) {
    ctx.lineTo(x - width * shape[i], 146 - height * i / (shape.length - 1));
  }
  for (let i = shape.length - 1; i >= 0; i--) {
    ctx.lineTo(x + width * shape[i], 146 - height * i / (shape.length - 1));
  }
  ctx.closePath();
}

function piece(ctx, form, glaze, i, game, state, selected) {
  const x = 41 + i * 79;
  const width = 31 / Math.max(...form.shape);
  const h = 46 + form.height * .34;
  const surface = amount => 146 - h * line(form.shape, amount / game.cap[i]);
  const top = surface(state[i]);
  const target = surface(game.goal[i]);
  ctx.fillStyle = selected ? '#ffe3a0' : '#f7f6e5';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('ABCD'[i], x, 22);
  ctx.fillText(state[i] + '/' + game.cap[i], x, 174);
  ctx.fillStyle = '#11152199';
  ctx.beginPath();
  ctx.ellipse(x, 148, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const [r, g, b] = pigments[glaze].base;
  const body = ctx.createLinearGradient(x - 31, 0, x + 31, 0);
  body.addColorStop(0, '#172631');
  body.addColorStop(.34, 'rgb(' + [r, g, b].join(',') + ')');
  body.addColorStop(1, '#152132');
  profile(ctx, x, width, h, form.shape);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffdc85' : '#f5faff';
  ctx.lineWidth = selected ? 3 : 1.2;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const tea = ctx.createLinearGradient(0, top, 0, 152);
  tea.addColorStop(0, game.recipe.color);
  tea.addColorStop(1, '#773716');
  ctx.fillStyle = tea;
  ctx.fillRect(x - 34, top, 68, 146 - top);
  if (state[i]) {
    ctx.fillStyle = '#fffac8';
    ctx.fillRect(x - 34, top, 68, 2);
  }
  ctx.fillStyle = '#ffffff2b';
  ctx.fillRect(x - 12, 25, 4, 126);
  ctx.restore();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = '#a1fff9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 34, target);
  ctx.lineTo(x + 34, target);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a1fff9';
  ctx.fillText('◎ ' + game.goal[i], x, 196);
}

export function tray(canvas, book, game, state, selected) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.textAlign = 'center';
  const wall = ctx.createLinearGradient(0, 0, 0, 204);
  wall.addColorStop(0, ['#32475b', '#294f46', '#2d2e54'][game.mode]);
  wall.addColorStop(.7, '#192430');
  wall.addColorStop(.71, '#6c4732');
  wall.addColorStop(1, '#291f25');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 320, 206);
  piece(ctx, carafe, 3, 0, game, state, selected === 0);
  book.orders.forEach((order, j) => {
    const glaze = book.state.pages[j].best?.paint ?? order.glaze;
    piece(ctx, order.form, glaze, j + 1, game, state, selected === j + 1);
  });
}
