import { inspect, motifs } from './joins.js';

const palettes = [
  ['#c7f5e4', '#77cbb7', '#368780', '#134b4b'],
  ['#ffdfae', '#ecaf73', '#bd6e47', '#673424'],
  ['#f0f9fe', '#bbdcf3', '#6197c8', '#213e74'],
  ['#fcf0da', '#e1c7a9', '#b69871', '#5b4026'],
  ['#ffdcd1', '#df9582', '#c46268', '#6a2834'],
  ['#eff5ff', '#becce5', '#8698b6', '#293650'],
];

const tau = Math.PI * 2;
function ring(ctx, radius, ink, width) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.lineWidth = width;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

function petal(ctx, length, width, ink) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(width, -length / 3, width * .63, -length * .85, 0, -length);
  ctx.bezierCurveTo(-width * .63, -length * .85, -width, -length / 3, 0, 0);
  ctx.fill();
}

function rosette(ctx, count, radius, ink) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    petal(ctx, radius, radius * .36, ink);
    ctx.rotate(tau / count);
  }
  ctx.restore();
}

function body(ctx, colors, style) {
  const [light, mid, deep, ink] = colors;
  const glaze = ctx.createRadialGradient(-24, -29, 16, 0, 0, 144);
  glaze.addColorStop(0, light);
  glaze.addColorStop(.57, mid);
  glaze.addColorStop(.78, light);
  glaze.addColorStop(.91, mid);
  glaze.addColorStop(.99, deep);
  ctx.fillStyle = glaze;
  ctx.fillRect(-145, -145, 290, 290);
  ring(ctx, 139, light, 2);
  ring(ctx, 134, ink, 2);
  ring(ctx, 129, ink, .8);
  ring(ctx, 106, deep, 1.5);
  ring(ctx, 102, light, 1.5);
  ring(ctx, 50, ink, 1.2);
  ring(ctx, 46, ink, 2.5);
  ctx.save();
  const repeats = 12 + style * 2;
  for (let i = 0; i < repeats; i++) {
    ctx.save();
    ctx.translate(0, -116);
    if (style % 2) rosette(ctx, 5, 8, ink);
    else {
      ctx.rotate(Math.PI / 2);
      petal(ctx, 13, 6, ink);
      ctx.rotate(Math.PI);
      petal(ctx, 13, 6, deep);
    }
    ctx.restore();
    ctx.rotate(tau / repeats);
  }
  ctx.restore();
  rosette(ctx, style + 5, 40, deep);
  rosette(ctx, style + 5, 23, ink);
  ring(ctx, 9, light, 4);
}

// All wedge boundaries use one path in polar coordinates. Shard marks
// occupy two radii on the same seam, matching the written edge labels.
function trace(ctx, angle, reverse = false) {
  const points = [[0, 0], [28, 1], [42, -3], [62, 1], [97, -1], [110, 3], [124, -2], [142, 0]];
  if (reverse) points.reverse();
  for (const [r, bend] of points) {
    ctx.lineTo(r * Math.cos(angle) - bend * Math.sin(angle), r * Math.sin(angle) + bend * Math.cos(angle));
  }
}

function wedge(ctx, start, end) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  trace(ctx, start);
  ctx.arc(0, 0, 142, start, end);
  trace(ctx, end, true);
  ctx.closePath();
}

function glyph(ctx, text, x, y, ink, size) {
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function stamp(ctx, edge, angle, ink) {
  for (let i = 0; i < 2; i++) {
    const r = 69 + 19 * i;
    const symbol = i === 0 ? Math.floor(edge / 4) : edge % 4;
    glyph(ctx, motifs[symbol], Math.cos(angle) * r, Math.sin(angle) * r, ink, 14);
  }
}

function badge(ctx, label, angle, active) {
  const x = Math.cos(angle) * 161;
  const y = Math.sin(angle) * 161;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, tau);
  ctx.fillStyle = active ? '#ffe2a0' : '#243d50';
  ctx.fill();
  glyph(ctx, label, x, y, active ? '#152934' : '#f7fafb', 14);
}

export function drawPlate(canvas, puzzle, layout, selected, labels = true) {
  const report = inspect(puzzle, layout);
  const ctx = canvas.getContext('2d');
  const step = tau / puzzle.size;
  const colors = palettes[puzzle.index];
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / 360, canvas.width / 2, canvas.height / 2);
  ctx.clearRect(-180, -180, 360, 360);
  ring(ctx, 142, '#466276', 1);
  for (const [i, part] of report.parts.entries()) {
    const angle = i * step - Math.PI / 2;
    const start = angle - step / 2;
    const end = angle + step / 2;
    ctx.save();
    wedge(ctx, start, end);
    ctx.clip();
    if (part) {
      body(ctx, colors, puzzle.depth + puzzle.index);
      if (labels) {
        stamp(ctx, part.left, start + .15, colors[3]);
        stamp(ctx, part.right, end - .15, colors[3]);
        glyph(ctx, part.shard.label, 80 * Math.cos(angle), 80 * Math.sin(angle), colors[3], 13);
      }
    } else {
      ctx.fillStyle = i === selected ? '#355768' : '#172c3a';
      ctx.fillRect(-145, -145, 290, 290);
      glyph(ctx, '+', 80 * Math.cos(angle), 80 * Math.sin(angle), '#b8ceda', 22);
    }
    ctx.restore();
    if (labels) badge(ctx, String(i + 1), angle, selected === i);
  }
  for (const seam of report.seams) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    trace(ctx, (seam.i + .5) * step - Math.PI / 2);
    ctx.strokeStyle = seam.open ? '#7292a4' : seam.joined ? '#e4b356' : '#9a2430';
    ctx.lineWidth = seam.open ? 1 : seam.joined ? 2 : 4;
    ctx.stroke();
  }
  if (labels && selected !== null) {
    ctx.beginPath();
    const angle = selected * step - Math.PI / 2;
    ctx.arc(0, 0, 144, angle - step / 2, angle + step / 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffe2a0';
    ctx.stroke();
  }
}

export function socketAt(puzzle, x, y) {
  const r = Math.hypot(x, y);
  if (r < 14 || r > 176) return null;
  const angle = Math.atan2(y, x) + Math.PI / 2;
  return (Math.round(angle / tau * puzzle.size) + puzzle.size) % puzzle.size;
}
