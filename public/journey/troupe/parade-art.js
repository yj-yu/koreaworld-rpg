import { banners, bannerColours } from './procession.js';

function point(ctx, x, y, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function text(ctx, x, y, value, colour, size) {
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function banner(ctx, x, y, i, size, waiting, selected) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  if (selected) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 51);
    glow.addColorStop(0, '#ffedb988');
    glow.addColorStop(1, '#ffedb900');
    point(ctx, 0, 0, 51, glow);
  }
  const dye = bannerColours[i];
  ctx.fillStyle = '#221427';
  ctx.fillRect(-27, -29, 6, 69);
  ctx.fillStyle = '#ffdb89';
  ctx.fillRect(-26, -29, 2, 69);
  point(ctx, -24, -34, 5, '#f4ba5e');
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.bezierCurveTo(4, -42, 14, -9, 38, -22);
  ctx.lineTo(35, 19);
  ctx.bezierCurveTo(18, 33, 4, 4, -22, 17);
  ctx.closePath();
  ctx.fillStyle = dye;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff0ae';
  ctx.stroke();
  text(ctx, 4, -3, banners[i], '#201628', 28);
  if (waiting) text(ctx, 7, 31, 'Ⅱ', '#fff2ce', 19);
  ctx.restore();
}

export function paradeDrawing(canvas, map, state, mask, preview, focus) {
  const ctx = canvas.getContext('2d');
  const side = Math.min(680 / map.width, 510 / map.height);
  const left = (760 - side * map.width) / 2, top = (562 - side * map.height) / 2;
  const x = at => left + (at % map.width + .5) * side;
  const y = at => top + (Math.floor(at / map.width) + .5) * side;
  const dusk = ctx.createLinearGradient(0, 0, 0, 562);
  dusk.addColorStop(0, '#432442');
  dusk.addColorStop(1, '#1b2237');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, 760, 562);
  const roads = new Set(map.trails.flat());
  for (let i = 0; i < map.width * map.height; i++) {
    const px = x(i), py = y(i);
    if (roads.has(i)) {
      ctx.fillStyle = '#51445b';
      ctx.fillRect(px - side / 2 + 2, py - side / 2 + 2, side - 4, side - 4);
      continue;
    }
    ctx.fillStyle = '#262235';
    ctx.fillRect(px - .28 * side, py - .21 * side, .56 * side, .5 * side);
    ctx.fillStyle = '#896043';
    ctx.fillRect(px - .16 * side, py, .32 * side, .14 * side);
    ctx.beginPath();
    ctx.moveTo(px - .42 * side, py - .12 * side);
    ctx.quadraticCurveTo(px - .1 * side, py - .2 * side, px, py - .38 * side);
    ctx.quadraticCurveTo(px + .1 * side, py - .2 * side, px + .42 * side, py - .12 * side);
    ctx.closePath();
    ctx.fillStyle = '#1f192f';
    ctx.fill();
    ctx.strokeStyle = '#93666d';
    ctx.stroke();
  }
  for (const [i, trail] of map.trails.entries()) {
    const offset = (i - (map.count - 1) / 2) * side * .085;
    ctx.save();
    ctx.globalAlpha = focus === i || focus === -1 ? 1 : .25;
    ctx.beginPath();
    for (const [n, tile] of trail.entries()) {
      const px = x(tile) + offset, py = y(tile) + offset;
      if (n === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = bannerColours[i];
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    const end = trail.at(-1);
    point(ctx, x(end), y(end), side * .2, '#221d31', bannerColours[i]);
    text(ctx, x(end), y(end), banners[i], bannerColours[i], side * .25);
    if (state.steps[i] < trail.length - 1) {
      const next = trail[state.steps[i] + 1];
      const origin = state.at[i];
      const dx = x(next) - x(origin), dy = y(next) - y(origin);
      ctx.save();
      ctx.translate(x(origin) + dx * .52 + offset, y(origin) + dy * .52 + offset);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-8, -8);
      ctx.closePath();
      ctx.fillStyle = bannerColours[i];
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function mark(i, at, glyph, colour) {
    const cell = map.trails[i][at];
    const u = x(cell) + (i % 2 ? .32 : -.32) * side;
    const v = y(cell) + (i >= 2 ? .32 : -.32) * side;
    point(ctx, u, v, side * .15, '#161526', bannerColours[i]);
    text(ctx, u, v, glyph, colour, side * .2);
  }
  for (const [i, at, bits] of map.gates) {
    const open = bits[state.beat % bits.length] === '1';
    mark(i, at, open ? '○' : '×', open ? '#77ffb4' : '#ff927c');
  }
  for (const [i, at] of map.pauses) mark(i, at, 'Ⅱ', '#fffac3');
  map.pairs.forEach(([i, a, j, b], n) => {
    mark(i, a, String(n + 1), '#fff');
    mark(j, b, String(n + 1), '#fff');
  });
  if (preview && !preview.error) {
    for (const [i, at] of preview.at.entries()) if (at !== state.at[i]) {
      point(ctx, x(at), y(at), side * .36, '#1b172122', bannerColours[i]);
    }
  }
  if (preview?.tile !== undefined) {
    const tile = preview.tile;
    text(ctx, x(tile), y(tile), '×', '#ffab9c', side * .62);
  }
  state.at.forEach((at, i) => banner(ctx, x(at), y(at), i, side * .92, state.rest & 1 << i, mask & 1 << i));
}
