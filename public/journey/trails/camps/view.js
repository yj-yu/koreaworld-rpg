import { button, element, metres, muted, title } from '../widgets.js';
import { regions, load } from './catalog.js';
import { current, eligible, extras, matches, navigate, passport, seasons, site, stamp, types } from './passport.js';

const style = 'width:100%;min-width:0;font:inherit;min-height:44px;box-sizing:border-box;' +
  'border:0;background:var(--field);color:var(--ink);border-radius:10px;padding:7px;margin:3px 0';
const limit = 4;

export function openCamps(root, ctx, exit) {
  const { t } = ctx;
  const book = passport(ctx);
  const missing = seasons.findIndex((_, i) => !book.stamps.some(s => s.season === i));
  const filter = { town: -1, type: 0, extra: 0, season: Math.max(0, missing), fresh: false };
  const active = () => !closed && current(ctx, book);
  const place = s => globalThis.__i18n?.on ? globalThis.__i18n.place?.(s) ?? t(s) : s;
  function labels(list, mask) {
    let text = '';
    for (let i = 0; i < list.length; i++) {
      if (mask & (1 << i)) text += (text ? ', ' : '') + t(list[i]);
    }
    return text;
  }
  const region = r => globalThis.__i18n?.on ? r[1] : r[0];
  const heading = p => t(seasons[p.season]) + ' / ' + place(p.district) + ' / ' + place(p.name);
  let closed = false, controller, page, lastTrip, offset = 0;

  function action(text, fn, primary) {
    const b = button(text, () => { if (active() && root.contains(b)) fn(); }, primary);
    return b;
  }
  function select(label, entries, value, change) {
    const input = element('select', '', style);
    input.setAttribute('aria-label', label);
    for (const [id, text] of entries) input.add(new Option(text, String(id)));
    input.value = String(value);
    input.onchange = () => {
      if (active() && root.contains(input)) change(Number(input.value));
    };
    return input;
  }
  function show(...items) {
    if (controller) {
      controller.abort();
      controller = null;
    }
    root.replaceChildren(...items);
    if (root.parentElement) root.parentElement.scrollTop = 0;
  }
  function notice() {
    return muted(t('2022년 조사 기준이에요. 현재 영업이나 시설 이용을 보장하지 않아요.'));
  }
  function home() {
    lastTrip = null;
    page = null;
    const count = book.stamps.length;
    show(action(t('코스 목록'), exit), title(t('사계절 캠핑 도장') + ' ' + count + ' / 4'),
      muted(t('계절마다 다른 시군구에서 한 곳씩 찾아가세요. 도장 사이는 240 m를 넘어야 해요.')));
    if (book.target) root.append(action(t('목표 확인') + ' / ' + heading(book.target), () => detail(book.target), true));
    for (const p of book.stamps) root.append(muted(heading(p)));
    if (count === 4) root.append(title(t('사계절 완주')));
    root.append(select(t('시도 선택'), [[-1, t('시도 선택')], ...regions.map((r, i) => [i, region(r)])], -1, choose),
      notice(), muted(t('한국문화정보원 캠핑 조사, 한국관광공사 야영장 등록 자료')),
      muted(t('방문 기록은 지금 게임에서만 남아요. 직선거리이며 실제 통행이나 이용 가능 여부는 확인이 필요해요.')));
    if (count || book.target) root.append(action(t('다시 시작'), () => {
      book.stamps.length = 0;
      book.target = null;
      Object.assign(filter, { season: 0, type: 0, extra: 0, fresh: false });
      home();
    }));
  }
  async function choose(i) {
    if (!regions[i]) return;
    show(action(t('시도 선택'), home), muted(t('불러오는 중')));
    controller = new AbortController();
    const { signal } = controller;
    try {
      const result = await load(regions[i], signal);
      if (!active() || signal.aborted) return;
      controller = null;
      page = result;
      filter.town = -1;
      offset = 0;
      list();
    } catch {
      if (!active() || signal.aborted) return;
      lastTrip = null;
      page = null;
      show(action(t('시도 선택'), home), action(t('다시 시도'), () => choose(i)));
    }
  }
  function list() {
    // Preserve native focus and scroll on filter changes. Only the four
    // result buttons and pagination need rebuilding.
    const results = element('div');
    results.setAttribute('aria-live', 'polite');
    const options = names => names.map((name, i) => [1 << i, t(name)]);
    const control = (key, label, entries) => select(label, entries, filter[key], value => {
      filter[key] = value;
      offset = 0;
      draw(results);
    });
    const controls = element('div', '', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px');
    controls.append(control('town', t('모든 시군구'), [[-1, t('모든 시군구')], ...page.towns.map((n, i) => [i, place(n)])]),
      control('season', t('계절 선택'), seasons.map((s, i) => [i, t(s)])),
      control('type', t('모든 야영 유형'), [[0, t('모든 야영 유형')], ...options(types)]),
      control('extra', t('모든 부대시설'), [[0, t('모든 부대시설')], ...options(extras)]));
    const caption = () => (filter.fresh ? '✓ ' : '') + t('새 도장을 받을 수 있는 곳만');
    const toggle = action(caption(), () => {
      filter.fresh = !filter.fresh;
      offset = 0;
      toggle.textContent = caption();
      toggle.setAttribute('aria-pressed', String(filter.fresh));
      draw(results);
    });
    toggle.setAttribute('aria-pressed', String(filter.fresh));
    show(action(t('시도 선택') + ' / ' + region(regions.find(r => r[0] === page.region)), home), controls, toggle, notice(), results);
    draw(results);
  }
  function draw(results) {
    results.replaceChildren();
    const hits = matches(page, filter, ctx.position(), book);
    if (!hits.length) {
      results.append(muted(t('다른 계절이나 조건을 골라 보세요.')), action(t('조건 초기화'), () => {
        const first = page.rows[0][4];
        const season = seasons.findIndex((_, i) => first & (1 << i));
        Object.assign(filter, { season, town: -1, type: 0, extra: 0, fresh: false });
        offset = 0;
        list();
      }));
      return;
    }
    results.append(muted((offset + 1) + ' ~ ' + Math.min(offset + limit, hits.length) + ' / ' + hits.length));
    for (const { row, range } of hits.slice(offset, offset + limit)) {
      const point = site(page, row, filter.season);
      results.append(action(place(point.name) + ' / ' + place(point.district) +
        (range === null ? '' : ' / ' + metres(range)), () => detail(point)));
    }
    if (offset) results.append(action(t('이전'), () => { offset -= limit; draw(results); }));
    if (offset + limit < hits.length) results.append(action(t('다음'), () => { offset += limit; draw(results); }));
  }
  // Keep only the three visible pins while returning to the same detail.
  async function trips(p) {
    const back = action(t('야영장으로'), () => detail(p));
    let signal;
    try {
      if (!lastTrip) {
        show(back, title(place(p.name)), muted(t('불러오는 중')));
        controller = new AbortController();
        signal = controller.signal;
        const { compare, renderTrips } = await import('./day-trips.js');
        if (signal.aborted || !active()) return;
        const pins = await compare(p, signal);
        if (signal.aborted || !active()) return;
        controller = null;
        lastTrip = { point: p, pins, renderTrips };
      }
      lastTrip.renderTrips(lastTrip.pins, { ctx, action, show, active, back, name: place(p.name), place });
    } catch {
      if (!signal?.aborted && active()) {
        lastTrip = null;
        show(back, action(t('다시 시도'), () => trips(p)));
      }
    }
  }
  function detail(p) {
    const prev = lastTrip?.point;
    if (prev && (prev.lat !== p.lat || prev.lon !== p.lon || prev.region !== p.region ||
        prev.district !== p.district)) lastTrip = null;
    const items = [action(t('목록으로'), page ? list : home), title(heading(p)), notice(),
      muted(labels(seasons, p.open)), muted(labels(types, p.kinds))];
    if (p.amenities) items.push(muted(labels(extras, p.amenities)));
    const failure = muted('');
    failure.setAttribute('role', 'status');
    items.push(action(t('지도에 표시'), () => {
      if (!navigate(ctx, book, p) && active()) failure.textContent = t('경로를 불러올 수 없어요.');
    }, true), failure, action(t('주변 체험마을'), () => trips(p)));
    if (!eligible(book, p)) return show(...items, muted(t('이미 방문한 계절, 시군구 또는 가까운 장소예요.')));
    const hint = muted(t('게임에서 120 m 안에 걸어서 도착한 뒤 확인하세요.'));
    show(...items, hint, action(t('도장 찍기'), () => {
      if (!stamp(ctx, book, p)) {
        hint.textContent = t('아직 도착하지 않았어요. 지상에서 거리를 확인하세요.');
        return;
      }
      const next = seasons.findIndex((_, i) => !book.stamps.some(s => s.season === i));
      filter.season = Math.max(0, next);
      home();
    }));
  }
  home();
  return () => {
    closed = true;
    controller?.abort();
    lastTrip = null;
    page = null;
  };
}
