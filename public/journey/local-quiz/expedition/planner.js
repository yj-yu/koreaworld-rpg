import {townName} from '../towns.js';
import {subjects, prepare} from './itinerary.js';

// Keep the province in Korean district keys. Goseong in Gangwon and
// Goseong in Gyeongnam have the same short name.
function fold(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s.,'’_-]+/gu, '');
}

export function createPlanner({index, builders, rows, seed, en, attempted}) {
  const options = [];
  const byKey = new Map();
  const route = [];
  const cards = new Map();
  for (const [city, places] of index) {
    for (const place of places) {
      const name = place.row ? place.row.slice(2, 4) : [];
      const fields = [city, townName(city, true), ...subjects[place.kind], ...name];
      const title = name[en ? 1 : 0] || subjects[place.kind][en ? 1 : 0];
      const option = {
        place, fields: fields.map(fold), visited: attempted.has(place.key),
        label: townName(city, en) + ' / ' + title,
      };
      options.push(option);
      byKey.set(place.key, option);
    }
  }
  options.sort((a, b) => a.label.localeCompare(b.label, en ? 'en' : 'ko'));

  function resolve(place) {
    if (!cards.has(place.key)) cards.set(place.key, prepare(place, builders, rows, seed, en));
    return cards.get(place.key);
  }

  // Computing astronomy or transfer questions for every district on
  // each keypress would stall the dialog. Resolve only visible matches
  // plus one lookahead, and keep the same prompts when refining a query.
  function page(query, unvisited, start = 0) {
    const tokens = query.trim().split(/\s+/u).map(fold).filter(Boolean);
    const results = [];
    for (let i = start; i < options.length; i++) {
      const option = options[i];
      if (unvisited && option.visited) continue;
      if (!tokens.every(token => option.fields.some(field => field.includes(token)))) continue;
      if (!resolve(option.place)) continue;
      if (results.length === 8) return {results, more: i};
      results.push(option);
    }
    return {results, more: null};
  }

  function toggle(key) {
    const option = byKey.get(key);
    if (!option) return false;
    const at = route.indexOf(key);
    if (at >= 0) {
      route.splice(at, 1);
      return true;
    }
    if (route.length === 3 || !resolve(option.place)) return false;
    route.push(key);
    return true;
  }

  function earlier(key) {
    const at = route.indexOf(key);
    if (at <= 0) return false;
    route.splice(at - 1, 0, ...route.splice(at, 1));
    return true;
  }

  return {
    page, toggle, earlier,
    selected: () => route.map(k => byKey.get(k)),
    stops: () => route.map(k => cards.get(k)),
  };
}

export function editTrip({screen, ui, overview, planner, preview, seed}) {
  const {en, el, note} = ui;
  const t = (ko, english) => en ? english : ko;
  let query = '', unvisited = false;
  const pages = [0];
  const title = t('직접 코스 짜기', 'Build a trip');

  function edit() {
    const {act, active} = screen(title);
    act(t('‹ 권역으로', '‹ Back to region'), overview);
    note(t('가고 싶은 곳을 순서대로 세 곳까지 골라 보세요.',
      'Pick up to three activities in the order you want to play.'));
    const basket = el('div', '', '');
    const label = t('시군, 장소, 주제 검색', 'Find a district, place or theme');
    const search = el('input', '', 'box-sizing:border-box;width:100%;min-height:46px;font:inherit;padding:8px;border-radius:8px;border:1px solid #a2edc8;color:#102d32;background:#f2fcfa');
    search.type = 'search';
    search.setAttribute('aria-label', label);
    search.placeholder = label;
    search.maxLength = 80;
    search.value = query;
    const filter = act(t('처음 가는 곳만', 'Only unvisited stops'), () => {
      unvisited = !unvisited;
      resetList();
      filter.focus();
    });
    const message = note('');
    message.setAttribute('role', 'status');
    const list = el('div', '', '');
    let revision = 0;

    function resetList() {
      pages.length = 1;
      draw();
    }

    search.addEventListener('input', event => {
      if (!active() || event.isComposing) return;
      query = search.value;
      resetList();
    });
    search.addEventListener('compositionend', () => {
      if (!active()) return;
      query = search.value;
      resetList();
    });

    function draw(focusKey, focusPage = false) {
      const frame = ++revision;
      basket.replaceChildren();
      list.replaceChildren();
      filter.setAttribute('aria-pressed', String(unvisited));
      filter.textContent = (unvisited ? '✓ ' : '') + t('처음 가는 곳만', 'Only unvisited stops');
      const selected = planner.selected();
      const chosen = new Set(selected.map(s => s.place.key));
      let target;
      const control = (name, action, parent) => act(name, () => {
        if (revision === frame) action();
      }, false, parent);
      for (const [i, item] of selected.entries()) {
        const key = item.place.key;
        const row = el('div', '', 'display:flex;align-items:center;gap:6px', basket);
        el('span', (i + 1) + '. ' + item.label, 'flex:1;min-width:0', row);
        if (i) {
          const up = control('↑', () => { planner.earlier(key); draw(key); }, row);
          up.setAttribute('aria-label', t('앞으로 이동', 'Move up') + ' / ' + item.label);
          up.style.width = '44px';
        }
        const remove = control('×', () => { planner.toggle(key); draw(key); }, row);
        remove.style.width = '44px';
        remove.setAttribute('aria-label', t('코스에서 빼기', 'Remove from route') + ' / ' + item.label);
        if (key === focusKey) target = remove;
      }
      if (selected.length) {
        const previewButton = act(t('코스 확인', 'Preview trip') + ' / ' + selected.length,
          () => { if (frame === revision) preview(planner.stops(), seed, edit); }, true, basket);
        if (!target && focusKey) target = previewButton;
      }
      const {results, more} = planner.page(query, unvisited, pages.at(-1));
      message.textContent = !results.length ? t('검색 결과가 없어요.', 'No matches.')
        : selected.length === 3 ? t('다른 곳을 담으려면 한 곳을 빼세요.', 'Remove a stop to add another.')
        : t('선택한 곳', 'Selected') + ' ' + selected.length + ' / 3';
      for (const {place, label, visited} of results) {
        const added = chosen.has(place.key);
        const item = control((added ? '✓ ' : '+ ') + label + (visited ? ' ★' : ''), () => {
          planner.toggle(place.key);
          draw(place.key);
        }, list);
        item.setAttribute('aria-pressed', String(added));
        item.disabled = !added && selected.length === 3;
        if (item.disabled) item.style.opacity = '.6';
        if ((focusPage && !target) || (place.key === focusKey && !added)) target = item;
      }
      if (pages.length > 1) control(t('‹ 이전 목록', '‹ Previous results'), () => {
        pages.pop();
        draw(null, true);
      }, list);
      if (more !== null) control(t('다음 목록 ›', 'More results ›'), () => {
        pages.push(more);
        draw(null, true);
      }, list);
      if (target && !target.disabled) target.focus();
      else if (focusKey || focusPage) search.focus();
    }
    draw();
  }
  edit();
}
