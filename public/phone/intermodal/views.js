export const tr = (ko, en) => globalThis.__i18n?.on ? en : ko;
const pad = n => String(n).padStart(2, '0');
export const clock = minute => (minute >= 1440 ? '+1 ' : '') +
  pad(Math.floor(minute / 60) % 24) + ':' + pad(minute % 60);
const distance = n => n < 1000 ? Math.round(n) + ' m' : (n / 1000).toFixed(1) + ' km';
const weekdays = () => tr('월 화 수 목 금 토 일', 'Mon Tue Wed Thu Fri Sat Sun').split(' ');
const pair = (a, b) => '<div class="two">' + a + b + '</div>';

export function stationList(data, { P, nm }) {
  return data.stops.map(([name, x, z], id) => {
    const rail = id >= data.modes[1].base;
    const label = nm(name) + (rail ? tr('역', ' Station') : '');
    const kind = rail ? tr('철도', 'Rail') : tr('시외버스', 'Coach');
    return { id, name, x, z, label, kind, icon: rail ? '🚆' : '🚌',
      meters: Math.hypot(x - P.x, z - P.z) };
  });
}

export function picker(list, state, ui) {
  const { match, norm, esc } = ui;
  const query = norm(state.text);
  const other = state.pick === 'to' ? state.from : state.to;
  const matches = list.filter(s => s.id !== other &&
    match(s.name + (s.icon === '🚆' ? '역' : '') + ' ' + s.label + ' ' + s.kind, query));
  const rank = s => !query ? 0 : [s.name, s.label].some(v => norm(v) === query) ? 0 : 1;
  matches.sort((a, b) => rank(a) - rank(b) || a.meters - b.meters);
  if (!matches.length) return ui.note(tr('이름이나 초성을 다시 확인하세요.', 'Try another station name.'));
  return matches.slice(0, state.count).map(s =>
    '<button class=row data-stop="' + s.id + '"><span class=e>' + s.icon +
    '</span><span class=t><b>' + esc(s.label) + '</b><small>' + s.kind +
    '</small></span><span class=r>' + distance(s.meters) + '</span></button>').join('') +
    (matches.length > state.count ? '<button class="btn k" data-more>' +
      tr('더 보기', 'More') + ' (' + state.count + '/' + matches.length + ')</button>' : '');
}

