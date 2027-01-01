import { projector } from './festival-film.js';
import { lookup } from './venues.js';
import { label } from './ledger.js';

function caption(ctx, x, y, text, size, max, colour = '#422338') {
  ctx.fillStyle = colour;
  ctx.font = 'bold ' + size + 'px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, max);
}

function border(ctx, height) {
  ctx.fillStyle = '#291e35';
  ctx.fillRect(0, 0, 1280, height);
  ctx.fillStyle = '#f8e7c2';
  ctx.fillRect(26, 26, 1228, height - 52);
  ctx.strokeStyle = '#b05447';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, 1200, height - 80);
  for (let x = 52; x < 1240; x += 18) {
    ctx.fillStyle = '#d5b98b';
    ctx.fillRect(x, 190, 8, 2);
    ctx.fillRect(x, height - 163, 8, 2);
  }
  for (const x of [24, 1256]) for (const y of [191, height - 162]) {
    ctx.fillStyle = '#291e35';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A local keepsake without the ticket payload. Every thumbnail uses
// the same frame sampler as playback at a deterministic scene time.
export function souvenirSheet(work, timeline, t) {
  const page = document.createElement('canvas');
  const clips = timeline.shots.filter(s => s.clip);
  const rows = Math.ceil(clips.length / 2);
  page.width = 1280;
  page.height = 400 + rows * 420;
  page.setAttribute('aria-label', t(...work.call.title));
  const ctx = page.getContext('2d');
  border(ctx, page.height);
  caption(ctx, 75, 82, t('순회 그림자극단 / 초청 상영', 'Touring shadow theatre / Festival screening'), 26, 900);
  caption(ctx, 75, 141, t(...work.call.title), 48, 900);
  caption(ctx, 1002, 115, '★'.repeat(work.review.stars), 52, 200, '#984338');
  const film = document.createElement('canvas');
  film.width = 960;
  film.height = 540;
  const paint = projector(film, work, t);
  clips.forEach((shot, i) => {
    const x = 76 + i % 2 * 580, y = 225 + 420 * Math.floor(i / 2);
    const { row, town } = shot.clip;
    const part = shot.type === 'gallery' || shot.type === 'march' ? .83 : .55;
    paint(timeline.sample(shot.start + shot.length * part));
    ctx.fillStyle = '#39263b';
    ctx.fillRect(x, y, 548, 315);
    ctx.drawImage(film, x + 6, y + 6, 536, 302);
    caption(ctx, x, y + 346, (i + 1) + ' / ' + t(...lookup.get(town).city) + ' / ' +
      t('순회일 ', 'Day ') + row.day, 26, 540, '#914136');
    caption(ctx, x, y + 378, label(t, row), 23, 540);
  });
  if (clips.length % 2) {
    const y = 225 + 420 * (rows - 1);
    ctx.fillStyle = '#ead6ad';
    ctx.fillRect(656, y, 548, 315);
    const towns = [...work.review.places].map(id => t(...lookup.get(id).city));
    caption(ctx, 700, y + 88, towns.join(' / '), 29, 462);
    caption(ctx, 700, y + 155, t('관객 합계 ', 'Total guests ') + work.review.guests, 35, 462);
    caption(ctx, 700, y + 222, t('순회 시작 월 ', 'Starting month ') + work.state.month, 24, 462);
  }
  caption(ctx, 75, page.height - 105, t(...work.call.endings[work.review.stars - 1]), 28, 1120);
  caption(ctx, 75, page.height - 63, 'KO-OP / ' + work.call.id.toUpperCase(), 18, 1000, '#9b5747');
  return page;
}
