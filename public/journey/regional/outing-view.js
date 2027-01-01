import { maxStops } from './plan.js';
import { outingOptions, searchOutings } from './outings.js';
import { readLog } from './log.js';

const titles = { delivery:'산지에서 섬까지', sea:'섬 나들이', walk:'걷기', cycle:'자전거 여행' };

export function timeText(value) {
  const pad = n => String(n).padStart(2, '0');
  const days = Math.floor(value / 1440);
  return pad(Math.floor(value / 60) % 24) + ':' + pad(value % 60) + (days ? ' (+' + days + ')' : '');
}

function details(item, t, distanceText) {
  const lines = [];
  if (item.distance > 0 && Number.isFinite(item.distance)) {
    lines.push(t('첫 장소까지 직선거리') + ' ' + distanceText(item.distance));
  }
  if (item.goods) {
    lines.push(item.goods.map(name => t(name)).join(', '));
    lines.push(t('선박 이동 예상') + ' ' + item.minutes + ' ' + t('분'));
    lines.push(t('산지에서 물량과 기한을 확인하세요.'));
  }
  if (item.blocked) {
    lines.push(t('기상으로 운항 보류'));
  } else if (item.visit) {
    const times = trip => timeText(trip.start) + ' → ' + timeText(trip.end);
    lines.push(t('가는 배 예상') + ' ' + times(item.visit));
    lines.push(t('오는 배 예상') + ' ' + times(item.home));
    lines.push(t(item.sameDay ? '당일 귀환 가능' : '귀환은 다음 날 이후'));
  }
  if (item.metres) lines.push(distanceText(item.metres) + ' / ↑ ' + item.gain + ' m / ' + t('전망대') + ' ' + item.views);
  return lines;
}

export function createPicker({ ctx, index, rows, el, button, dim, flex, field, distanceText, append }) {
  const { t } = ctx;
  const perPage = 3;
  let mode = '', query = '', fresh = false;
  return function render(root, ids) {
    const options = outingOptions({ rows, slots:maxStops - ids.length, time:ctx.now(), weather:ctx.game?.weather });
    const recent = readLog(ctx.active());
    const origin = ctx.position();
    const controls = el('div', '', flex);
    const select = el('select', '', field + ';min-width:0');
    select.setAttribute('aria-label', t('추천 일정 종류'));
    for (const [key, name] of Object.entries({ '':'전체', ...titles })) {
      const opt = el('option', t(name));
      opt.value = key;
      select.append(opt);
    }
    select.value = mode;
    const filter = el('input', '', field + ';min-width:0');
    filter.type = 'search';
    filter.maxLength = 60;
    filter.placeholder = t('지명이나 품목');
    filter.setAttribute('aria-label', filter.placeholder);
    filter.value = query;
    controls.append(select, filter);
    const toggles = el('div', '', flex);
    const skip = button(t('최근 방문 제외'), () => {
      fresh = !fresh;
      refresh();
    });
    skip.disabled = !recent?.length;
    const reload = button(t('다시 계산'), () => {
      root.replaceChildren();
      render(root, ids);
    });
    toggles.append(skip, reload);
    const count = el('div', '', dim);
    count.setAttribute('role', 'status');
    const results = el('div');
    root.append(controls, toggles, count, results);

    function show(items, page) {
      results.replaceChildren();
      const visible = items.slice(page * perPage, (page + 1) * perPage);
      if (visible.some(item => item.kind === 'sea')) {
        results.append(el('p', t('게임 시각 기준으로 30분 머문 뒤 돌아오는 예시예요. 돌아오는 배는 담지 않아요.'), dim));
      }
      for (const item of visible) {
        const card = el('article', '', 'padding:12px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere');
        const names = item.points.map(p => t(p.name) + p.suffix).join(' → ');
        card.append(el('div', t(titles[item.kind]), dim), el('strong', names));
        for (const text of details(item, t, distanceText)) card.append(el('div', text, dim));
        if (item.metres && item.ids.length > 1) {
          card.append(el('div', t('같은 코스의 연속 구간이에요. 실제 이동 전 구간별 연결을 확인하세요.'), dim));
        }
        const save = button(t('일정에 추가') + ' (+' + item.append.length + ')', () => {
          if (root.contains(card)) append(item.append);
        }, true);
        save.style.marginTop = '8px';
        save.setAttribute('aria-label', t('일정에 추가') + ' ' + names);
        card.append(save);
        results.append(card);
      }
      if (items.length > perPage) {
        const nav = el('div', '', flex);
        const before = button(t('이전'), () => show(items, page - 1));
        const after = button(t('다음'), () => show(items, page + 1));
        before.disabled = page === 0;
        after.disabled = (page + 1) * perPage >= items.length;
        nav.append(before, el('span', (page + 1) + '/' + Math.ceil(items.length / perPage)), after);
        results.append(nav);
      }
    }

    function refresh() {
      skip.setAttribute('aria-pressed', String(fresh));
      skip.textContent = (fresh ? '✓ ' : '') + t('최근 방문 제외');
      const matches = searchOutings(options, { index, ids, origin, recent, t, mode, query, fresh });
      count.textContent = matches.length
        ? t(ids.length ? '마지막 장소에서 가까운 순' : '현재 위치에서 가까운 순') + ' / ' + matches.length
        : t('남은 자리에 맞는 일정이 없어요. 검색 조건을 바꿔 보세요.');
      show(matches, 0);
    }
    select.onchange = () => { mode = select.value; refresh(); };
    filter.oninput = () => { query = filter.value; refresh(); };
    refresh();
  };
}
