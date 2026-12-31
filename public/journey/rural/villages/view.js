import { provinces, programs } from './catalog.js';
import { arrived, filter, pageSize, position, reach, reader } from './directory.js';
import { km } from '../view.js';

// Remember the last routed province for the same actor. No destination,
// data page or location watcher survives closing the guide.
const routes = new WeakMap();

export function mount(root, ui, ctx, back) {
  const { line, box, row, button, select, add } = ui;
  const { t, game } = ctx;
  const owner = ctx.active(), source = reader();
  const lang = globalThis.__i18n;
  function place(text) {
    if (!lang?.on || !lang.place) return text;
    // Translate each name once. The phone would romanize a parenthetical
    // Korean name a second time. Separate the long standard village suffix.
    const m = /^(.+?)(어촌|농촌)?체험휴양마을$/.exec(text);
    if (!m) return lang.place(text);
    const suffix = m[2]?.startsWith('어촌') ? ' Fishing Village'
      : m[2] ? ' Farm Village' : ' Experience Village';
    return lang.place(m[1]) + suffix;
  }
  const regions = provinces.map(([ko, en], i) => [i, lang?.on ? en : ko]);
  let request;
  let live = true, data, generation = 0, town = -1, category = -1;
  const current = () => live && ctx.current?.() !== false && ctx.active() === owner;
  const previous = routes.get(game);
  const resume = previous && previous.owner === owner ? previous.province : -1;
  if (previous) routes.delete(game);

  root.replaceChildren();
  root.scrollTop = 0;
  const top = add(root, 'section');
  const title = row(top);
  line(title, t('체험마을 찾기'), true);
  button(title, t('출하 화면'), () => { if (live) back(); });
  line(top, t('공공데이터포털, 2026년 9월 기준입니다. 체험 내용과 운영 여부는 달라질 수 있어요.'));
  line(top, t('게임 지도에 마을 대표 지점을 표시합니다. 실제 입구와 다를 수 있어요.'));
  select(top, '시도 선택', [[-1, t('지역을 선택하세요')], ...regions], resume, id => choose(Number(id)));
  const section = add(root, 'div');

  async function choose(index) {
    if (!current()) return;
    const token = ++generation;
    data = null;
    town = category = -1;
    request?.abort();
    request = undefined;
    source.cancel();
    section.replaceChildren();
    if (index < 0) return;
    line(section, t('체험마을을 불러오는 중입니다.')).setAttribute('role', 'status');
    try {
      const result = await source.read(index);
      if (current() && token === generation && result) {
        data = result;
        controls(index);
      }
    } catch {
      if (!current() || token !== generation) return;
      section.replaceChildren();
      line(section, t('체험마을 목록을 불러오지 못했어요.')).setAttribute('role', 'alert');
      button(row(section), t('다시 시도'), () => { if (token === generation) choose(index); });
    }
  }

  function controls(province) {
    section.replaceChildren();
    const form = row(section);
    const all = [-1, t('전체')];
    const token = generation;
    const valid = () => current() && token === generation;
    const districts = data.towns.map((text, id) => [id, place(text)]);
    select(form, '시군구', [all, ...districts], town, id => {
      if (!valid()) return;
      town = Number(id);
      show(0);
    });
    const available = data.rows.reduce((bits, record) => bits | record[4], 0);
    const categories = programs.map(([, title], id) => [id, t(title)]).filter(([id]) => available & (1 << id));
    select(form, '체험 분류', [all, ...categories], category, id => {
      if (!valid()) return;
      category = Number(id);
      show(0);
    });
    const en = !!lang?.on;
    const tools = row(section);
    const status = line(section, '');
    status.setAttribute('role', 'status');
    let index, transport, onlyRoutes = false;
    function menu() {
      tools.replaceChildren();
      if (!index) {
        button(tools, en ? 'Bus stops and routes' : '정류장과 버스 노선', loadBus);
        return;
      }
      button(tools, en ? 'All villages' : '모든 마을', () => {
        if (!valid()) return;
        index = transport = undefined;
        onlyRoutes = false;
        status.textContent = '';
        menu();
        show(0);
      });
      const caption = onlyRoutes ? (en ? 'Include stop pins' : '정류장도 포함') : (en ? 'Routes only' : '노선만 보기');
      button(tools, caption, () => {
        if (!valid()) return;
        onlyRoutes = !onlyRoutes;
        menu();
        show(0);
      });
    }
    async function loadBus() {
      if (!valid() || request || index) return;
      const token = request = new AbortController();
      status.textContent = en ? 'Loading bus stops' : '정류장을 불러오는 중입니다.';
      try {
        const module = await import('./ride-card.js');
        if (!valid() || token !== request) return;
        const pins = await module.load(data, token.signal);
        if (!valid() || token !== request) return;
        if (!pins.size) {
          status.textContent = en ? 'No matching stops in this province.' : '이 지역에 연결된 정류장이 없어요.';
          return;
        }
        index = pins;
        transport = module.transport;
        status.textContent = en
          ? 'Game routes and straight-line distances. A stop pin alone does not confirm service.'
          : '게임 노선과 직선거리입니다. 정류장만 표시된 곳은 운행 여부를 알 수 없어요.';
        menu();
        show(0);
      } catch {
        if (valid() && token === request) status.textContent = en
          ? 'Could not load stops. Try again.' : '정류장을 불러오지 못했어요. 다시 시도하세요.';
      } finally {
        if (request === token) request = undefined;
      }
    }
    menu();
    const results = add(section, 'div');
    let revision = 0;
    function show(page) {
      if (!valid()) return;
      const matches = filter(data, town, category, ctx.position());
      const list = index ? matches.filter(({row}) => onlyRoutes ? index.get(row)?.rides.length : index.has(row)) : matches;
      const total = Math.ceil(list.length / pageSize);
      const id = ++revision;
      const here = () => valid() && id === revision;
      results.replaceChildren();
      const note = line(results, list.length
        ? t('가까운 순') + ' / ' + list.length + ' (' + (page + 1) + ' / ' + total + ')'
        : t('조건에 맞는 체험마을이 없어요.'));
      note.setAttribute('role', 'status');
      if (total > 1) {
        const nav = row(results);
        button(nav, t('이전'), () => { if (here()) show(page - 1); }, false, !page);
        button(nav, t('다음'), () => { if (here()) show(page + 1); }, false, page === total - 1);
      }
      let previousNotice;
      for (const { row: item, d } of list.slice(page * pageSize, (page + 1) * pageSize)) {
        const label = place(item[0]);
        const card = box(results, label);
        line(card, place(data.towns[item[1]]) + ' / ' + km(d));
        line(card, categories.filter(([bit]) => item[4] & (1 << bit)).map(([, text]) => text).join(', '));
        if (index) transport(card, index.get(item), ui, en, place, (lat, lon, name) => {
          if (ctx.navigate(lat, lon, name) && game) routes.set(game, { owner, province });
        }, here);
        const actions = row(card);
        const message = line(card, '');
        message.setAttribute('role', 'status');
        button(actions, t('길 안내'), () => {
          if (!here()) return;
          const point = position(item);
          if (ctx.navigate(point.lat, point.lon, label) && game) routes.set(game, { owner, province });
        }, true);
        button(actions, t('도착 확인'), () => {
          if (!here()) return;
          if (previousNotice) previousNotice.textContent = '';
          previousNotice = message;
          message.textContent = arrived(ctx, item) ? t('체험마을 근처에 도착했어요.')
            : t('걸어서 대표 지점 가까이 가세요.') + ' ' + t('판정 거리') + ' ' + reach + ' m';
          message.scrollIntoView?.({ block: 'nearest' });
        });
      }
    }
    show(0);
  }

  if (resume >= 0) choose(resume);
  return () => {
    live = false;
    request?.abort();
    request = undefined;
    source.cancel();
    data = null;
    section.replaceChildren();
  };
}
