import { count } from './survey.js';

function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Use a single horizontal and vertical scale so range rings stay circular.
// Only labels may move. A fine leader always points back to the true pin.
export function projection(pins) {
  const xs = pins.map(p => p.x), zs = pins.map(p => p.z);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...zs), bottom = Math.max(...zs);
  const scale = Math.min(278 / Math.max(1, right - left), 176 / Math.max(1, bottom - top));
  const points = pins.map(row => ({
    x: 174 + (row.x - (left + right) / 2) * scale,
    y: 116 + (row.z - (top + bottom) / 2) * scale,
  }));
  const labels = [];
  for (const pin of points) {
    const options = [pin];
    for (let y = 20; y <= 212; y += 8) for (let x = 20; x <= 332; x += 8) {
      options.push({ x, y });
    }
    let value = Infinity, selected;
    for (const pos of options) {
      const dist = p => Math.hypot(pos.x - p.x, pos.y - p.y);
      const d = dist(pin);
      if (d >= value || labels.some(label => dist(label) < 31)) continue;
      if (points.some(p => p !== pin && dist(p) < 16)) continue;
      value = d;
      selected = pos;
    }
    labels.push(selected);
  }
  return { points, labels, scale };
}

export function plot(canvas, leg, reading, choice, t) {
  const { pins, rings } = leg;
  const { points, labels, scale } = projection(pins);
  const ring = rings[choice];
  const from = points[pins.indexOf(ring.row)];
  canvas.width = 704;
  canvas.height = 528;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#102737';
  ctx.fillRect(0, 0, 352, 264);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 352, 232);
  ctx.clip();
  ctx.fillStyle = '#214457';
  for (let x = 0; x < 352; x += 16) ctx.fillRect(x, 0, .65, 232);
  for (let y = 0; y < 232; y += 16) ctx.fillRect(0, y, 352, .65);
  dot(ctx, from.x, from.y, ring.radius * scale, '#5dd2c233');
  ctx.strokeStyle = '#9cead1';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [i, pos] of labels.entries()) {
    const pin = points[i];
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pin.x, pin.y);
    ctx.strokeStyle = '#bad3cd';
    ctx.stroke();
    dot(ctx, pin.x, pin.y, 2.5, '#ffddb0');
  }
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [i, pos] of labels.entries()) {
    const inPlay = reading.mask & (1 << i);
    const beacon = pins[i] === ring.row;
    dot(ctx, pos.x, pos.y, 14, beacon ? '#ffbc59' : '#0c1b2a');
    dot(ctx, pos.x, pos.y, 11, inPlay ? '#b1f2dc' : '#345166');
    ctx.fillStyle = inPlay ? '#153145' : '#add4de';
    ctx.fillText(String(i + 1), pos.x, pos.y);
  }
  ctx.restore();
  ctx.fillStyle = '#fff0cc';
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(t('기준 ', 'Beacon ') + (pins.indexOf(ring.row) + 1) + ' / ' + ring.radius +
    ' m     ' + t('남은 탐색 후보 ', 'Candidates ') + count(reading.mask) + '/' + pins.length, 176, 249);
  canvas.setAttribute('aria-label', t('반경 안의 번호 ', 'Inside this circle ') +
    pins.flatMap((_, i) => ring.mask & (1 << i) ? [i + 1] : []).join(', '));
}
