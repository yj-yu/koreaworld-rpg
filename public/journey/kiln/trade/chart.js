import { roads } from './district.js';

const points = [
  [480, 524], [110, 366], [181, 153], [501, 100], [894, 152],
  [702, 290], [849, 567], [396, 323], [199, 570],
];
const colors = ['#f4af62', '#6edccf', '#bda5ff'];

function brush(ctx) {
  function path(vertices, color, weight) {
    ctx.beginPath();
    for (const point of vertices) ctx.lineTo(...point);
    if (weight) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function dot(x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function oval(x, y, w, h, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  return { path, dot, oval };
}

function terrain(ctx, snow) {
  const { path, oval } = brush(ctx);
  const gradient = ctx.createLinearGradient(0, 0, 0, 680);
  gradient.addColorStop(0, snow ? '#8dabb8' : '#7b9768');
  gradient.addColorStop(1, snow ? '#eaf0e5' : '#cab779');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1000, 680);
  for (let i = 0; i < 12; i++) {
    const x = i * 91;
    const h = 87 + 45 * Math.sin(i * 2.4);
    path([[x - 119, h], [x, h - 104], [x + 109, h]], '#627a76');
    path([[x, h - 104], [x + 109, h], [x + 28, h - 10]], '#415a5f');
    path([[x - 36, h - 72], [x, h - 104], [x + 34, h - 72], [x, h - 81]], '#d4e0d7');
  }
  for (let i = 0; i < 63; i++) {
    const x = 31 + i * 191 % 945, y = 58 + i * 137 % 611;
    oval(x, y, 16, 7, '#264d4038');
    path([[x, y - 50], [x - 15, y - 3], [x + 15, y - 3]], '#355e51');
    path([[x, y - 50], [x - 11, y - 20], [x + 11, y - 20]], snow ? '#f7f8f5' : '#568159');
  }
  // Lake shore and the island ferry landing.
  oval(399, 320, 236, 125, '#e2cd95');
  oval(399, 320, 223, 115, '#31788b');
  for (let i = 0; i < 55; i++) {
    const u = Math.sin(i * 23) * 188, v = Math.cos(i * 7) * 95;
    if (u * u / 41000 + v * v / 9800 > 1) continue;
    path([[380 + u, 320 + v], [402 + u, 320 + v]], '#9de5db80', 3);
  }
  oval(396, 335, 88, 57, '#f5cf90');
  oval(396, 325, 79, 50, snow ? '#cedee0' : '#86a368');
}

// Distinct curves for the shore road and ferry keep the two paths
// legible even when the latter passes under a bridge.
function road(a, b) {
  const key = Math.min(a, b) + '-' + Math.max(a, b);
  const bend = {
    '0-1': [[270, 478]], '0-2': [[265, 409], [208, 212]],
    '2-5': [[454, 170]], '4-6': [[938, 360]],
    '6-8': [[675, 649], [339, 648]], '7-8': [[341, 435]],
  }[key] ?? [];
  return [points[a], ...(a > b ? bend.slice().reverse() : bend), points[b]];
}

function station(ctx, id, stall, served, selected, here) {
  const [x, y] = points[id];
  const { dot, path, oval } = brush(ctx);
  const color = served ? '#7f978d' : stall ? colors[stall.shape] : '#fff4cf';
  oval(x, y + 24, 61, 23, '#0e253a4f');
  if (here) dot(x, y, 62, '#fff4b9');
  dot(x, y, 54, selected ? '#ff8d47' : '#183744');
  dot(x, y, 47, color);
  dot(x, y, 39, '#17313b');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 47px system-ui';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(id ? String(id) : '⌂', x, y);
  if (id) {
    ctx.font = 'bold 31px system-ui';
    dot(x + 35, y + 32, 23, '#163340');
    dot(x + 35, y + 32, 20, color);
    ctx.fillStyle = '#112b37';
    ctx.fillText(served ? '✓' : 'ABC'[stall.shape], x + 35, y + 32);
  }
  if (here) {
    path([[x - 17, y - 82], [x + 17, y - 82], [x, y - 57]], '#fff6bb');
    dot(x, y - 84, 17, '#fff6bb');
    dot(x, y - 84, 9, '#b93429');
  }
}

export function chart(canvas, map, frames, selected, preview) {
  canvas.width = 1000;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  const { path } = brush(ctx);
  ctx.lineJoin = ctx.lineCap = 'round';
  terrain(ctx, map.weather === 'snow');
  for (const [a, b, , kind] of roads) {
    const line = road(a, b);
    if (kind === 'ferry') {
      ctx.setLineDash([13, 13]);
      path(line, '#1b3748', 13);
      path(line, '#b4f2ff', 7);
      ctx.setLineDash([]);
    } else {
      path(line, '#655648', 23);
      path(line, kind === 'hill' ? '#d89660' : '#f8db9d', 16);
    }
  }
  if (preview) {
    const { route, color, conflict } = preview;
    for (let i = frames.length; i < route.length; i++) {
      const a = route[i - 1].at, b = route[i].at;
      if (a === b) continue;
      const line = road(a, b);
      path(line, '#17283c', 21);
      path(line, conflict && i === frames.length ? '#ff4451' : color, 13);
    }
  }
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1].at, b = frames[i].at;
    if (a === b) continue;
    const line = road(a, b);
    path(line, '#713825', 13);
    path(line, '#ff853f', 8);
  }
  const state = frames.at(-1);
  points.forEach((_, id) => {
    const served = ((state.mask | map.closed) & (1 << id)) !== 0;
    station(ctx, id, map.stalls[id], served, selected === id, state.at === id);
  });
}

export function locate(canvas, event) {
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
  const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
  return points.findIndex(([a, b]) => Math.hypot(x - a, y - b) <= 68);
}
