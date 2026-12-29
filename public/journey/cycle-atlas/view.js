import { button, element, muted, title, metres } from '../trails/widgets.js';
import { englishSite } from '../heritage-directory-core.js';
import { services, prepare, find } from './catalog.js';

const field = 'width:100%;box-sizing:border-box;border:0;padding:9px;min-height:44px;' +
  'border-radius:10px;margin:4px 0;font:inherit;background:var(--field);color:var(--ink)';
const grid = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 6px';
const size = 5;

export function openStops(root, ctx, back) {
  const owner = ctx.active();
  const controller = new AbortController();
  const { signal } = controller;
  const current = () => !signal.aborted && ctx.current() && owner === ctx.active();
  function load() {
    if (!current()) return;
    root.replaceChildren(button(ctx.t('코스 목록'), back), muted(ctx.t('불러오는 중')));
    showStops(root, { ...ctx, current }, back, signal).catch(() => {
      if (current()) root.replaceChildren(button(ctx.t('코스 목록'), back), button(ctx.t('다시 시도'), load));
    });
  }
  load();
  return () => controller.abort();
}

async function showStops(root, ctx, back, signal) {
  const response = await fetch(new URL('../../data/cycle-atlas/sites.json', import.meta.url), { signal });
  if (!response.ok) throw Error('Cycling register unavailable');
  const content = await response.text();
  if (signal.aborted || !ctx.current()) return;
  if (content.length > 32000) throw Error('Unexpected cycling register size');
  const { t } = ctx;
  const lang = globalThis.__i18n;
  const translate = value => lang?.on ? englishSite(value, lang) : value;
  const atlas = prepare(JSON.parse(content), translate);
  const kinds = services.map(key => t(key));
  const search = element('input', '', field + ';user-select:text;font-size:16px');
  search.type = 'search';
  search.placeholder = t('시군구, 자전거길, 인증센터');
  search.setAttribute('aria-label', search.placeholder);
  const road = element('select', '', field);
  road.setAttribute('aria-label', t('자전거길 선택'));
  road.add(new Option(t('모든 자전거길'), '0'));
  atlas.roads.forEach((name, i) => road.add(new Option(name, String(i + 1))));
  const filters = element('div', '', grid);
  let required = 0, page = 0, matches = [];
  const buttons = kinds.map((name, i) => {
    const choice = button(name, () => {
      required ^= 1 << i;
      update();
    });
    filters.append(choice);
    return choice;
  });
  const tools = element('div', '', grid);
  tools.append(button(t('검색 초기화'), () => {
    required = 0;
    search.value = '';
    road.value = '0';
    update();
  }), button(t('현재 위치로 정렬'), update));
  const status = element('output');
  status.setAttribute('aria-live', 'polite');
  const pages = element('div', '', grid);
  const previous = button(t('이전'), () => { if (page) { page--; draw(); } });
  const next = button(t('다음'), () => {
    if ((page + 1) * size < matches.length) { page++; draw(); }
  });
  pages.append(previous, next);
  const list = element('div');
  function draw() {
    const start = page * size;
    list.replaceChildren();
    previous.disabled = !start;
    next.disabled = start + size >= matches.length;
    for (const control of [previous, next]) control.style.opacity = control.disabled ? '0.5' : '1';
    status.textContent = matches.length ?
      (start + 1) + ' - ' + Math.min(start + size, matches.length) + ' / ' + matches.length :
      t('조건에 맞는 자전거길 시설이 없습니다.');
    for (const { point, metres: range } of matches.slice(start, start + size)) {
      const card = element('article', '', 'overflow-wrap:anywhere;margin:10px 0 16px');
      const labels = kinds.filter((_, i) => point.mask & (1 << i)).join(', ');
      const name = point.name || labels;
      card.append(title(name), element('div', atlas.areas[point.area] + ' / ' + atlas.roads[point.road - 1]));
      if (point.name) card.append(element('div', labels));
      if (range != null) card.append(muted(t('직선거리') + ' ' + metres(range)));
      card.append(muted(t('노선 표본과의 거리') + ' ' + metres(point.gap)));
      const pin = button(t('지도에 표시'), () => {
        if (signal.aborted || !ctx.current() || !list.contains(card)) return;
        if (!ctx.navigate(point.lat, point.lon, name)) ctx.notify(t('길 안내를 시작할 수 없어요.'));
      }, true);
      pin.setAttribute('aria-label', t('지도에 표시') + ' ' + name);
      card.append(pin);
      list.append(card);
    }
  }
  function update() {
    page = 0;
    buttons.forEach((b, i) => {
      const on = !!(required & (1 << i));
      b.setAttribute('aria-pressed', String(on));
      b.textContent = (on ? '✓ ' : '') + kinds[i];
    });
    matches = find(atlas.points, { road: Number(road.value), required, origin: ctx.position(), query: search.value });
    draw();
  }
  search.oninput = update;
  road.onchange = update;
  // A detached select can stay in the layout cache. Its callback captures
  // the search index and cards for this particular visit.
  signal.addEventListener('abort', () => {
    road.onchange = search.oninput = null;
    road.replaceChildren();
  }, { once: true });
  root.replaceChildren(button(t('코스 목록'), back), title(t('국토종주 자전거길 편의시설')),
    muted(t('행정안전부 자전거길 DB, 2024-02-29. 현재 운영 여부와 실제 진입로는 확인되지 않았어요.')),
    muted(t('인증센터는 가장 가까운 노선 표본을 기준으로 분류했어요.')),
    search, road, muted(t('선택한 시설이 같은 위치에 등록된 곳을 찾아요.')), filters, tools,
    status, pages, list);
  update();
}