export function form(list, state, ui, actions) {
  const { card, row, esc, btn, m, A } = ui;
  const stop = (key, label) => {
    const s = list[state[key]];
    return '<div data-pick="' + key + '">' + row(s?.icon || '◎', s?.label ||
      tr('역 또는 터미널 찾기', 'Find a station or terminal'),
      label + (s ? ' / ' + s.kind : ''), s ? distance(s.meters) : '›', () => actions.pick(key)) + '</div>';
  };
  const controls = (name, label, values) => '<label>' + label +
    '<select style="width:100%;padding:8px 3px;background:#29364c;color:white;border-radius:9px;border:0" data-choice="' + name + '">' +
    values.map(([v, t]) => '<option value="' + v + '"' + (state[name] === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
  const day = controls('weekday', tr('요일', 'Day'), weekdays().map((v, i) => [i, v]));
  const time = '<label>' + tr('출발 시각', 'Leave at') +
    '<input style="color-scheme:dark;min-width:0" type=time data-time value="' + clock(state.minute) + '"></label>';
  const changes = controls('transfers', tr('환승', 'Changes'), [0, 1, 2, 3].map(n =>
    [n, n ? tr('최대 ' + n + '회', 'Up to ' + n) : tr('직통', 'Direct')]));
  const walks = controls('maxWalk', tr('환승 도보', 'Walk limit'), [0, 250, 500, 750].map(n =>
    [n, n ? n + ' m' : tr('같은 역만', 'Same stop')]));
  return card(tr('어디로 갈까요?', 'Where to?'),
    stop('from', tr('출발', 'From')) + stop('to', tr('도착', 'To')) +
    pair(btn(tr('출발지와 교환', 'Swap'), actions.swap, 'k', state.to == null),
      btn(tr('가까운 출발지', 'Nearest'), actions.nearest, 'k'))) +
    card(tr('여행 조건', 'Journey options'),
      '<div style="display:grid;grid-template-columns:2fr 3fr;gap:6px">' + day + time + changes + walks + '</div>' +
      '<button data-plan class=btn data-k=' + A(actions.run) + (state.to == null ? ' disabled' : '') + '>' +
      tr('경로 검색', 'Find routes') + '</button>' +
      btn(tr('출발지 시간표', 'Departure board'), () => actions.board(), 'k') +
      pair(btn(tr('여객선 항구', 'Ferry ports'), actions.ports, 'k'), btn(tr('방문 기록', 'Travel log'), actions.journal, 'k')) +
      pair(btn(tr('현재 시각', 'Game time'), actions.now, 'k'), btn(tr('자료 출처', 'Sources'), actions.sources, 'k')) +
      m(tr('게임용 과거 시각표 / 버스 시간 추정 포함', 'Historical game timetable / includes bus estimates')));
}

export function results(list, state, ui, actions) {
  const { card, btn, m, esc, row } = ui;
  const title = weekdays()[state.weekday] + ' ' + clock(state.minute);
  if (!state.results.length) {
    return card(title, tr('24시간 안에 도착할 경로를 찾지 못했습니다. 인근 역이나 다른 요일도 확인해 보세요.',
      'No arrival within 24 hours. Try another day or nearby station.') +
      btn(tr('조건 변경', 'Edit search'), actions.back) +
      (state.retryMode ? btn(tr('다른 교통수단도 확인', 'Check other transport'), actions.otherMode, 'k') : '') +
      btn(tr('다음 날 첫차부터', 'Try next day'), actions.tomorrow, 'k') +
      btn(tr('출발지 주변 버스', 'Local buses at origin'), () => actions.access(state.from), 'k'));
  }
  const text = (minute, estimate) => clock(minute) + (estimate ? tr(' 추정', ' est.') : '');
  const route = state.results[state.index];
  const options = state.results.map((r, i) => btn(
    clock(r.arrive) + (r.legs.some(l => l.estimated) ? tr(' 추정', ' est.') : '') + tr(' 도착 / 환승 ', ' arrival / changes ') + r.transfers +
    (r.walking ? ' / ' + distance(r.walking) : ''), () => actions.select(i), i === state.index ? '' : 'k')).join('');
  const go = id => {
    const s = list[id];
    return row(s.icon, s.label, tr('이곳으로 길 안내', 'Navigate here'), '›', () => actions.navigate(s));
  };
  const legs = route.legs.map((leg, i) => {
    const walk = leg.mode === 'walk';
    const line = walk ? tr('도보 환승 ', 'Walk ') + distance(leg.meters) : esc(ui.nm(leg.line));
    const timing = text(leg.depart, walk || leg.departureEstimated) + ' → ' + text(leg.arrive, leg.estimated);
    const wait = i && !walk ? leg.depart - route.legs[i - 1].arrive : 0;
    return '<div data-leg>' + card(line,
      (wait ? m(tr('환승 여유 ', 'Change time ') + wait + tr('분', ' min')) + '<br>' : '') +
      timing + go(leg.from) + go(leg.to) +
      btn(tr('도착지 주변 버스', 'Local buses at arrival'), () => actions.access(leg.to), 'k')) + '</div>';
  }).join('');
  return '<section data-journey>' + card(title + tr(' 이후', ' onwards'),
    m(tr('게임용 시각표 / 환승 8분 이상 / 도보 직선거리', 'Game schedule / 8 min to change / straight-line walks')) +
    options + pair(btn(tr('조건 변경', 'Edit search'), actions.back, 'k'),
      btn(tr('출발지 버스', 'Local buses'), () => actions.access(state.from), 'k'))) + legs + '</section>';
}
