import { button, element, muted, title, metres } from '../widgets.js';
import { distance } from '../line.js';
import { regions, sports, load } from './catalog.js';
import { available, confirm, goal, nearby, pin, place, radius, round } from './round.js';

const style = 'font:inherit;width:100%;min-height:44px;box-sizing:border-box;background:var(--field);color:var(--ink);border:0;border-radius:10px;padding:8px;margin:4px 0';
const limit = 6;

export function openSports(root, ctx, exit) {
  const { t } = ctx;
  const game = round(ctx);
  const filter = { town: -1, sport: 0, free: false };
  const tags = bits => sports.filter((_, i) => bits & (1 << i)).map(s => t(s)).join(', ');
  function name(text) {
    if (!globalThis.__i18n?.on) return text;
    // The place translator recognizes whole words. Some registers join
    // the locality and court type, so separate the known suffix for display.
    const words = text.replace(/([가-힣0-9])(풋살구장|풋살장|테니스장|배드민턴장|축구장|야구장|농구장|배구장|족구장|탁구장|파크골프장|게이트볼장)$/, '$1 $2');
    return globalThis.__i18n.place?.(words) ?? t(words);
  }
  const regionLabel = ([ko, en]) => globalThis.__i18n?.on ? en : ko;
  let closed = false, request, page, offset = 0;
  const active = () => !closed && ctx.current() && ctx.active() === game.owner;
  function action(label, fn, primary) {
    const b = button(label, () => { if (active() && root.contains(b)) fn(); }, primary);
    return b;
  }
  function replace(...items) {
    root.replaceChildren(...items);
    if (root.parentElement) root.parentElement.scrollTop = 0;
  }
  function select(label, options, value, update) {
    const field = element('select', '', style);
    field.setAttribute('aria-label', label);
    for (const [id, name] of options) field.add(new Option(name, String(id)));
    field.value = String(value);
    field.onchange = () => {
      if (active() && root.contains(field)) update(Number(field.value));
    };
    return field;
  }
  function reset() {
    game.visits.length = 0;
    game.target = null;
    home();
  }
  function home() {
    request?.abort();
    page = null;
    const count = game.visits.length;
    const done = count === goal;
    replace(action(t('코스 목록'), exit), title(t('운동장 세 곳 돌기')),
      muted(t('240 m 넘게 떨어진 운동 장소 세 곳을 골라 각각 걸어서 도착을 확인하세요.')),
      title((done ? t('세 곳 완주') : t('방문한 운동장')) + ' ' + count + ' / ' + goal));
    if (!done && game.target) root.append(action(t('목표 확인') + ' / ' + name(game.target.name), () => detail(game.target), true));
    for (const point of game.visits) root.append(muted(name(point.town) + ' / ' + name(point.name)));
    root.append(select(t('시도 선택'), [[-1, t('시도 선택')], ...regions.map((r, i) => [i, regionLabel(r)])], -1, choose));
    if (count || game.target) root.append(action(t('다시 시작'), reset));
    root.append(muted(t('방문 기록은 지금 게임에서만 남아요. 직선거리이며 실제 통행이나 이용 가능 여부는 확인이 필요해요.')),
      muted(t('공공데이터포털 도시공원, 공공시설 개방 정보 (2025~2026)')));
  }
  async function choose(index) {
    if (!regions[index]) return;
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    const back = action(t('시도 선택'), home);
    replace(back, muted(t('불러오는 중')));
    try {
      const result = await load(index, signal);
      if (!active() || signal.aborted) return;
      page = result;
      offset = 0;
      filter.town = -1;
      list();
    } catch {
      if (!active() || signal.aborted) return;
      replace(back, muted(t('여행 정보를 불러오지 못했어요.')), action(t('다시 시도'), () => choose(index)));
    }
  }
  function list() {
    const update = key => value => {
      filter[key] = value;
      offset = 0;
      list();
    };
    const towns = page.towns.map((town, i) => [i, name(town)]).sort((a, b) => a[1].localeCompare(b[1]));
    const all = nearby(page, filter, ctx.position());
    const free = action(t('무료로 등록된 종목만'), () => update('free')(!filter.free), filter.free);
    free.setAttribute('aria-pressed', String(filter.free));
    const region = regionLabel(regions.find(([key]) => key === page.province));
    replace(action(t('시도 선택'), home), title(region + ' / ' + t('가까운 순') + ' / ' + all.length),
      select(t('시군구'), [[-1, t('모든 시군구')], ...towns], filter.town, update('town')),
      select(t('종목'), [[0, t('모든 종목')], ...sports.map((s, i) => [1 << i, t(s)])], filter.sport, update('sport')),
      free);
    if (filter.free) root.append(muted(t('공원은 무료 여부를 알 수 없어 제외합니다.')));
    if (!all.length) root.append(muted(t('선택한 조건에 맞는 장소가 없어요.')), action(t('조건 초기화'), () => {
      filter.free = false;
      filter.sport = 0;
      update('town')(-1);
    }));
    for (const { row, range } of all.slice(offset, offset + limit)) {
      const point = place(page, row);
      const b = action(name(point.name), () => detail(point));
      b.append(muted(name(point.town) + (range == null ? '' : ' / ' + metres(range))),
        muted(tags(filter.free ? point.free : point.mask)));
      if (!available(game.visits, point)) b.append(muted(t('이미 방문한 시설이거나 너무 가까워요.')));
      root.append(b);
    }
    const move = by => { offset += by; list(); };
    if (offset) root.append(action(t('이전'), () => move(-limit)));
    if (offset + limit < all.length) root.append(action(t('다음'), () => move(limit)));
  }
  function detail(point) {
    const pos = ctx.position();
    const within = pos && distance(pos, point) <= radius;
    const eligible = available(game.visits, point);
    replace(action(t('목록으로'), page ? list : home), title(name(point.name)),
      muted(name(point.town) + (pos ? ' / ' + metres(distance(pos, point)) : '')),
      muted(t(point.park ? '도시공원' : '개방시설') + ' / ' + tags(point.mask)));
    if (point.free) root.append(muted(t('무료로 등록된 종목') + ' / ' + tags(point.free)));
    root.append(muted(t('요금과 예약은 달라질 수 있어요. 지도에는 시설의 대표 위치를 표시해요.')));
    if (game.visits.length === goal) root.append(muted(t('세 곳 완주')));
    else if (!eligible) root.append(muted(t('이미 방문한 시설이거나 너무 가까워요.')));
    else {
      root.append(action(t('운동장 도착 확인'), () => {
        if (confirm(ctx, game, point)) home();
        else {
          detail(point);
          ctx.notify(t('대표 위치 120 m 안에서 도보 상태로 확인하세요.'));
        }
      }, within));
    }
    root.append(action(t('지도에 표시'), () => pin(ctx, game, point), !within));
  }
  home();
  return () => {
    closed = true;
    request?.abort();
    page = null;
  };
}
