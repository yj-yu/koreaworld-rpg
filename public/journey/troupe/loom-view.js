import { palette } from './patchwork.js';

function block(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function strand(ctx, x, y, w, h, dye, upright) {
  const gradient = ctx.createLinearGradient(x, y, x + (upright ? w : 0), y + (upright ? 0 : h));
  gradient.addColorStop(0, '#221727');
  gradient.addColorStop(.15, palette[dye][2]);
  gradient.addColorStop(.48, palette[dye][2]);
  gradient.addColorStop(.59, '#f0d998');
  gradient.addColorStop(.7, palette[dye][2]);
  gradient.addColorStop(1, '#211a24');
  block(ctx, x, y, w, h, gradient);
}

export function fabricSample(ctx, x, y, size, spec, state, back = false) {
  ctx.save();
  ctx.translate(x, y);
  const width = spec.warp.length * size;
  block(ctx, 0, 0, width, spec.rows.length * size, '#312337');
  for (let i = 0; i < spec.warp.length; i++) {
    const dye = spec.warp[back ? spec.warp.length - i - 1 : i];
    strand(ctx, (i + .15) * size, 0, size * .7, spec.rows.length * size, dye, true);
  }
  state.picks.forEach((pick, row) => {
    const top = row * size;
    strand(ctx, 0, top + .11 * size, width, size * .78, pick.dye, false);
    for (let i = 0; i < spec.warp.length; i++) {
      const col = back ? spec.warp.length - 1 - i : i;
      if (pick.raised[col] === back) continue;
      strand(ctx, (i + .15) * size, top, size * .7, size, spec.warp[col], true);
    }
  });
  ctx.restore();
}

function letter(ctx, x, y, text, size, ink) {
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function bar(ctx, x, y, w) {
  const wood = ctx.createLinearGradient(0, y, 0, y + 16);
  wood.addColorStop(0, '#f3c384');
  wood.addColorStop(.4, '#935339');
  wood.addColorStop(1, '#572d29');
  block(ctx, x, y, w, 16, wood);
  for (const end of [x + 7, x + w - 7]) {
    block(ctx, end - 3, y + 1, 6, 14, '#efb460');
    block(ctx, end - 2, y + 6, 4, 4, '#664231');
  }
}

export function loomDrawing(canvas, spec, state, pick, back) {
  const ctx = canvas.getContext('2d');
  const columns = spec.warp.length, rows = spec.rows.length;
  const side = Math.floor(Math.min(332 / columns, 415 / rows, 68));
  const w = columns * side, h = rows * side;
  const loomX = Math.round(211 - w / 2), chartX = Math.round(617 - w / 2);
  const top = 306 - h / 2, current = state.picks.length;
  const glow = ctx.createRadialGradient(218, 306, 35, 218, 306, 430);
  glow.addColorStop(0, '#874742');
  glow.addColorStop(1, '#241c36');
  block(ctx, 0, 0, 820, 598, glow);
  for (const x of [loomX, chartX]) {
    block(ctx, x - 13, top - 20, w + 26, h + 40, '#211826');
    bar(ctx, x - 22, top - 21, w + 44);
    bar(ctx, x - 22, top + h + 5, w + 44);
  }
  for (let i = 0; i < columns; i++) {
    const x = loomX + (i + .5) * side;
    const col = back ? columns - 1 - i : i;
    letter(ctx, x, top - 42, spec.shafts[col], 19, '#ffdfa2');
    letter(ctx, x, top + h + 43, spec.warp[col].toUpperCase(), 17, '#fff3db');
  }
  fabricSample(ctx, loomX, top, side, spec, state, back);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const x = chartX + side * i, y = top + side * j;
      const dye = spec.rows[j][i];
      block(ctx, x + 1, y + 1, side - 2, side - 2, dye === '.' ? '#544769' : palette[dye][2]);
      letter(ctx, x + side / 2, y + side / 2, dye.toUpperCase(), side * .47,
        ['y', 'w'].includes(dye) ? '#2c2241' : '#fff9dc');
      if (current === j && pick?.mismatch.includes(i)) {
        block(ctx, x + 3, y + side - 7, side - 6, 4, '#ffbfbf');
      }
    }
  }
  if (current < rows) {
    const y = top + current * side;
    if (pick) {
      const colours = back ? pick.back : pick.front;
      for (let i = 0; i < columns; i++) {
        const x = loomX + i * side;
        const at = back ? columns - 1 - i : i;
        block(ctx, x + 1, y + 1, side - 2, side - 2, palette[colours[i]][2]);
        const label = pick.loose.includes(at) ? '!' : colours[i].toUpperCase();
        letter(ctx, x + side / 2, y + side / 2, label, side * .46, 'wy'.includes(colours[i]) ? '#222238' : '#fff3e2');
      }
    }
    for (const x of [loomX, chartX]) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffe0a5';
      ctx.strokeRect(x - 3, y, w + 6, side);
    }
    letter(ctx, 410, y + side / 2, current % 2 ? '←' : '→', 25, '#ffe9bb');
  }
}
