import { readPage } from './read-page.js';
import { element, button, select, openDirectory, navigation, tr } from '../directory-controls.js';
import { openMarketDirectory } from '../market-directory.js';
import { regions, products } from './catalog.js';
import { projectLocations, indexNames, matches } from './core.js';

const size = 6;
const english = text => window.__i18n?.en?.(text) || text;
const display = text => window.__i18n?.on ? english(text) : text;

export function openDaily(options, cd) {
  const view = openDirectory('daily-markets', '상설시장 찾기', '시도를 고른 다음 함께 살 품목을 선택하세요.');
  if (!view) return;
  const { dialog, controller, status } = view;
  const back = button(dialog, tr('지역 장날 찾기'), () => {
    if (!dialog.open) return;
    dialog.close();
    openMarketDirectory(options, cd);
  });
  back.className = 'md-switch';
  const fields = element('form', dialog, null, 'md-filters');
  fields.onsubmit = e => e.preventDefault();
  const province = select(fields, [['', tr('시장 지역 선택')], ...regions.map(([name]) => [name, display(name)])]);
  province.className = 'md-wide';
  const body = element('section', dialog);
  let active;
  const cancel = () => active?.abort();
  controller.signal.addEventListener('abort', cancel, { once: true });
  province.onchange = choose;
  async function choose() {
    if (!dialog.open || controller.signal.aborted) return;
    cancel();
    body.replaceChildren();
    const region = regions.find(([key]) => key === province.value);
    if (!region) {
      status.textContent = tr('시도를 고른 다음 함께 살 품목을 선택하세요.');
      return;
    }
    active = new AbortController();
    const { signal } = active;
    status.textContent = tr('장날 자료 불러오는 중');
    try {
      const data = await readPage(region[1], signal);
      if (signal.aborted || !dialog.open) return;
      const rows = projectLocations(data, region[0], options);
      status.textContent = tr('상설장 등록 기준입니다. 실제 영업일과 재고는 달라질 수 있어요.');
      renderDirectory(dialog, body, rows, data.date, signal, options, region[0]);
    } catch {
      if (signal.aborted || !dialog.open) return;
      body.replaceChildren();
      status.textContent = tr('시장 자료를 확인할 수 없어요.');
      button(body, tr('다시 시도'), () => { if (!signal.aborted) choose(); });
    }
  }
}

function renderDirectory(dialog, body, rows, date, signal, options, region) {
  const filters = element('form', body, null, 'md-filters');
  filters.onsubmit = e => e.preventDefault();
  const search = element('input', filters, null, 'md-search');
  search.type = 'search';
  search.maxLength = 80;
  search.placeholder = tr('시장 이름 또는 시군구');
  search.setAttribute('aria-label', search.placeholder);
  const towns = Array.from(new Set(rows.map(row => row.town))).sort();
  const town = select(filters, [['', tr('전체 시군구')], ...towns.map(s => [s, display(s)])]);
  town.className = 'md-wide';
  const labels = products.map((label, i) => [1 << i, tr(label)]);
  const main = select(filters, [[0, tr('첫 번째 품목')], ...labels]);
  const other = select(filters, [[0, tr('함께 살 품목')], ...labels]);
  const tools = element('div', body);
  let guide;
  const open = button(tools, window.__i18n?.on ? 'Public parking nearby' : '주변 공영주차장', async () => {
    if (!active() || open.disabled || guide) return;
    open.disabled = true;
    try {
      const { parkingGuide } = await import('./parking-guide.js');
      if (!active()) return;
      guide = await parkingGuide({dialog, region, rows, signal, options, display, refresh, tools});
      if (active()) guide?.start();
    } catch {
      if (!active()) return;
      open.disabled = false;
      open.textContent = window.__i18n?.on ? 'Retry parking search' : '공영주차장 다시 찾기';
    }
  });
  open.className = 'md-switch';
  const bar = element('div', body, null, 'md-bar');
  const previous = button(bar, tr('이전'), () => move(-size));
  const count = element('output', bar);
  count.setAttribute('aria-live', 'polite');
  const next = button(bar, tr('다음'), () => move(size));
  const cards = element('div', body);
  element('small', body, 'SEMAS / ' + tr('전국전통시장표준데이터') + ' / ' + date);
  let items, start = 0;
  const active = () => dialog.open && !signal.aborted;
  function refresh() {
    if (!active()) return;
    if (search.value) ensureNames();
    items = matches(rows, { town: town.value, query: search.value, mask: Number(main.value) | Number(other.value) });
    if (guide) items = items.filter(guide.includes);
    start = 0;
    draw();
  }
  function move(by) {
    if (!active() || start + by < 0 || start + by >= items.length) return;
    start += by;
    draw();
  }
  function ensureNames() {
    if (rows[0]?.tokens === undefined) indexNames(rows, english);
  }
  function draw() {
    if (window.__i18n?.on) ensureNames();
    previous.disabled = start === 0;
    next.disabled = start + size >= items.length;
    count.textContent = items.length ? (start + 1) + ' - ' + Math.min(start + size, items.length) + ' / ' + items.length : '0';
    cards.replaceChildren();
    if (!items.length) {
      element('p', cards, tr('조건에 맞는 시장이 없습니다.'));
      button(cards, tr('검색 초기화'), () => { filters.reset(); if (guide) guide.reset(); else refresh(); });
    }
    for (const row of items.slice(start, start + size)) {
      const name = window.__i18n?.on ? row.enName : row.name;
      const place = window.__i18n?.on ? row.enPlace : row.place;
      const article = element('article', cards);
      element('strong', article, name);
      element('div', article, place + ' / ' + (row.distance / 1000).toFixed(1) + ' km');
      element('small', article, labels.filter(([bit]) => row.goods & bit).map(([, label]) => label).join(', '));
      navigation(dialog, article, row, name + ' ' + place, options);
      guide?.draw(article, row);
    }
  }
  filters.oninput = e => { if (!e.isComposing) refresh(); };
  search.oncompositionend = refresh;
  refresh();
}
