import { piers } from './piers.js';
import { edges, leg, minute, arrivalSummaries } from './network.js';
import { activity, completed } from './log.js';
import { nearby, displayTime } from './connections.js';

const islands = Object.keys(piers).filter(id => piers[id].island);
const fold = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

// Prefer the player's actual pier, even when it requires a transfer. For
// disconnected groups, suggest the closest reachable road departure. The
// distance to a road departure is not part of the estimated sailing time.
export function optionsFor(pos, time, state) {
  // nearby uses the same meeting distance as boarding, including the
  // separate Seongsan waiting hall. The first match is already the nearest.
  const departures = nearby(pos);
  const here = departures[0]?.metres <= 180 ? departures[0].id : undefined;
  const choices = new Map();
  // Every leg is reversible and runs again tomorrow. Once a search
  // reaches a port, departing there cannot reveal any other islands.
  // Keep the first (local or closest) departure for each connected group.
  for (const { id, metres } of departures) {
    if ((id !== here && piers[id].island) || choices.has(id)) continue;
    for (const trip of arrivalSummaries(id, time)) {
      // Mark other mainland departures in this group as covered.
      if (!piers[trip.to].island) {
        choices.set(trip.to, null);
        continue;
      }
      choices.set(trip.to, {
        origin: id, metres: id === here ? 0 : metres, local: id === here, end: trip.end, legs: trip.legs,
      });
    }
  }
  return islands.map(id => {
    let total = 0, done = 0;
    for (const route of edges(id)) {
      if (route.land) continue;
      total++;
      if (completed(state, id, route.to)) done++;
    }
    return {
      id, here: id === here, route: choices.get(id), done, total,
      visited: Number.isSafeInteger(state.visits[id]) && state.visits[id] > 0,
    };
  }).sort((a, b) => Number(b.here) - Number(a.here)
    || Number(Boolean(b.route?.local)) - Number(Boolean(a.route?.local))
    || (a.route?.metres ?? Infinity) - (b.route?.metres ?? Infinity)
    || (a.route?.end ?? Infinity) - (b.route?.end ?? Infinity));
}

// Cache translations only while this journal is mounted, and only for
// piers actually inspected by a search. Keep the native name in every locale.
function pierKeys(name) {
  const keys = Object.create(null);
  return id => {
    if (!keys[id]) {
      const native = fold(piers[id].name), local = fold(name(id));
      keys[id] = native === local ? native : native + '|' + local;
    }
    return keys[id];
  };
}

function term(text) {
  if (!/[\u1100-\u1112]/.test(text)) return key => key.includes(text);
  // A typed initial covers its 21 vowels and 28 endings. Encode every
  // other code unit literally so punctuation is never a pattern operator.
  let pattern = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0x1100 && code <= 0x1112) {
      const base = 0xac00 + (code - 0x1100) * 588;
      pattern += '[' + String.fromCharCode(base) + '-' + String.fromCharCode(base + 587) + ']';
    } else pattern += '\\u' + code.toString(16).padStart(4, '0');
  }
  const re = new RegExp(pattern);
  return key => re.test(key);
}

function queryTest(query) {
  const compact = fold(query);
  if (!compact) return null;
  if (compact.includes('|')) return () => false;
  const whole = term(compact);
  const words = query.trim().split(/\s+/);
  // Keep spaced spellings searchable as one name. When two names are
  // supplied, one must match the island and one a connected departure.
  const pair = words.length === 2 ? words.map(word => term(fold(word))) : null;
  return (row, key) => {
    const island = key(row.id);
    if (whole(island)) return true;
    const first = pair && pair[0](island), second = pair && pair[1](island);
    const linked = id => {
      const port = key(id);
      return whole(port) || (first && pair[1](port)) || (second && pair[0](port));
    };
    for (const edge of edges(row.id)) if (linked(edge.to)) return true;
    return !!row.route && !!linked(row.route.origin);
  };
}

function accepts(row, filter, test, key) {
  if (filter === 'new' && row.visited) return false;
  if (filter === 'seen' && !row.visited) return false;
  if (filter === 'local' && !row.route?.local) return false;
  if (filter === 'jobs' && row.done >= row.total) return false;
  return !test || test(row, key);
}

export function matches(row, filter, query, name) {
  return accepts(row, filter, queryTest(query), pierKeys(name));
}

function dateText(at) {
  const d = new Date(at);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}

