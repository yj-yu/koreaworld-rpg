import { ink, cells } from '../woodcut/paper.js';
import { size } from '../woodcut/plates.js';
import { commissions } from '../commissions.js';
import { repeats } from '../blueprint.js';

// Read a ribbon of eight color samples across the actual finished print.
// Mark the seam once when a repeating strip would make the wheel ambiguous.
export function transfer(trip, profile, offset) {
  const art = cells(trip.goal);
  const source = commissions(trip.home)[profile];
  const bands = [15, 10, 5].map((y, band) => {
    let strip = '';
    for (let i = 0; i < 8; i++) {
      const x = Math.floor((i + .5) * size / 8);
      const tone = art[(y + offset) * size + x];
      strip += tone < 0 ? '0' : String(1 + trip.edition.tones.indexOf(trip.colors[tone]) % 3);
    }
    if (repeats(strip)) strip = String((Number(strip[0]) + band + 1) % 4) + strip.slice(1);
    return strip;
  });
  return {
    shape: source.form.shape.slice(), paint: source.glaze,
    size: Math.max(0, Math.min(4, Math.round((source.form.height - 88) / 19))),
    shift: profile, bands,
  };
}

export function artwork(trip) {
  const master = document.createElement('canvas');
  ink(master, trip, trip.goal);
  return master;
}

function leaf(ctx, master, id, left, right, emphasize, dark) {
  ctx.save();
  // Oblique projection of a vertical frame. Neighboring leaves share a
  // hinge, so there are no gaps when the viewer changes the fold angle.
  ctx.transform((right.x - left.x) / 160, (right.y - left.y) / 160, 0, 1, left.x, left.y);
  ctx.fillStyle = '#502c23';
  ctx.fillRect(0, 0, 160, 552);
  ctx.fillStyle = '#b98b4d';
  ctx.fillRect(4, 5, 152, 542);
  ctx.fillStyle = '#204241';
  ctx.fillRect(6, 8, 148, 536);
  ctx.strokeStyle = '#a7b28b88';
  ctx.lineWidth = 1.5;
  for (const y of [36, 500]) for (let i = 0; i < 7; i++) {
    const x = 20 + i * 20;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 10, y);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 10, y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = '#d6bc81';
  ctx.fillRect(7, 62, 146, 428);
  ctx.fillStyle = '#f7e7c7';
  ctx.fillRect(9, 65, 142, 422);
  ctx.save();
  if (id < 0) {
    ctx.translate(160, 552);
    ctx.rotate(Math.PI);
  }
  ctx.drawImage(master, 20 + (Math.abs(id) - 1) * 80, 20, 80, 400, 9, 76, 142, 400);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 160, 0);
  shade.addColorStop(0, dark ? '#23101040' : '#ffefdb16');
  shade.addColorStop(.9, dark ? '#26173523' : '#fff4cb0a');
  shade.addColorStop(1, '#21181748');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 160, 552);
  ctx.fillStyle = '#5d3824';
  for (const x of [0, 143]) ctx.fillRect(x, 551, 17, 25);
  if (emphasize) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffe47e';
    ctx.strokeRect(3, 3, 154, 546);
  }
  ctx.restore();
}

export function display(canvas, master, row, span, fold, clean) {
  canvas.width = 960;
  canvas.height = 760;
  const c = canvas.getContext('2d');
  const wall = c.createLinearGradient(0, 0, 0, 760);
  wall.addColorStop(0, '#394d5a');
  wall.addColorStop(.72, '#c1b59b');
  wall.addColorStop(.721, '#835b41');
  wall.addColorStop(1, '#462e29');
  c.fillStyle = wall;
  c.fillRect(0, 0, 960, 760);
  const width = 160 * Math.cos(fold), depth = 110 * Math.sin(fold);
  const points = Array.from({ length: 6 }, (_, i) => ({
    x: 480 + (i - 2.5) * width, y: 45 + (i % 2 ? depth : 0),
  }));
  c.beginPath();
  for (const point of points) c.lineTo(point.x, point.y + 573);
  for (const point of points.slice().reverse()) c.lineTo(point.x + 65, point.y + 532);
  c.fillStyle = '#271e1aa0';
  c.fill();
  row.forEach((id, i) => {
    const a = points[i], b = points[i + 1];
    const picked = span && i >= span[0] && i <= span[1];
    leaf(c, master, id, a, b, picked, fold && i % 2 === 1);
    if (clean) return;
    c.textAlign = 'center';
    c.font = 'bold 34px sans-serif';
    c.fillStyle = picked ? '#ffe47e' : '#fffae9';
    c.fillText(Math.abs(id) + (id > 0 ? ' ↑' : ' ↓'), (a.x + b.x) / 2, 721);
  });
}
