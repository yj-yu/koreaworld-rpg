import { catalog, survey } from './fetch.js';
import { activeTrip } from './active.js';
import { readJournal } from './journal.js';
import { itinerary, searchable, results } from './itinerary.js';
import { button, credits, element, label, metres, muted, summary, title } from './widgets.js';

const groups = {
  all: '모든 코스', open: '걷던 구간', done: '완주한 구간', new: '새로운 구간',
  transit: '버스 정류장이 있는 구간',
  short: '2 km 이하', lookout: '전망대가 있는 길', linked: '연결 구간 시작점',
  hill: '산과 숲길', coast: '해안과 마을길', olle: '제주 올레',
  jiri: '지리산둘레길', peace: '평화누리길', island: '금오도 비렁길', cycle: '강변 자전거길', endpoints: '자전거도로 두 지점 찾기'
};
const orders = { near: '가까운 순', length: '짧은 순', climb: '오르막 많은 순', views: '전망대 많은 순', route: '코스 순서' };
const pageSize = 10;
const field = 'font:inherit;min-height:44px;min-width:0;box-sizing:border-box;background:var(--field);color:var(--ink);border:0;border-radius:10px;padding:8px';
export function mount(root, ctx) {
  const { t } = ctx;
  let rows, request, release, disposed = false, page = 0, scroll = 0;
  let planning = false, served;
  const filters = { group: 'all', order: 'near', query: '' };
  function clear() {
    request?.abort();
    release?.();
    release = null;
  }
  const cycleStops = event => directory(event, cycleStops, () => import('../cycle-atlas/view.js').then(m => m.openStops));
  const sports = event => directory(event, sports, () => import('./sports/view.js').then(m => m.openSports));
  const storage = event => directory(event, storage, () => import('./storage/view.js').then(m => m.openStorage));
  const camps = event => directory(event, camps, () => import('./camps/view.js').then(m => m.openCamps));
  const expedition = (event, region) => directory(event, expedition, () => import('./expedition/view.js')
    .then(m => (panel, context, exit) => m.openExpedition(panel, context, exit, rows,
      (row, id) => show(row, null, id), region)));
  async function directory(event, retry, load) {
    if (disposed || !root.contains(event.currentTarget)) return;
    clear();
    request = new AbortController();
    const { signal } = request;
    root.replaceChildren(button(t('코스 목록'), list), muted(t('불러오는 중')));
    try {
      const owner = ctx.active();
      const open = await load();
      if (!signal.aborted && ctx.current() && owner === ctx.active()) release = open(root, ctx, list);
    } catch {
      if (!signal.aborted) root.replaceChildren(button(t('코스 목록'), list), button(t('다시 시도'), retry));
    }
  }
  async function cycleRoads() {
    if (disposed || !ctx.current()) return;
    clear();
    request = new AbortController();
    const { signal } = request;
    const owner = ctx.active();
    root.replaceChildren(button(t('코스 목록'), list), muted(t('불러오는 중')));
    try {
      const { openRoads } = await import('./cycle-roads/view.js');
      if (!signal.aborted && ctx.current() && ctx.active() === owner) release = openRoads(root, ctx, list);
    } catch {
      if (!signal.aborted) root.replaceChildren(button(t('코스 목록'), list), button(t('다시 시도'), cycleRoads));
    }
  }
  async function plan(row) {
    if (disposed || !row) return;
    clear();
    request = new AbortController();
    const { signal } = request;
    const actor = ctx.active();
    root.replaceChildren(button(t('코스 목록'), list), muted(t('불러오는 중')));
    try {
      const { schedule } = await import('./schedule.js');
      if (signal.aborted || actor !== ctx.active() || ctx.current?.() === false) return;
      const route = itinerary(rows, row).filter(r => r.part >= row.part);
      await schedule(root, ctx, route, signal, list, show);
    } catch {
      if (signal.aborted || actor !== ctx.active()) return;
      root.replaceChildren(muted(t('연결 경로를 확인하지 못했어요.')),
        button(t('다시 시도'), () => plan(row)), button(t('코스 목록'), list));
    }
  }
  async function show(row, goal = null, region = null) {
    if (disposed) return;
    clear();
    request = new AbortController();
    const { signal } = request;
    root.replaceChildren(button(t('코스 목록'), list), muted(t('불러오는 중')));
    try {
      if (!rows) {
        rows = await catalog(signal);
        if (ctx.intent?.key) row = rows.find(r => r.key === ctx.intent.key);
      }
      if (signal.aborted) return;
      if (!row) return list();
      const trip = activeTrip(ctx);
      // Keep the walking simulation out of a list-only visit. Load the
      // selected geometry and its controls in parallel.
      const [line, { detail }] = await Promise.all([
        trip?.line.row.key === row.key ? trip.line : survey(row, signal),
        import('./detail.js'),
      ]);
      if (signal.aborted) return;
      release = detail(root, ctx, line, list, itinerary(rows, row), show, plan, goal);
      if (region) root.prepend(button(t('세 길 답사기'), event => expedition(event, region)));
    } catch (err) {
      if (signal.aborted) return;
      root.replaceChildren(muted(t('경로를 불러올 수 없어요.')), button(t('다시 시도'), () => show(row, goal, region)));
      if (rows) root.append(button(t('코스 목록'), list));
    }
  }
  function list() {
    if (disposed) return;
    if (!rows) return show();
    clear();
    const book = readJournal(ctx.active());
    const live = activeTrip(ctx);
    const index = searchable(rows, ctx.position(), t, book?.legs ?? {});
    const distance = index.reduce((total, item) => total + item.at, 0);
    const select = (key, options, description) => {
      const control = element('select', '', field + ';flex:1');
      control.setAttribute('aria-label', t(description));
      for (const [id, name] of Object.entries(options)) {
        const option = element('option', t(name));
        option.value = id;
        control.append(option);
      }
      control.value = filters[key];
      control.onchange = () => {
        if (!root.contains(control)) return;
        if (key === 'group' && control.value === 'endpoints') return cycleRoads();
        filters[key] = control.value;
        page = 0;
        draw();
      };
      return control;
    };
    const search = element('input', '', field + ';width:100%;font-size:16px');
    search.type = 'search';
    search.maxLength = 60;
    search.value = filters.query;
    search.placeholder = t('코스 이름 검색');
    search.setAttribute('aria-label', search.placeholder);
    const changed = () => { filters.query = search.value; page = 0; draw(); };
    search.oninput = e => { if (!e.isComposing) changed(); };
    search.oncompositionend = changed;
    const controls = element('div', '', 'display:flex;gap:6px;margin:6px 0');
    controls.append(select('group', groups, '코스 분류'), select('order', orders, '정렬 방식'));
    // Returning from a directory builds a fresh course index. Avoid retaining
    // the previous one through select elements cached by the browser.
    release = () => {
      search.oninput = search.oncompositionend = null;
      for (const control of controls.children) {
        control.onchange = null;
        control.replaceChildren();
      }
    };
    const counter = muted(''), cards = element('div');
    counter.setAttribute('aria-live', 'polite');
    root.replaceChildren(title(t('여행 코스')), muted(t('구간 완주') + ' ' + index.filter(i => i.done).length + ' / ' + rows.length + ', ' + metres(distance)));
    if (!book) root.append(muted(t('여행 기록을 확인해 주세요.')));
    const recent = live?.line.row ?? rows.find(r => r.key === book?.recent);
    const open = row => { scroll = root.parentElement?.scrollTop ?? 0; show(row); };
    const pinned = rows.find(r => r.key === book?.schedule?.key);
    if (pinned) root.append(button(t('저장한 걷기 일정') + ' / ' + label(pinned, t), () => plan(pinned)));
    if (recent) root.append(button(t(live ? '기록 중' : '최근 코스') + ' / ' + label(recent, t), () => open(recent), true));
    const toggle = button(t('하루씩 나눠 보기'), () => {
      planning = !planning;
      scroll = 0;
      list();
    }, planning);
    toggle.setAttribute('aria-pressed', String(planning));
    const actions = element('div', '', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px');
    actions.append(toggle, button(t('운동장 세 곳 돌기'), sports));
    root.append(actions, button(t('사계절 캠핑 도장'), camps), button(t('자전거 보관소 찾기'), storage));
    root.append(button(t('세 길 답사기'), expedition));
    if (planning) root.append(muted(t('시작할 구간을 고르면 걸을 시간과 오르막에 맞춰 일정을 나눠요.')));
    root.append(button(t('국토종주 자전거길 편의시설'), cycleStops));
    root.append(search, controls, counter, cards, credits(t));
    let pending = false;
    function draw() {
      if (filters.group === 'transit' && !served) {
        if (pending) return;
        pending = true;
        counter.textContent = t('불러오는 중');
        cards.replaceChildren();
        import('../trail-transit/packs.js').then(({ servedKeys }) => {
          pending = false;
          if (disposed || !ctx.current() || !root.contains(cards)) return;
          served = servedKeys;
          if (filters.group === 'transit') draw();
        }, () => {
          pending = false;
          if (disposed || !ctx.current() || !root.contains(cards) || filters.group !== 'transit') return;
          counter.textContent = t('여행 정보를 불러오지 못했어요.');
          cards.replaceChildren(button(t('다시 시도'), draw));
        });
        return;
      }
      const items = filters.group === 'transit'
        ? results(index.filter(item => served.has(item.row.key)), { ...filters, group:'all' })
        : results(index, filters);
      const pages = Math.max(1, Math.ceil(items.length / pageSize));
      page = Math.min(page, pages - 1);
      cards.replaceChildren();
      counter.textContent = t('검색 결과') + ' ' + items.length + (items.length ? ' / ' + t('연결 경로와 구간 번호') : '');
      if (!items.length) {
        cards.append(button(t('조건 초기화'), () => {
          filters.group = 'all';
          filters.order = 'near';
          filters.query = '';
          scroll = page = 0;
          list();
        }));
      }
      for (const item of items.slice(page * pageSize, (page + 1) * pageSize)) {
        const { row, range, name, done, started, at } = item;
        const b = button(name + ' ' + row.run + '-' + row.part, () => {
          if (!planning) return open(row);
          scroll = root.parentElement?.scrollTop ?? 0;
          plan(row);
        });
        const flag = done ? t('구간 완주') : started ? t('이어 걷기') + ' ' + Math.floor(at * 100 / row.length) + '%' : '';
        b.append(muted(summary(row, t) + (flag ? ' / ' + flag : '')));
        const tags = [];
        if (range != null) tags.push(t('출발점') + ' ' + metres(range));
        if (row.views) tags.push(t('전망대') + ' ' + row.views);
        if (row.parts > 1) tags.push(t('연결 구간') + ' ' + row.part + '/' + row.parts);
        if (tags.length) b.append(muted(tags.join(' / ')));
        cards.append(b);
      }
      if (pages > 1) {
        const nav = element('div', '', 'display:flex;gap:8px;align-items:center;white-space:nowrap');
        const change = delta => { page += delta; draw(); if (root.parentElement) root.parentElement.scrollTop = 0; };
        const prev = button(t('이전'), () => change(-1));
        const next = button(t('다음'), () => change(1));
        prev.disabled = !page;
        next.disabled = page + 1 === pages;
        nav.append(prev, (page + 1) + ' / ' + pages, next);
        cards.append(nav);
      }
    }
    draw();
    if (root.parentElement) root.parentElement.scrollTop = scroll;
  }
  show();
  return () => { disposed = true; clear(); };
}
