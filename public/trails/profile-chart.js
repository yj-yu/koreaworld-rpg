// Profile samples are evenly spaced along the original trace. The chart reads
// from the selected start, left to right, whichever way the map line runs.
import { groundAt } from './line.js';

export const chartHeight = 82;
const left = 14, margin = 58, top = 18, bottom = chartHeight - 10;

export function chartSeek(x, width, lengthM) {
  const fraction = (x - left) / Math.max(1, width - left - margin);
  return Math.round(Math.min(1, Math.max(0, fraction)) * lengthM);
}

function limits(samples) {
  const low = Math.min(...samples), high = Math.max(...samples);
  // Keep one-metre fluctuations small on nearly level paths.
  const half = Math.max(10, (high - low) / 2);
  return [Math.floor((low + high) / 2 - half), Math.ceil((low + high) / 2 + half)];
}

export function drawProfile(ctx, width, section, state, reverse, color) {
  const { profile, lengthM } = section;
  if (!profile?.length) return;
  const [low, high] = limits(profile);
  const right = width - margin;
  const x = m => left + (right - left) * m / lengthM;
  const y = n => bottom - (bottom - top) * (n - low) / (high - low);
  const { cursorM, loM, hiM } = state;
  const n = profile.length - 1;

  ctx.save();
  ctx.fillStyle = '#0c1c30';
  ctx.fillRect(0, 0, width, chartHeight);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#31465d';
  ctx.beginPath();
  for (const h of [top, (top + bottom) / 2, bottom]) {
    ctx.moveTo(left, h);
    ctx.lineTo(right, h);
  }
  ctx.stroke();

  ctx.fillStyle = '#e7f1fd';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(high + ' m', width - 8, top);
  ctx.fillText(low + ' m', width - 8, bottom);

  function trace() {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const px = left + (right - left) * i / n;
      const py = y(profile[reverse ? n - i : i]);
      if (!i) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  trace();
  ctx.strokeStyle = '#8296ad';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x(loM), 0, x(hiM) - x(loM), chartHeight);
  ctx.clip();
  trace();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineTo(right, bottom);
  ctx.lineTo(left, bottom);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, color + '66');
  gradient.addColorStop(1, color + '0d');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();

  const px = x(cursorM);
  const elevation = groundAt(profile, reverse ? 1 - cursorM / lengthM : cursorM / lengthM);
  const py = y(elevation);
  ctx.strokeStyle = '#ffcf63';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, top - 3);
  ctx.lineTo(px, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffcf63';
  ctx.fill();
  ctx.strokeStyle = '#0c1c30';
  ctx.stroke();
  // Anchor the readout away from the axis labels on narrow screens.
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(elevation + ' m', Math.max(27, Math.min(right - 20, px)), 8);
  ctx.restore();
}
