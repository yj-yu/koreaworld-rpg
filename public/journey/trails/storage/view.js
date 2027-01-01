import { button, element, metres, muted, title } from '../widgets.js';
import { districts, sites } from './load.js';
import { feature, search } from './catalog.js';

const style = 'font:inherit;min-height:44px;box-sizing:border-box;width:100%;background:var(--field);color:var(--ink);border:0;border-radius:10px;padding:8px;margin-bottom:5px';
const facilities = [['지붕', 0], ['공기 주입기', 2], ['수리대', 4]];
const normalize = s => s.toLowerCase().replace(/\s/g, '');

export function openStorage(root, ctx, back) {
  const { t } = ctx;
  const owner = ctx.active();
  const origin = ctx.game.manifest.origin;
  const place = s => globalThis.__i18n?.on ? globalThis.__i18n.place?.(s) ?? s : s;
  let closed = false, request, areas, query = '', start = 0;
  const active = () => !closed && ctx.current() && owner === ctx.active();
  const position = () => ctx.game.st.pos;
  function action(label, run, primary) {
    const b = button(label, () => { if (active() && root.contains(b)) run(); }, primary);
    return b;
  }
  function render(...children) {
    root.replaceChildren(...children);
    if (root.parentElement) root.parentElement.scrollTop = 0;
  }
  function field(label, value, change) {
    const input = element('input', '', style);
    input.type = 'search';
    input.maxLength = 48;
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    input.value = value;
    input.oncompositionend = input.oninput = e => {
      if (!e.isComposing && active() && root.contains(input)) change(input.value);
    };
    return input;
  }
  function paging(panel, offset, length, update) {
    if (length <= 5) return;
    const bar = element('div', '', 'display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;white-space:nowrap');
    const prev = action(t('이전'), () => update(offset - 5));
    const next = action(t('다음'), () => update(offset + 5));
    prev.disabled = offset === 0;
    next.disabled = offset + 5 >= length;
    bar.append(prev, String(offset / 5 + 1) + '/' + Math.ceil(length / 5), next);
    panel.append(bar);
  }
  async function load(area) {
    request?.abort();
    request = new AbortController();
    const signal = request.signal;
    const exit = action(t(area ? '시군구 목록' : '코스 목록'), area ? home : back);
    render(exit, muted(t('불러오는 중')));
    try {
      const data = area ? await sites(area, signal) : await districts(signal);
      if (signal.aborted || !active()) return;
      if (area) show(area, data);
      else {
        areas = data;
        home();
      }
    } catch {
      if (!signal.aborted && active()) render(exit, action(t('다시 시도'), () => load(area)));
    }
  }
  function home() {
    request?.abort();
    const pos = position();
    const gap = a => Math.hypot(a.x - pos.x, a.z - pos.z);
    areas.sort((a, b) => gap(a) - gap(b));
    const panel = element('div');
    const input = field(t('시군구 검색'), query, value => { query = value; draw(0); });
    render(action(t('코스 목록'), back), title(t('자전거 보관소 찾기')),
      muted(t('보관소 평균 위치가 가까운 시군구부터 표시해요. 대여나 반납은 할 수 없어요.')),
      input, panel, muted(t('전국자전거보관소표준데이터 2017~2020 / 게임 지도 기준')),
      muted('data.go.kr 15017318 / SGIS / © OpenStreetMap contributors'));
    function draw(offset) {
      start = offset;
      const key = normalize(query);
      const hits = areas.filter(a => normalize(a.area).includes(key) || normalize(place(a.area)).includes(key));
      panel.replaceChildren();
      if (!hits.length) panel.append(muted(t('검색 결과가 없어요.')));
      for (const a of hits.slice(start, start + 5)) {
        panel.append(action(place(a.area) + ' / ' + a.count, () => load(a)));
      }
      paging(panel, start, hits.length, draw);
    }
    draw(start);
  }
  function show(area, rows) {
    const filter = { selected: [], query: '', minimum: 0, transfer: '' };
    const panel = element('div');
    const input = field(t('주변 정류장이나 역 이름'), '', value => { filter.query = value; draw(0); });
    const options = element('div', '', 'display:flex;flex-wrap:wrap;gap:5px');
    for (const [label, key] of [...facilities, ['10대 이상', 'minimum'], ['버스', 'bus'], ['철도', 'rail']]) {
      const b = action(t(label), () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        if (key === 'minimum') filter.minimum = on ? 10 : 0;
        else if (typeof key === 'number') {
          filter.selected = filter.selected.filter(k => k !== key);
          if (on) filter.selected.push(key);
        } else {
          filter.transfer = on ? key : '';
          for (const other of options.querySelectorAll('[data-transit]')) toggle(other, false);
        }
        toggle(b, on);
        draw(0);
      });
      if (key === 'bus' || key === 'rail') b.dataset.transit = key;
      b.style.width = 'auto';
      toggle(b, false);
      options.append(b);
    }
    function toggle(b, on) {
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#99ecd2' : 'var(--surface)';
      b.style.color = on ? '#0b3135' : 'var(--ink)';
    }
    render(action(t('시군구 목록'), home), title(place(area.area)), input, options,
      muted(t('기록에 있는 시설만 표시해요. 정류장과 역은 보관소에서 직선거리 400 m 이내예요.')),
      muted(t('실제 운영과 통행 여부는 별도로 확인하세요.')), panel);
    function draw(offset) {
      const hits = search(rows, position(), filter);
      panel.replaceChildren(muted(t('검색 결과') + ' / ' + hits.length));
      for (const { row, d } of hits.slice(offset, offset + 5)) {
        const [x, z, spaces, flags, date, bus, stopGap, rail, railGap] = row;
        const card = element('article', '', 'border-top:1px solid var(--dim);padding-top:8px');
        const info = facilities.filter(([, k]) => feature(flags, k)).map(([name]) => t(name));
        card.append(element('strong', metres(d) + ' / ' + t('보관 대수') + ' ' + (spaces ?? '?')));
        if (info.length) card.append(muted(info.join(' / ')));
        if (bus) card.append(muted(t('버스') + ' / ' + place(bus) + ' / ' + metres(stopGap)));
        if (rail) card.append(muted(t('철도') + ' / ' + place(rail) + ' / ' + metres(railGap)));
        card.append(muted(t('자료 기준일') + ' ' + date));
        card.append(action(t('지도에 표시'), () => ctx.navigate(origin.lat - z / origin.kz,
          origin.lon + x / origin.kx, place(area.area) + ' ' + t('자전거 보관소'))));
        panel.append(card);
      }
      paging(panel, offset, hits.length, next => {
        draw(next);
        if (root.parentElement) root.parentElement.scrollTop = 0;
      });
    }
    draw(0);
  }
  load();
  return () => {
    closed = true;
    request?.abort();
    areas = null;
  };
}