export function islandAtlas(root, ui, ctx, state, { name, product, shifts, choose }) {
  const { title, note, group, button, text } = ui;
  const { t } = ctx, now = ctx.now();
  const rows = optionsFor(ctx.position(), minute(now), state);
  const count = rows.filter(r => r.visited).length;
  title(t('섬 도감') + '  ' + count + ' / ' + rows.length);
  note(t('부두별로 첫 방문을 기록해요.'));
  note(t('도착 예정 시각은 게임 속 추정치입니다.'));
  if (state.trip) note(t(leg(state.trip.from, state.trip.to).land
    ? '도착 선착장 반경 180m 안에서 방문을 확인하세요.' : '먼저 현재 여정에서 하선하세요.'));
  const suggestion = rows.find(row => !row.visited && row.route);
  if (suggestion && !state.trip) {
    button(t('다음 미방문 섬으로') + ' → ' + name(suggestion.id),
      () => choose(suggestion.route.origin, suggestion.id), root, true);
  }
  const query = document.createElement('input');
  query.type = 'search';
  query.maxLength = 60;
  query.value = '';
  query.placeholder = t('섬이나 연결 항구 검색');
  query.setAttribute('aria-label', query.placeholder);
  query.style.cssText = 'width:100%;box-sizing:border-box;min-height:44px;border:0;border-radius:10px;' +
    'padding:8px 10px;font-size:16px;color:var(--ink);background:var(--field)';
  root.append(query);
  let filter = 'all';
  const pageSize = 6;
  const filters = [
    ['all', t('섬 전체')], ['new', t('아직 못 가본 곳')], ['seen', t('방문한 곳')],
    ['local', t('지금 있는 항구에서 갈 수 있는 곳')], ['jobs', t('아직 배송할 곳이 있는 섬')],
  ];
  const picker = ui.select(filters, filter, t('섬 도감 필터'), id => {
    filter = id;
    update();
  });
  const status = note('');
  status.setAttribute('role', 'status');
  button(t('검색 초기화'), () => {
    query.value = '';
    picker.value = filter = 'all';
    update();
  });
  const nav = document.createElement('div');
  nav.style.cssText = 'display:flex;gap:8px';
  const list = document.createElement('div');
  root.append(nav);
  root.append(list);
  let page = 0, results = [];
  const previous = button(t('이전'), () => render(page - 1), nav);
  const next = button(t('다음'), () => render(page + 1), nav);
  function card(row) {
    const { id, route } = row;
    const panel = group(list);
    text((row.visited ? '✓ ' : '') + name(id), panel);
    if (row.visited) note(t('첫 방문일') + ' ' + dateText(state.visits[id]), panel);
    note(t(product[piers[id].cargo]) + ' / ' + t(shifts[activity(id, now)]), panel);
    note(t('배송 도장') + ' ' + row.done + ' / ' + row.total, panel);
    for (const e of edges(id)) {
      if (!e.land && completed(state, id, e.to)) note('✓ ' + t('배송 완료') + ' → ' + name(e.to), panel);
    }
    if (!state.trip && route) {
      note(t('추천 출발지') + ' ' + name(route.origin), panel);
      if (!route.local) note(t('출발지까지 직선거리') + ' ' + (route.metres / 1000).toFixed(1) + ' km', panel);
      note(t('이동 구간') + ' ' + route.legs + ' / ' + t('예상 도착') + ' ' + displayTime(route.end), panel);
      button(t('이 섬으로 가는 길'), () => choose(route.origin, id), panel);
    }
    if (!state.trip) button(t('여기에서 출발'), () => choose(id, null), panel);
  }
  // Keep the search field mounted during Korean IME composition. Only
  // build cards for the displayed page, even when the query matches all.
  function render(index) {
    const pages = Math.ceil(results.length / pageSize);
    page = Math.max(0, Math.min(index, pages - 1));
    nav.style.display = pages > 1 ? 'flex' : 'none';
    previous.disabled = page === 0;
    next.disabled = page + 1 >= pages;
    const start = page * pageSize;
    status.textContent = results.length
      ? (start + 1) + ' - ' + Math.min(start + pageSize, results.length) + ' / ' + results.length
      : t('방문 기록과 맞는 선착장이 없어요.');
    list.replaceChildren();
    results.slice(start, start + pageSize).forEach(card);
  }
  const key = pierKeys(name);
  function update() {
    const test = queryTest(query.value);
    results = rows.filter(row => accepts(row, filter, test, key));
    render(0);
  }
  query.oninput = update;
  update();
}
