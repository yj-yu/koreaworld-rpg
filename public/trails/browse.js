import { button, live, node, row, select } from './dom.js';

const LIMIT = 12;

function filters(view, render) {
  const { ui: { t, name }, state: s, catalog } = view;
  const search = node('input', 'tr-query');
  search.type = 'search';
  search.placeholder = t('길 이름, 시군구 또는 초성', 'Trail name, district or Korean initials');
  search.setAttribute('aria-label', search.placeholder);
  search.autocomplete = 'off';
  search.maxLength = 100;
  search.value = s.query;
  const update = () => { s.page = 0; render(); };
  search.oninput = () => { s.query = search.value; update(); };

  const mode = row('tr-options');
  for (const [key, text] of [['', t('전체', 'All')], ['walk', t('걷기', 'Walking')], ['bike', t('자전거', 'Cycling')]]) {
    const b = button(text, () => {
      s.mode = key;
      for (const item of mode.children) item.setAttribute('aria-pressed', item === b);
      update();
    });
    b.setAttribute('aria-pressed', s.mode === key);
    mode.append(b);
  }
  const saved = button(t('저장한 코스', 'Saved'), () => {
    s.onlySaved = !s.onlySaved;
    saved.setAttribute('aria-pressed', s.onlySaved);
    update();
  });
  saved.setAttribute('aria-pressed', s.onlySaved);
  mode.append(saved);

  const places = row('tr-filter');
  const area = (key, label, values, callback) => select(label,
    [['', label], ...values.map(v => [v, name(v)])], s[key], v => {
      s[key] = v;
      callback?.();
      update();
    });
  const counties = () => {
    const box = area('district', t('시군구 전체', 'All districts'), catalog.counties(s.province));
    box.disabled = !s.province;
    return box;
  };
  const province = area('province', t('시도 전체', 'All provinces'), catalog.provinces, () => {
    s.district = '';
    places.lastChild.replaceWith(counties());
  });
  places.append(province, counties());

  const length = select(t('구간 거리', 'Section length'), [
    ['', t('모든 거리', 'Any length')], ['short', t('3 km 이하', 'Up to 3 km')],
    ['mid', t('3 km 초과 10 km 이하', 'Over 3 to 10 km')], ['long', t('10 km 초과', 'Over 10 km')],
  ], s.band, band => {
    s.band = band;
    s.minM = band === 'mid' ? 3001 : band === 'long' ? 10001 : 0;
    s.maxM = band === 'mid' ? 10000 : band === 'short' ? 3000 : Infinity;
    update();
  });
  const order = select(t('정렬 방식', 'Sort sections'), [
    ['near', t('중간 지점 가까운 순', 'Nearest midpoint')],
    ['short', t('짧은 구간부터', 'Shortest first')],
    ['long', t('긴 구간부터', 'Longest first')],
    ['climb', t('예상 오르막이 적은 순', 'Least estimated ascent')],
  ], s.order, value => { s.order = value; update(); });
  const stops = button(t('시설이 있는 구간', 'With mapped stops'), () => {
    s.withStops = !s.withStops;
    stops.setAttribute('aria-pressed', s.withStops);
    update();
  });
  stops.setAttribute('aria-pressed', s.withStops);
  const reset = button(t('조건 초기화', 'Reset filters'), () => view.reset());
  return row('tr-filters', search, mode, places, row('tr-filter', length, order), row('tr-filter', stops, reset));
}

function resultCard(view, hit) {
  const { route, best, choices, plan } = hit;
  const { t, mode, area, distance, name } = view.ui;
  const el = button('', () => view.open(hit), 'tr-card');
  el.dataset.route = route.id;
  const title = node('strong', '', name(route.name, route.en));
  const category = node('span', 'tr-tag', mode(route));
  if (route.kind === 'bicycle') category.classList.add('cycling');
  if (plan) title.prepend('★ ');
  el.append(row('tr-card-head', category, title),
    node('span', 'tr-location', area(view.catalog.regions[best.area])));
  const meta = [distance(best.lengthM)];
  if (best.gainM != null) meta.push(t('예상 오르막', 'Est. ascent') + ' ' + best.gainM + ' m');
  if (best.count) meta.push(t('시설', 'Stops') + ' ' + best.count);
  el.append(node('span', 'tr-card-facts', meta.join(' / ')));
  const detail = t('중간 지점까지', 'To midpoint') + ' ' + distance(best.distance);
  const count = t('일치 구간', 'Sections matched') + ' ' + choices.length + '/' + route.legs.length;
  el.append(node('span', 'tr-note', detail + ' / ' + count));
  return el;
}

export function browse(view) {
  const { state: s, ui: { t } } = view;
  const list = node('div', 'tr-list');
  const summary = live();
  const results = row('tr-results', summary, list);
  function render() {
    const hits = view.catalog.results(s, view.here(), view.plans);
    const pages = Math.max(1, Math.ceil(hits.length / LIMIT));
    s.page = Math.min(s.page, pages - 1);
    const start = s.page * LIMIT;
    summary.textContent = hits.length
      ? t('코스', 'Routes') + ' ' + hits.length + '  (' + (s.page + 1) + '/' + pages + ')'
      : s.onlySaved && !view.plans.length
        ? t('구간을 선택해 이 기기에 저장하세요.', 'Choose a section to save it on this device.')
        : t('조건에 맞는 코스가 없습니다.', 'No routes match these filters.');
    list.replaceChildren(...hits.slice(start, start + LIMIT).map(hit => resultCard(view, hit)));
    if (pages > 1) {
      const move = delta => {
        s.page += delta;
        render();
        list.querySelector('button')?.focus();
        results.scrollIntoView({ block: 'start' });
      };
      const prev = button(t('이전 목록', 'Previous'), () => move(-1));
      const next = button(t('다음 목록', 'Next'), () => move(1));
      prev.disabled = s.page === 0;
      next.disabled = s.page === pages - 1;
      list.append(row('tr-filter', prev, next));
    }
    results.scrollTop = 0;
  }
  const menu = filters(view, render);
  const explanation = t('각 길에서 조건에 맞는 첫 구간을 표시합니다. 끊긴 구간은 연결하지 않습니다.',
    'Shows the first matching section of each route. Gaps stay separate.');
  menu.append(node('p', 'tr-note', explanation));
  render();
  return row('tr-browser', menu, results);
}
