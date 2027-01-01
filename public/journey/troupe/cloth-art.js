import { palette } from './patchwork.js';

function thread(ctx, x, y, u, v, colour, weight, dash = []) {
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.lineWidth = weight;
  ctx.strokeStyle = colour;
  ctx.stroke();
  ctx.setLineDash([]);
}

function fabric(ctx, x, y, side, piece, label) {
  const colour = palette[piece.dye][2];
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, side, side);
  const glow = ctx.createLinearGradient(x, y, x + side, y + side);
  glow.addColorStop(0, '#ffffff18');
  glow.addColorStop(.52, '#fff0be36');
  glow.addColorStop(1, '#29152830');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, side, side);
  const spacing = side / 10;
  for (let i = 1; i < 10; i++) {
    const offset = spacing * i;
    thread(ctx, x + offset, y, x + offset, y + side, '#fff8ce33', .65);
    thread(ctx, x, y + offset, x + side, y + offset, '#291a4326', .7);
  }
  if (!label) return;
  ctx.fillStyle = ['y', 'w'].includes(piece.dye) ? '#392539' : '#fff7dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + side * .44 + 'px serif';
  ctx.fillText(piece.letter.toUpperCase(), x + side / 2, y + side * .54);
}

export function clothGrid(ctx, pattern, state, side, labels, ghost = null) {
  const { board } = state;
  const { width, marks, slots, pieces } = pattern;
  ctx.save();
  for (const i of slots) {
    const x = i % width * side, y = Math.floor(i / width) * side;
    if (board[i] >= 0) {
      fabric(ctx, x, y, side, pieces[board[i]], labels);
      continue;
    }
    ctx.fillStyle = '#433851';
    ctx.fillRect(x + 1, y + 1, side - 2, side - 2);
    const dye = marks[i];
    if (dye === '.') continue;
    ctx.save();
    ctx.translate(x + side / 2, y + side / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = palette[dye][2];
    ctx.fillRect(-side / 4, -side / 4, side / 2, side / 2);
    ctx.strokeStyle = '#fbead5';
    ctx.lineWidth = 1;
    ctx.strokeRect(-side / 4, -side / 4, side / 2, side / 2);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#281a27';
    ctx.lineWidth = 3;
    ctx.font = 'bold ' + side * .27 + 'px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.strokeText(dye.toUpperCase(), x + side / 2, y + side / 2);
    ctx.fillText(dye.toUpperCase(), x + side / 2, y + side / 2);
  }
  for (const i of slots) {
    const p = board[i];
    if (p < 0) continue;
    const x = i % width * side, y = Math.floor(i / width) * side;
    const near = i % width;
    const lines = [
      [near ? board[i - 1] : -1, 0, 0, 0, 1],
      [near < width - 1 ? board[i + 1] : -1, 1, 0, 1, 1],
      [board[i - width], 0, 0, 1, 0],
      [board[i + width], 0, 1, 1, 1],
    ];
    for (const [other, a, b, c, d] of lines) {
      if (other === p) continue;
      const point = [x + side * a, y + side * b, x + side * c, y + side * d];
      thread(ctx, ...point, '#271525ab', side * .055);
      thread(ctx, ...point, '#ffefbb', side * .018, [side * .075, side * .05]);
    }
  }
  if (labels) for (const { a, b, split } of pattern.edges) {
    const x = ((a % width + b % width) / 2 + .5) * side;
    const y = ((Math.floor(a / width) + Math.floor(b / width)) / 2 + .5) * side;
    const horizontal = (Math.abs(a - b) === 1) !== split;
    const dx = horizontal ? side * .32 : 0, dy = horizontal ? 0 : side * .32;
    thread(ctx, x - dx, y - dy, x + dx, y + dy, '#1e1830', .12 * side);
    thread(ctx, x - dx, y - dy, x + dx, y + dy,
      split ? '#ffc653' : '#ffffff', .06 * side, split ? [.10 * side, .08 * side] : []);
  }
  if (ghost) for (const at of ghost.cells) {
    const x = at % width * side, y = Math.floor(at / width) * side;
    ctx.fillStyle = '#a3ffea52';
    ctx.fillRect(x, y, side, side);
    ctx.strokeStyle = '#93ffe7';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 3, y + 3, side - 6, side - 6);
  }
  ctx.restore();
}

export function drawing(canvas, pattern, state, ghost) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#211f34';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const side = Math.min((canvas.width - 28) / pattern.width, (canvas.height - 28) / pattern.height);
  const x = (canvas.width - side * pattern.width) / 2, y = (canvas.height - side * pattern.height) / 2;
  ctx.save();
  ctx.translate(x, y);
  clothGrid(ctx, pattern, state, side, true, ghost);
  ctx.restore();
  return (u, v) => {
    const col = Math.floor((u - x) / side), row = Math.floor((v - y) / side);
    if (row < 0 || col < 0 || col >= pattern.width || row >= pattern.height) return -1;
    return row * pattern.width + col;
  };
}

const curtains = new WeakMap();
export function hangCloth(ctx, curtain, tick) {
  const pattern = curtain.order.pattern;
  const width = 84, height = width * pattern.height / pattern.width;
  let texture = curtains.get(curtain);
  if (!texture) {
    texture = document.createElement('canvas');
    texture.width = pattern.width * 48;
    texture.height = pattern.height * 48;
    clothGrid(texture.getContext('2d'), pattern, curtain.state, 48, false);
    curtains.set(curtain, texture);
  }
  for (const left of [true, false]) {
    ctx.save();
    ctx.translate(left ? 22 : 778, 30);
    if (!left) ctx.scale(-1, 1);
    ctx.transform(1, 0, Math.sin(tick / 780) * .035, 1, 0, 0);
    ctx.drawImage(texture, 0, 0, width, height);
    for (let n = 0; n < 5; n++) {
      const x = (n + .5) * width / 5;
      thread(ctx, x, height, x, height + 12, '#efa846', 2);
      ctx.fillStyle = '#932f33';
      ctx.fillRect(x - 2, height + 9, 4, 7);
    }
    ctx.restore();
  }
}
