import { vessel } from '../vessel.js';
import { rays, visible } from './plan.js';

export function miniatures(pieces) {
  return pieces.map(({ order }) => {
    const canvas = document.createElement('canvas');
    vessel(canvas, order, order.form.shape, [0, 0, 0], order.glaze, 0, 0, true);
    return canvas;
  });
}

function polygon(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function block(ctx, x, y, width, height, colors) {
  const d = width * .47;
  polygon(ctx, [[x - width, y], [x, y + d], [x, y + d - height], [x - width, y - height]], colors[0]);
  polygon(ctx, [[x + width, y], [x, y + d], [x, y + d - height], [x + width, y - height]], colors[1]);
  polygon(ctx, [[x - width, y - height], [x, y - d - height],
    [x + width, y - height], [x, y + d - height]], colors[2]);
}

const stone = ['#69858b', '#3d596b', '#afc4be'];
const gold = ['#dfa55b', '#a16a42', '#ffe1a1'];
const walnut = ['#934e35', '#653229', '#bf8050'];

export function renderHall(canvas, row, sprites, rotation, focus, edge) {
  if (canvas.width !== 960) canvas.width = 960;
  if (canvas.height !== 720) canvas.height = 720;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#0c2135');
  sky.addColorStop(.52, '#425869');
  sky.addColorStop(1, '#101e2b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 720);
  const moon = ctx.createRadialGradient(480, 123, 51, 480, 123, 210);
  moon.addColorStop(0, '#ffe3ac');
  moon.addColorStop(.01, '#fbb57550');
  moon.addColorStop(1, '#ffc68700');
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, 960, 350);
  for (const x of [40, 102, 164, 796, 858, 920]) {
    ctx.fillStyle = '#101b2b';
    ctx.fillRect(x, 0, 8, 375);
    for (let y = 16; y < 325; y += 44) {
      ctx.fillRect(x - 30, y, 65, 4);
      ctx.strokeStyle = '#8e7660';
      ctx.strokeRect(x + 14, y + 8, 14, 27);
    }
  }
  block(ctx, 480, 445, 465, 32, walnut);
  block(ctx, 480, 414, 465, 6, gold);
  const tiles = row.map((value, id) => {
    let a = id % 4, b = Math.floor(id / 4);
    for (let i = 0; i < rotation; i++) [a, b] = [3 - b, a];
    return { id, value, x: 480 + (a - b) * 110, y: 251 + (a + b) * 52 };
  }).sort((p, q) => p.y - q.y);
  for (const { x, y, id } of tiles) {
    const color = id === focus ? gold : rays[edge]?.includes(id) ? stone :
      ['#2b4651', '#152b3d', (id + Math.floor(id / 4)) % 2 ? '#385463' : '#426273'];
    block(ctx, x, y, 109, 6, color);
  }
  for (const { x, y, id, value } of tiles) {
    if (!value) continue;
    ctx.fillStyle = '#0a142550';
    ctx.beginPath();
    ctx.ellipse(x + 17, y - 1, 80, 27, -.1, 0, 2 * Math.PI);
    ctx.fill();
    const top = y - 15 - 32 * value;
    block(ctx, x, y - 5, 70, 10, walnut);
    for (let j = 0; j < value; j++) {
      block(ctx, x, y - 15 - j * 32, 60, 31, stone);
    }
    block(ctx, x, top, 69, 7, id === focus ? gold : walnut);
    ctx.drawImage(sprites[id % sprites.length], x - 102, top - 134, 204, 146);
    ctx.fillStyle = '#122637';
    ctx.font = 'bold 22px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(value, x - 27, top + 26);
  }
}

export function profile(canvas, row, edge, sprites) {
  if (canvas.width !== 840) canvas.width = 840;
  if (canvas.height !== 300) canvas.height = 300;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#102634';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ids = rays[edge];
  const heights = ids.map(id => row[id]);
  const lit = visible(heights);
  for (let i = 0; i < 4; i++) {
    const x = 111 + 205 * i;
    const y = 246 - heights[i] * 36;
    ctx.fillStyle = lit[i] ? '#ffdb91' : '#7a9aa5';
    ctx.fillRect(x - 66, y, 132, 246 - y);
    ctx.fillStyle = '#e8f4f6';
    ctx.font = 'bold 30px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(heights[i] || '-', x, 284);
    if (!heights[i]) continue;
    ctx.globalAlpha = lit[i] ? 1 : .38;
    ctx.drawImage(sprites[ids[i] % sprites.length], x - 81, y - 100, 162, 116);
    ctx.globalAlpha = 1;
  }
  return lit;
}
