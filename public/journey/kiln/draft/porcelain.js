import { form, hue } from './rules.js';
import { element, button } from '../../directory-controls.js';

const palettes = [
  ['#faf5e4', '#b6bfda', '#364f8b'],
  ['#ffe2a8', '#c17c50', '#702f32'],
  ['#b3f5df', '#5bafa3', '#16495a'],
];
const contours = [
  'M12 42 Q17 75 40 78 L39 83 L61 83 L60 78 Q83 75 88 42 Z',
  'M40 16 L42 41 C42 49 19 52 26 70 Q28 81 39 84 L61 84 Q72 81 74 70 C81 52 58 49 58 41 L60 16 Z',
  'M29 28 Q12 39 19 63 Q22 76 34 83 L66 83 Q78 76 81 63 Q88 39 71 28 Z',
];

function oval(ctx, x, y, width, height, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function vessel(ctx, piece) {
  const silhouette = form(piece), color = hue(piece);
  const [light, mid, dark] = palettes[color];
  const rim = [42, 16, 28][silhouette];
  const radius = [38, 11, 22][silhouette];
  oval(ctx, 51, 86, 34, 5, '#040b125e');
  const outline = new Path2D(contours[silhouette]);
  const glaze = ctx.createLinearGradient(16, 0, 86, 0);
  for (const [offset, tint] of [[0, mid], [0.32, light], [0.65, mid], [1, dark]]) glaze.addColorStop(offset, tint);
  ctx.fillStyle = glaze;
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.5;
  for (const y of [48, 71]) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.quadraticCurveTo(50, y + 9, 90, y);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = 22 + i * 14;
    const y = 64 - (i - 2) ** 2;
    if (color === 0) {
      for (let petal = 0; petal < 5; petal++) {
        const a = petal * 2 * Math.PI / 5;
        oval(ctx, x + Math.sin(a) * 3.5, y + Math.cos(a) * 3.5, 2, 2, dark);
      }
    } else if (color === 1) {
      ctx.beginPath();
      ctx.moveTo(x - 7, y + 3);
      ctx.lineTo(x, y - 4);
      ctx.lineTo(x + 7, y + 3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y + 2, 6, Math.PI, 2 * Math.PI);
      ctx.stroke();
      oval(ctx, x, y + 1, 2, 2, dark);
    }
  }
  ctx.restore();
  oval(ctx, 50, rim, radius + 1, radius * 0.19 + 1, light);
  oval(ctx, 50, rim, radius - 2, radius * 0.16, dark);
  oval(ctx, 50, rim + 1, radius * 0.8, radius * 0.1, mid);
}

export function portrait(parent, piece, label) {
  const canvas = element('canvas', parent);
  canvas.width = canvas.height = 160;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const ctx = canvas.getContext('2d');
  ctx.scale(1.6, 1.6);
  vessel(ctx, piece);
}

export function shelf(parent, board, exhibit, words, choose, focus = [], ghost = null) {
  const grid = element('div', parent, null, 'kc-draft-grid');
  board.forEach((piece, cell) => {
    const star = exhibit.focus.includes(cell);
    const value = piece ?? (ghost?.cell === cell ? (ghost.piece ?? null) : null);
    const tile = choose ? button(grid, '', () => choose(cell)) : element('div', grid);
    if (choose) tile.disabled = piece !== null;
    if (focus.includes(cell)) tile.classList.add('kc-spot');
    if (value !== null) {
      portrait(tile, value, words.piece(value));
      if (piece === null) tile.classList.add('kc-ghost');
    }
    const tag = words.cell(cell) + (star ? ' ★' : '');
    element('small', tile, tag);
    tile.setAttribute('aria-label', tag + ' / ' + (value === null ? words.empty : words.piece(value)));
  });
  return grid;
}
