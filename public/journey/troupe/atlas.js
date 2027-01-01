import { favourites } from './circuit.js';
import { element, select, button } from '../directory-controls.js';
import { houses, lookup, lines, transport, forecasts, weather, opens, days } from './venues.js';
import { routes, follow } from './connections.js';
import { plays } from './repertoire.js';

const palette = { train: '#adbde5', ship: '#68d0d5', bus: '#b38c84' };

function track(ctx, a, b, color, width, dashed) {
  const p = lookup.get(a);
  const q = lookup.get(b);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(q.x, q.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [10, 8] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function draw(ctx, t, tour, target, route) {
  const bg = ctx.createLinearGradient(0, 0, 0, 780);
  bg.addColorStop(0, '#2f293f');
  bg.addColorStop(1, '#122f41');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 700, 780);
  for (const { a, b, mode } of lines) track(ctx, a, b, palette[mode], mode === 'train' ? 5 : 3, mode === 'ship');
  for (const row of tour.log) if (row.to) track(ctx, row.from, row.to, '#7ee5bd', 7);
  let at = tour.at;
  for (const step of route?.steps || []) {
    if (step === 'mend') continue;
    const next = step.slice(3);
    track(ctx, at, next, '#ffc572', 10);
    at = next;
  }
  ctx.font = 'bold 25px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const venue of houses) {
    const { id, x, y } = venue;
    const here = tour.at === id;
    const selected = target === id;
    const done = tour.shows.some(row => row.at === id);
    if (selected) {
      ctx.strokeStyle = '#ffbf74';
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 22, y - 22, 44, 44);
    }
    ctx.beginPath();
    ctx.arc(x, y, here ? 17 : 12, 0, Math.PI * 2);
    ctx.fillStyle = here ? '#ffcf7c' : done ? '#78eabb' : '#262536';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffefd4';
    ctx.stroke();
    if (here || done) {
      ctx.fillStyle = '#32253a';
      ctx.fillText(here ? '◆' : '★', x, y);
    }
    const label = t(...venue.city);
    const dx = id === 'mill' ? -41 : id === 'ridge' ? 31 : id === 'sun' ? 23 : 0;
    const dy = ['arch', 'pier', 'pine', 'mill', 'loom', 'cliff'].includes(id) ? -41 : 41;
    ctx.strokeStyle = '#242235';
    ctx.lineWidth = 9;
    ctx.strokeText(label, x + dx, y + dy);
    ctx.fillStyle = selected ? '#ffc572' : '#fff5db';
    ctx.fillText(label, x + dx, y + dy);
  }
}

export function atlas(root, t, accept) {
  const panel = element('details', root, null, 'st-atlas');
  element('summary', panel, t('순회 지도와 경로 예약', 'Tour map and trip booking'));
  element('p', panel, t('도시를 누르거나 목록에서 고르세요. 별은 공연한 곳, 금빛 선은 예정 경로입니다.',
    'Tap a city or use the list. Stars mark performed venues and gold shows the planned route.'));
  const layout = element('div', panel, null, 'st-atlas-layout');
  const side = element('div', layout);
  const map = element('canvas', side);
  map.width = 1400;
  map.height = 1560;
  map.setAttribute('role', 'img');
  const ctx = map.getContext('2d');
  ctx.scale(2, 2);
  for (const [mode, vehicle] of Object.entries(transport)) {
    const label = element('small', side, ' ━ ' + t(...vehicle.title) + ' ');
    label.style.color = palette[mode];
  }
  const controls = element('div', layout, null, 'st-record');
  const destination = select(controls, houses.map(house => [house.id, t(...house.city) + ' / ' + t(...house.title)]));
  destination.setAttribute('aria-label', t('도착 도시', 'Destination'));
  const method = select(controls, [
    ['fast', t('최단 시간', 'Earliest arrival')],
    ['cheap', t('최저 교통비', 'Lowest fare')],
    ['show', t('첫 공연일까지 정비 포함', 'First show night with repairs')],
  ]);
  method.setAttribute('aria-label', t('이동 기준', 'Route priority'));
  const blurb = element('p', controls);
  const request = element('strong', controls);
  const dates = element('div', controls, null, 'st-dates');
  const sequence = element('ol', controls);
  const amount = element('output', controls);
  const confirm = button(controls, '', () => {
    if (!planned) return;
    const next = planned;
    panel.open = false;
    accept(next);
  });
  element('small', controls, t('현재 가진 돈으로 이동합니다. 공연은 도착 후 직접 시작하세요.',
    'Travel with current funds. Start the performance yourself after arrival.'));
  let tour, options, planned;
  function render() {
    if (!panel.open || !tour) return;
    // A selection can precede the queued toggle event on a freshly opened map.
    options ??= routes(tour);
    const venue = lookup.get(destination.value);
    const chosen = options.get(venue.id)?.[method.value];
    planned = chosen ? follow(tour, chosen, method.value === 'show') : null;
    draw(ctx, t, tour, venue.id, chosen);
    map.setAttribute('aria-label', t(...lookup.get(tour.at).city) + ' → ' + t(...venue.city));
    blurb.textContent = t(...venue.welcome);
    request.textContent = favourites(venue).map(i => t(...plays[i].title)).join(' / ') + ' / ' + venue.seats + t('석', ' seats');
    dates.replaceChildren();
    for (let day = tour.day; day <= days; day++) {
      const active = opens(venue, day);
      const tile = element('span', dates, day + (active ? ' ★' : ''), active ? 'st-night' : '');
      element('small', tile, t(...forecasts[weather(venue, tour.month, day)]));
      if (planned?.day === day) tile.setAttribute('aria-current', 'date');
    }
    sequence.replaceChildren();
    for (const row of planned?.log.slice(tour.log.length) || []) {
      const label = row.to ? t(...transport[row.mode].title) + ' → ' + t(...lookup.get(row.to).city) +
        (row.delay ? t(' / 강풍으로 하루 지연', ' / One day wind delay') : '') : t('휴식과 수선', 'Rest and mend');
      element('li', sequence, row.day + ' / ' + label);
    }
    confirm.disabled = !planned || planned.day === tour.day;
    confirm.textContent = t('이 일정으로 이동', 'Travel as planned');
    amount.textContent = planned ? t('도착일 ', 'Ready on day ') + planned.day + t(' / 비용 ', ' / Fare ') +
      chosen.cost + t(' / 도착 시 마모 ', ' / Wear on arrival ') + planned.wear :
      t('남은 기간과 예산으로는 어렵습니다.', 'Out of reach with the remaining time or budget.');
  }
  map.onclick = event => {
    const r = map.getBoundingClientRect();
    const x = (event.clientX - r.left) * 700 / r.width;
    const y = (event.clientY - r.top) * 780 / r.height;
    let distance = 65;
    for (const house of houses) {
      const d = Math.hypot(x - house.x, y - house.y);
      if (d < distance) {
        destination.value = house.id;
        distance = d;
      }
    }
    render();
  };
  destination.onchange = method.onchange = render;
  panel.ontoggle = render;
  return state => {
    if (!tour) destination.value = state.at;
    tour = state;
    options = planned = null;
    render();
  };
}
