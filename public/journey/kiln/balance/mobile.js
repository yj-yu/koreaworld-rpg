import { heights } from '../blueprint.js';
import { vessel } from '../vessel.js';

const ink = '#162733', brass = '#eec079', ivory = '#fff4d3';
function line(ctx, x, y, u, v, color, thickness = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}

function ring(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function figure(model) {
  const { shape, bands, size, paint } = model;
  const canvas = document.createElement('canvas');
  const order = { form: { height: heights[size] }, motif: { bands } };
  vessel(canvas, order, shape, [0, 0, 0], paint, Math.PI / 8, 0, true);
  // Trim transparent margins at the same world scale for every loan.
  const thumb = document.createElement('canvas');
  thumb.width = 176;
  thumb.height = 192;
  thumb.getContext('2d').drawImage(canvas, 144, 40, 352, 384, 0, 0, 176, 192);
  return thumb;
}

// Each beam connects the suspension points of its children. The horizontal
// centres divide that span exactly in the labelled arm ratio.
export function layout(plan) {
  const count = plan.length + 1;
  const width = count * 100;
  const hooks = Array.from({ length: count }, (_, i) => ({ x: 50 + i * 100, y: 222 }));
  const knots = [];
  const get = ref => ref < 0 ? hooks[-ref - 1] : knots[ref];
  for (const [a, b, left, right] of plan) {
    const start = get(a), end = get(b);
    const unit = (end.x - start.x) / (left + right);
    knots.push({ x: start.x + unit * left, y: Math.min(start.y, end.y) - 64, start, end, unit });
  }
  return { width, hooks, knots };
}

export function mobile(canvas, plan, works) {
  const { width, hooks, knots } = layout(plan);
  const thumbnails = works.map(work => figure(work.model));
  canvas.width = width * 2;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.textAlign = 'center';
  ctx.lineCap = 'round';
  return (order, report, selected, pair) => {
    const wall = ctx.createLinearGradient(0, 0, 0, 350);
    wall.addColorStop(0, '#101e2c');
    wall.addColorStop(.74, '#355856');
    wall.addColorStop(1, '#12222a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, 350);
    for (let x = 0; x <= width; x += 25) line(ctx, x, 0, x, 350, '#ffffff0b');
    for (let y = 0; y <= 350; y += 25) line(ctx, 0, y, width, y, '#ffffff0b');
    const top = knots.at(-1);
    line(ctx, top.x, 0, top.x, top.y, brass, 3);
    for (let i = knots.length - 1; i >= 0; i--) {
      const { x, y, start, end, unit } = knots[i];
      const { moment } = report.joints[i];
      line(ctx, start.x, y, start.x, Math.min(195, start.y), ivory, 1.5);
      line(ctx, end.x, y, end.x, Math.min(195, end.y), ivory, 1.5);
      line(ctx, start.x, y + 2, end.x, y + 2, '#61392d', 7);
      line(ctx, start.x, y, end.x, y, brass, 4);
      for (let tick = start.x; tick <= end.x + .01; tick += unit) {
        line(ctx, tick, y - 4, tick, y + 4, ivory, 2);
      }
      ring(ctx, x, y, 13, ivory);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(String.fromCharCode(65 + i), x, y + 5);
      if (moment) {
        const hook = x + Math.sign(moment) * unit;
        line(ctx, hook, y, hook, y + 24, brass, 2);
        ctx.fillStyle = '#f2ba62';
        ctx.fillRect(hook - 16, y + 14, 32, 22);
        ctx.fillStyle = ink;
        ctx.fillText(String(Math.abs(moment)), hook, y + 30, 30);
      }
    }
    for (const [i, p] of hooks.entries()) {
      const active = i === selected || pair?.includes(i);
      const color = active ? '#ffe798' : '#accec5';
      const work = works[order[i]];
      if (active) {
        ctx.fillStyle = '#ffdf7a33';
        ctx.fillRect(p.x - 47, 204, 94, 140);
      }
      line(ctx, p.x, 195, p.x - 41, 289, color);
      line(ctx, p.x, 195, p.x + 41, 289, color);
      ctx.drawImage(thumbnails[order[i]], p.x - 44, 198, 88, 96);
      line(ctx, p.x - 43, 290, p.x + 43, 290, color, 5);
      ctx.fillStyle = color;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText((i + 1) + ' / ' + work.mass, p.x, 324);
    }
  };
}
