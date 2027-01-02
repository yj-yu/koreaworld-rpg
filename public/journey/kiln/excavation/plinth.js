import { drawPlate } from './porcelain.js';
import { themes, trail } from './curation.js';

function caption(ctx, label, x, y, size, color, width) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y, width);
}

function cabinet(ctx, x, y, r) {
  const light = ctx.createRadialGradient(x, y - r * .7, 0, x, y, r * 1.25);
  light.addColorStop(0, '#536a68');
  light.addColorStop(.55, '#213e47');
  light.addColorStop(1, '#0d2029');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, 2 * r, 2 * r + 48, [r, r, 8, 8]);
  ctx.fill();
  ctx.strokeStyle = '#ad956a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#9a805b';
  ctx.fillRect(x - r - 6, y + r + 48, 2 * r + 12, 5);
}

function display(ctx, item, x, y, r, i, t) {
  cabinet(ctx, x, y, r);
  const dish = document.createElement('canvas');
  dish.width = dish.height = Math.ceil(2.4 * r);
  drawPlate(dish, item.game.puzzle, item.game.layout, -1, false);
  ctx.save();
  ctx.shadowOffsetY = 8;
  ctx.shadowColor = '#07111d';
  ctx.shadowBlur = 12;
  ctx.drawImage(dish, x - r * 1.1, y - r * 1.1, 2.2 * r, 2.2 * r);
  ctx.restore();
  caption(ctx, (i + 1) + '   ' + t(...item.name), x, y + r + 13, 22, '#fff6df', 2 * r - 12);
  caption(ctx, t(...item.origin) + '   /   ' + (item.depth + 1), x, y + r + 37, 16, '#bfd8d2', 2 * r - 12);
}

export function printShow(canvas, t, items, theme) {
  const columns = Math.min(items.length, 3);
  const rows = Math.ceil(items.length / 3);
  const radius = [0, 245, 185, 142][columns];
  const width = 1080;
  const height = 204 + (radius * 2 + 96) * rows;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#16323d');
  paper.addColorStop(.48, '#244753');
  paper.addColorStop(1, '#091727');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#bda978';
  ctx.lineWidth = 2;
  ctx.strokeRect(17, 17, width - 34, height - 34);
  ctx.strokeRect(24, 24, width - 48, height - 48);
  const title = t(...themes[theme]);
  caption(ctx, t('달그릇 공방   /   출토품 특별전', 'MOONWARE    /    EXCAVATION SPECIAL'), width / 2, 68, 18, '#c8ba92', width - 90);
  caption(ctx, title, width / 2, 121, 38, '#fcf2d9', width - 120);
  items.forEach((item, i) => {
    const x = 48 + (trail[i] % 3 + .5) * (width - 96) / columns;
    const y = 157 + radius + Math.floor(i / 3) * (radius * 2 + 96);
    display(ctx, item, x, y, radius, i, t);
  });
  caption(ctx, t('게임 속 가상 전시', 'A fictional exhibition in KoreaWorld'), width / 2, height - 43, 16, '#bdc9c7', width - 80);
  canvas.setAttribute('aria-label', [title, ...items.map(item => t(...item.name))].join(' / '));
}
