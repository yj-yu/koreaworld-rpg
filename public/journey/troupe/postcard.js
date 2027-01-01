import { lookup } from './venues.js';
import { seasons } from './residencies.js';
import { workers } from './roster.js';

function thread(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 90, y);
  ctx.bezierCurveTo(x - 63, y - 110, x + 63, y + 110, x + 90, y);
  ctx.stroke();
}
function bead(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
function seal(ctx, x, y, card, stop, ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((stop.day % 5 - 2) * .035);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(-84, -78, 168, 156);
  ctx.strokeRect(-78, -72, 156, 144);
  ctx.beginPath();
  ctx.rect(-77, -71, 154, 142);
  ctx.clip();
  if (card.id === 'glass') {
    for (let i = 0; i < 3; i++) {
      const x = -45 + 45 * i;
      const y = (stop.day * 29 + i * 13) % 50 - 25;
      ctx.beginPath();
      ctx.moveTo(x, -80);
      ctx.lineTo(x, y);
      ctx.stroke();
      bead(ctx, x, y, 15 + i * 2, i < stop.stars ? '#e78a5d' : '#f7df9a');
      bead(ctx, x - 4, y - 7, 3.5, '#fff5cf');
    }
  } else if (card.id === 'quilt') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      ctx.fillStyle = ['#ce7648', '#527683', '#fbdf99', '#c94d4c'][(i + j * stop.stars) % 4];
      const u = i * 40 - 80, v = j * 40 - 80;
      ctx.fillRect(u, v, 39, 39);
      ctx.fillStyle = '#ffefb4';
      ctx.beginPath();
      ctx.moveTo(u + 2, v + 36);
      ctx.lineTo(u + 36, v + 2);
      ctx.lineTo(u + 36, v + 36);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 7; i++) thread(ctx, 0, i * 18 - 55, i % 2 ? '#347277' : '#4a5376');
    ctx.strokeStyle = ink;
    for (let i = 0; i < stop.stars; i++) bead(ctx, 42 * i - 42, -33 + 27 * i, 7, '#fa9b46');
  }
  ctx.restore();
}

export function postcard(canvas, t, card) {
  const story = seasons.get(card.id);
  const ctx = canvas.getContext('2d');
  const ink = ['#663539', '#43305a', '#243956'][card.ending];
  ctx.fillStyle = '#fcdd9a';
  ctx.fillRect(0, 0, 800, 450);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 768, 418);
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(t(...story.name), 400, 76, 710);
  for (const [i, stop] of card.stops.entries()) {
    const x = 160 + 240 * i;
    seal(ctx, x, 198, card, stop, ink);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(t(...lookup.get(stop.at).city), x, 319, 212);
    ctx.fillText('★'.repeat(stop.stars), x, 353);
  }
  ctx.font = '22px sans-serif';
  const names = story.leads.map(id => t(...workers.get(id).name)).join(' + ');
  ctx.fillText(names + ' / ' + card.date + t('월', '') + ' / ' + card.score, 400, 407, 710);
  canvas.setAttribute('aria-label', t(...story.name) + ' / ' + t(...story.endings[card.ending]));
}
