import { address, coordinates } from './box-rays.js';

function camera(width, turn) {
  const half = (width - 1) / 2;
  const scale = 154 / width;
  const cosine = [1, 0, -1, 0][turn];
  const sine = [0, 1, 0, -1][turn];
  function project(x, y, z) {
    const u = cosine * (x - half) - sine * (y - half);
    const v = sine * (x - half) + cosine * (y - half);
    return {
      x: 400 + (u + v) * scale * 1.54,
      y: 222 + ((u - v) * 0.56 - (z - half) * 1.35) * scale,
      depth: u - v + z * 0.83,
    };
  }
  return { scale, project };
}

function link(ctx, a, b, color, weight = 2) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function plane(ctx, project, width, z, color, edge) {
  const lo = -0.5, hi = width - 0.5;
  const points = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]].map(([x, y]) => project(x, y, z));
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function circle(ctx, point, radius) {
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
}

function wood(ctx, p, r, pinned) {
  const shine = ctx.createRadialGradient(p.x - r * .37, p.y - r * .45, 0, p.x, p.y, r);
  shine.addColorStop(0, '#fff7d6');
  shine.addColorStop(.35, pinned ? '#80efdd' : '#ffd170');
  shine.addColorStop(.8, pinned ? '#1d978e' : '#d06737');
  shine.addColorStop(1, pinned ? '#15465f' : '#742e34');
  circle(ctx, p, r);
  ctx.fillStyle = shine;
  ctx.fill();
  ctx.strokeStyle = '#321e30';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  if (pinned) {
    circle(ctx, p, r * .43);
    ctx.strokeStyle = '#194759';
    ctx.stroke();
  }
}

export function drawBeads(canvas, box, state, layer, turn, focus, isolate, ray) {
  const ctx = canvas.getContext('2d');
  const n = box.width;
  const { project, scale } = camera(n, turn);
  const backdrop = ctx.createRadialGradient(400, 200, 45, 400, 220, 440);
  backdrop.addColorStop(0, '#453451');
  backdrop.addColorStop(1, '#121325');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, 800, 450);
  plane(ctx, project, n, -.5, '#3b2836', '#c18b5b');
  plane(ctx, project, n, layer, '#32717169', '#7bc9bb');
  const points = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    link(ctx, project(x, y, -.5), project(x, y, n - .5), '#edcc9250');
    for (let z = 0; z < n; z++) {
      const at = address(n, x, y, z);
      if (z !== layer && (isolate || state[at] !== 'o')) continue;
      points.push({ ...project(x, y, z), at, active: z === layer });
    }
  }
  if (ray != null) {
    const line = box.lines[ray].cells.map(i => {
      const { x, y, z } = coordinates(n, i);
      return project(x, y, z);
    });
    link(ctx, line[0], line.at(-1), '#ffc778', 6);
  }
  points.sort((a, b) => a.depth - b.depth);
  for (const p of points) {
    const r = scale * .41;
    ctx.globalAlpha = p.active ? 1 : .66;
    if (state[p.at] === 'o') wood(ctx, p, r, box.base[p.at] === 'o');
    else if (state[p.at] === 'x') {
      const s = r * .53;
      for (const d of [-s, s]) {
        link(ctx, { x: p.x - s, y: p.y + d }, { x: p.x + s, y: p.y - d }, '#f89b92', 3);
      }
    } else {
      circle(ctx, p, r * .28);
      ctx.fillStyle = '#d7f8ea';
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  const selected = points.find(p => p.at === focus);
  if (selected) {
    circle(ctx, selected, scale * .54);
    ctx.strokeStyle = '#fff9c8';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1cc';
  for (let i = 0; i < n; i++) {
    const letter = project(i, -.83, layer);
    const number = project(-.83, i, layer);
    ctx.fillText(String.fromCharCode(65 + i), letter.x, letter.y + 8);
    ctx.fillText(String(i + 1), number.x, number.y + 8);
  }
  return points.filter(p => p.active);
}

export function pickBead(points, x, y, width) {
  let best = 110 / width, nearest = null;
  for (const p of points) {
    const distance = Math.hypot(p.x - x, p.y - y);
    if (distance < best) {
      best = distance;
      nearest = p.at;
    }
  }
  return nearest;
}
