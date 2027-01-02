import { pigments } from '../ornament.js';

function panel(ctx, x, y, span, cells, paint) {
  const width = Math.sqrt(cells.length);
  const unit = span / width;
  const rgb = pigments[paint].base;
  ctx.fillStyle = '#110d13';
  ctx.fillRect(x - 2, y - 2, span + 4, span + 4);
  cells.forEach((v, i) => {
    const a = x + (i % width) * unit;
    const b = y + Math.floor(i / width) * unit;
    const tile = ctx.createLinearGradient(a, b, a + unit, b + unit);
    if (v === 1) {
      tile.addColorStop(0, '#fff8cc');
      tile.addColorStop(.4, '#fff0c2');
      tile.addColorStop(1, '#bc955e');
    } else {
      const gain = .5 + .18 * Math.sin(x + i * 23 + y);
      tile.addColorStop(0, 'rgb(' + rgb.map(n => n * (gain + .2)).join(',') + ')');
      tile.addColorStop(1, 'rgb(' + rgb.map(n => n * gain).join(',') + ')');
    }
    ctx.fillStyle = tile;
    ctx.fillRect(a + .35, b + .35, unit - .7, unit - .7);
    ctx.fillStyle = '#ffffff40';
    ctx.fillRect(a + .7, b + .6, unit - 1.4, unit * .09);
  });
}

export function wall(canvas, pieces, focus) {
  const ctx = canvas.getContext('2d');
  const selected = pieces[focus];
  const zoom = selected?.done;
  const h = zoom ? 342 : 195;
  canvas.width = 640;
  canvas.height = h * 2;
  ctx.scale(2, 2);
  const background = ctx.createLinearGradient(0, 0, 0, h);
  background.addColorStop(0, '#343443');
  background.addColorStop(.55, '#192335');
  background.addColorStop(1, '#0f1424');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 320, h);
  for (let row = 0; row < 3; row++) {
    const y = 10 + row * 61;
    ctx.fillStyle = '#674934';
    ctx.fillRect(10, y + 54, 300, 4);
    ctx.fillStyle = '#ce9961';
    ctx.fillRect(10, y + 54, 300, 1);
    for (let col = 0; col < 4; col++) {
      const id = row * 4 + col;
      const x = 25 + col * 73;
      const piece = pieces[id];
      ctx.fillStyle = '#121725';
      ctx.fillRect(x - 1, y, 53, 53);
      if (piece.done) panel(ctx, x + 1, y + 2, 49, piece.cells, piece.paint);
      else {
        ctx.fillStyle = '#b4bfce';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(id + 1), x + 25, y + 32);
      }
      if (focus === id) {
        ctx.strokeStyle = '#ffe6ad';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, y - 1, 55, 55);
      }
    }
  }
  if (zoom) panel(ctx, 95, 201, 130, selected.cells, selected.paint);
}
