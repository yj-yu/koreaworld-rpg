import { width, height, count, x, y } from './course.js';
const tones = ['#f0d9ac', '#d78a69', '#61afa5', '#426381'];
const side = 96;
const cx = i => 56 + side * x(i);
const cy = i => 56 + side * y(i);
const letters = 'ABCDEFGH';
export const square = i => letters[x(i)] + (y(i) + 1);

function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}
function rail(ctx, a, b, c, d) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.lineCap = 'round';
  for (const [width, color] of [[19, '#2e1b16'], [13, '#b47237'], [6, '#f7d494']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}
function shade(ctx, a, b, size, colors) {
  const gradient = ctx.createRadialGradient(a, b, 0, a, b, size);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  return gradient;
}

function base(game, phase) {
  const tile = document.createElement('canvas');
  tile.width = width * side + 112;
  tile.height = height * side + 112;
  const ctx = tile.getContext('2d');
  ctx.fillStyle = '#102435';
  ctx.fillRect(0, 0, tile.width, tile.height);
  ctx.font = 'bold 26px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e6c489';
  for (let i = 0; i < width; i++) ctx.fillText(letters[i], cx(i) + side / 2, 26);
  for (let i = 0; i < height; i++) ctx.fillText(i + 1, 26, cy(i * width) + side / 2);
  const part = game.legs[phase];
  for (let i = 0; i < count; i++) {
    const left = cx(i), top = cy(i);
    const tint = Number(game.bands[y(i) < 3 ? y(i) : 5 - y(i)][x(i)]);
    ctx.fillStyle = tones[tint];
    ctx.fillRect(left + 1, top + 1, side - 2, side - 2);
    const gloss = ctx.createLinearGradient(left, top, left + side, top + side);
    gloss.addColorStop(0, '#ffeec72e');
    gloss.addColorStop(.47, '#ffffef05');
    gloss.addColorStop(1, '#0d1f4170');
    ctx.fillStyle = gloss;
    ctx.fillRect(left + 1, top + 1, side - 2, side - 2);
    ctx.strokeStyle = '#2423222b';
    ctx.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
      const h = top + 16 + j * 18;
      ctx.beginPath();
      ctx.moveTo(left, h);
      ctx.bezierCurveTo(left + 28, h - 18, left + 60, h + 18, left + side, h);
      ctx.stroke();
    }
  }
  for (let i = 0; i < count; i++) {
    const a = cx(i), b = cy(i), walls = part.walls[i];
    if (!x(i)) rail(ctx, a, b, a, b + side);
    if (!y(i)) rail(ctx, a, b, a + side, b);
    if (walls & 2) rail(ctx, a + side, b, a + side, b + side);
    if (walls & 4) rail(ctx, a, b + side, a + side, b + side);
  }
  const a = cx(part.target) + 48, b = cy(part.target) + 48;
  dot(ctx, a, b, 36, '#432d1b');
  dot(ctx, a, b, 32, '#ffd88b');
  dot(ctx, a, b, 27, shade(ctx, a, b + 13, 34, ['#52666a', '#0c1b28']));
  ctx.fillStyle = '#fff4cf';
  ctx.font = 'bold 34px system-ui';
  ctx.fillText(phase === game.legs.length - 1 ? '⌂' : String(phase + 1), a, b);
  return tile;
}

export function tray(canvas, game) {
  const layers = new Map();
  canvas.width = width * side + 112;
  canvas.height = height * side + 112;
  const ctx = canvas.getContext('2d');
  return (frames, progress = 1, path = true) => {
    const current = frames.at(-1);
    const last = frames.at(-2) ?? current;
    const step = progress < 1 ? last : current;
    const phase = Math.min(step.phase, game.legs.length - 1);
    if (!layers.has(phase)) layers.set(phase, base(game, phase));
    ctx.drawImage(layers.get(phase), 0, 0);
    // Constant acceleration from rest, then a small damped rebound
    // along the incoming segment, never passing through the rail.
    const d = Math.hypot(cx(current.cell) - cx(last.cell), cy(current.cell) - cy(last.cell));
    const t = progress < .8 ? (progress / .8) ** 2 :
      1 - 6 / Math.max(1, d) * Math.sin(Math.PI * (progress - .8) / .2);
    const a = cx(last.cell) + 48 + (cx(current.cell) - cx(last.cell)) * t;
    const b = cy(last.cell) + 48 + (cy(current.cell) - cy(last.cell)) * t;
    if (path) {
      ctx.save();
      ctx.beginPath();
      for (const frame of frames.slice(0, -1)) {
        if (frame.phase === phase) ctx.lineTo(cx(frame.cell) + 48, cy(frame.cell) + 48);
      }
      if (last.phase === phase) ctx.lineTo(a, b);
      ctx.setLineDash([6, 13]);
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fffce0';
      ctx.stroke();
      ctx.restore();
    }
    dot(ctx, a + 6, b + 8, 29, '#0f1d3266');
    dot(ctx, a, b, 30, '#3e2418');
    dot(ctx, a, b, 27, shade(ctx, a - 11, b - 13, 42, ['#ffffe9', '#ffce62', '#dd6927', '#781e31']));
    dot(ctx, a - 10, b - 12, 7, '#ffffed');
  };
}

export function locate(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const u = Math.floor(((event.clientX - rect.left) * canvas.width / rect.width - 56) / side);
  const v = Math.floor(((event.clientY - rect.top) * canvas.height / rect.height - 56) / side);
  return u >= 0 && u < width && v >= 0 && v < height ? u + width * v : null;
}

export function blueprint(canvas, draft, legs, phase, selected, showPath) {
  const leg = legs[phase];
  const paint = tray(canvas, { legs, bands: draft.bands });
  paint([{ phase, cell: leg.start }]);
  const ctx = canvas.getContext('2d');
  ctx.save();
  for (let cell = 0; cell < count; cell++) {
    if (cell === leg.start || cell === leg.target || leg.reach[cell] < 0) continue;
    const a = cx(cell) + 48, b = cy(cell) + 48;
    dot(ctx, a, b, 13, '#102435');
    if (leg.remaining[cell] < 0) {
      ctx.strokeStyle = '#ff967c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(a - 6, b - 6);
      ctx.lineTo(a + 6, b + 6);
      ctx.moveTo(a - 6, b + 6);
      ctx.lineTo(a + 6, b - 6);
      ctx.stroke();
    } else dot(ctx, a, b, 8, '#9dffdb');
  }
  if (showPath && leg.par > 0) {
    let cell = leg.start;
    ctx.beginPath();
    ctx.moveTo(cx(cell) + 48, cy(cell) + 48);
    for (let i = leg.par; i > 0; i--) {
      cell = leg.stops[cell].find(other => leg.remaining[other] === i - 1);
      ctx.lineTo(cx(cell) + 48, cy(cell) + 48);
    }
    ctx.strokeStyle = '#182635';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = '#ffe779';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.strokeStyle = '#112838';
  ctx.lineWidth = 12;
  ctx.strokeRect(cx(selected) + 16, cy(selected) + 16, 64, 64);
  ctx.strokeStyle = '#ffffee';
  ctx.lineWidth = 6;
  ctx.strokeRect(cx(selected) + 16, cy(selected) + 16, 64, 64);
  ctx.restore();
}
