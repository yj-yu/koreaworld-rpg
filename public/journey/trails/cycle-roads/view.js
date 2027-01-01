import { element, metres, muted, title } from '../widgets.js';
import { areas } from './areas.js';
import { matches, fetchRoads } from './catalog.js';
import { current } from './visits.js';
import { controls, types, place, style } from './controls.js';
import { inspection } from './detail.js';

export function openRoads(root, ctx, back) {
  const { t } = ctx;
  const owner = ctx.active();
  const live = () => !closed && ctx.current() && ctx.active() === owner;
  let closed = false, request, region = '', offset = 0;
  const ui = controls(root, t, live);
  const { action, replace, field, pager } = ui;
  const { preview, details } = inspection(root, ctx, ui, home);
  function home() {
    request?.abort();
    const state = current(ctx);
    const panel = element('div');
    const input = field(t('지역 이름 검색'), region, value => { region = value; draw(0); });
    replace(action(t('코스 목록'), back), title(t('자전거도로 두 지점 찾기')));
    if (state) root.append(action(t('방문 기록 이어 보기') + ' / ' + place(state.road.name),
      () => details(state, home), true));
    root.append(muted(t('등록된 기점과 종점만 표시해요. 실제 도로 경로나 통행 여부는 확인할 수 없어요.')),
      input, panel, muted(t('시군구별 지점의 평균 위치 기준')), muted('data.go.kr 15100063 / SGIS'));
    const pos = ctx.game.st.pos;
    const gap = row => Math.hypot(row[1] - pos.x, row[2] - pos.z);
    const sorted = areas.slice().sort((a, b) => gap(a) - gap(b));
    function draw(first) {
      offset = first;
      const fold = value => value.toLowerCase().replace(/\s/g, '');
      const key = fold(region);
      const found = sorted.filter(([name]) => fold(name).includes(key) || fold(place(name)).includes(key));
      panel.replaceChildren();
      for (const row of found.slice(first, first + 5)) {
        panel.append(action(place(row[0]) + ' / ' + row[3], () => load(row)));
      }
      pager(panel, found.length, first, draw);
    }
    draw(offset);
  }
  async function load(area) {
    request?.abort();
    request = new AbortController();
    const signal = request.signal;
    const exit = action(t('지역 선택'), home);
    replace(exit, muted(t('불러오는 중')));
    try {
      const rows = await fetchRoads(area, signal);
      if (live() && !signal.aborted) directory(area, rows);
    } catch {
      if (live() && !signal.aborted) replace(exit, action(t('다시 시도'), () => load(area)));
    }
  }
  function directory(area, rows) {
    const filter = { query: '', type: -1, short: false };
    let start = 0;
    const panel = element('div');
    const input = field(t('도로명 검색'), '', value => { filter.query = value; draw(0); });
    const kinds = element('select', '', style);
    kinds.setAttribute('aria-label', t('자전거도로 종류'));
    kinds.add(new Option(t('모든 종류'), '-1'));
    types.forEach((name, i) => kinds.add(new Option(t(name), String(i))));
    kinds.onchange = () => {
      if (!live() || !root.contains(kinds)) return;
      filter.type = Number(kinds.value);
      draw(0);
    };
    const shorter = action(t('2 km 이하'), () => {
      filter.short = !filter.short;
      shorter.setAttribute('aria-pressed', String(filter.short));
      shorter.style.background = filter.short ? '#99ecd2' : 'var(--surface)';
      shorter.style.color = filter.short ? '#0b3135' : 'var(--ink)';
      draw(0);
    });
    shorter.setAttribute('aria-pressed', 'false');
    function resume() {
      replace(action(t('지역 선택'), home), title(place(area[0])), input, kinds, shorter,
        muted(t('등록 길이와 가까운 지점까지의 직선거리')), panel);
      draw(start);
    }
    function draw(first) {
      start = first;
      const found = matches(rows, ctx.game.st.pos, filter, place);
      panel.replaceChildren();
      for (const { road, gap } of found.slice(first, first + 5)) {
        const entry = action(place(road.name), () => preview(road, resume));
        entry.append(muted(metres(road.length) + ' / ' + metres(gap) + ' / ' + t(types[road.type])));
        panel.append(entry);
      }
      pager(panel, found.length, first, draw);
    }
    resume();
  }
  home();
  return () => { closed = true; request?.abort(); };
}
