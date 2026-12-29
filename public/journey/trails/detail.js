import { effortPanel } from './effort.js';
import { waypointPanel, direction } from './waypoints.js';
import { nextTarget } from './guidance.js';
import { chainStatus, nextLeg } from './itinerary.js';
import { activeTrip, startTrip } from './session.js';
import { finished, readJournal } from './journal.js';
import { begin, heading } from './walk.js';
import { bearing, distance } from './line.js';
import { reached, remaining, sameGoal, validGoal } from './day-progress.js';
import { button, chart, credits, element, label, metres, muted, summary, title } from './widgets.js';

const statuses = {
  mode: '이동 수단을 확인해 주세요.',
  retrace: '걸었던 구간으로 돌아왔어요.',
  return: '경로 이탈, 마지막 지점으로 돌아오세요.',
  jump: '이동 거리가 너무 길어요. 마지막 지점에서 다시 출발하세요.',
  on: '기록 중',
  done: '구간 완주',
  resume: '이어 걷기',
  waiting: '위치 확인 중',
  start: '출발점으로 이동하세요.'
};
export function detail(root, ctx, line, back, chain, show, plan, requested = null) {
  const { row } = line, { t } = ctx;
  const name = label(row, t);
  const next = nextLeg(line, chain);
  const saved = () => readJournal(ctx.active())?.legs[row.key];
  let trip = activeTrip(ctx);
  if (trip?.line !== line) trip = null;
  const selected = requested ?? trip?.goal;
  const goal = validGoal(selected, row, chain) ? selected : null;
  const anchor = chain.find(r => r.key === goal?.anchor) ?? row;
  const daily = element('div', '', 'font-weight:650;line-height:1.5');
  const entry = saved();
  let state = trip?.state ?? begin(line, entry);
  if (state.day !== null && finished(row, entry) && ctx.isNext?.('trails', row.key)) {
    ctx.arrived?.('trails', row.key);
  }
  const plot = chart(line, t, goal?.key === row.key ? goal.target : null);
  const effort = effortPanel(line, t);
  const route = element('details');
  route.hidden = chain.length < 2;
  let continuous = trip?.continuous ?? !!next;
  function itineraryView() {
    if (chain.length < 2) return;
    const legs = readJournal(ctx.active())?.legs ?? {};
    const { count, total, walked } = chainStatus(chain, legs);
    route.replaceChildren(element('summary', t('연결 구간') + ' ' + count + ' / ' + chain.length +
      ', ' + metres(walked) + ' / ' + metres(total), 'padding:12px 0;cursor:pointer'));
    for (const item of chain) {
      const tag = item.key === row.key ? t('현재 구간') : chainStatus([item], legs).count ? t('구간 완주') : '';
      const b = button(item.part + '. ' + summary(item, t) + (tag ? ' / ' + tag : ''), () => show(item));
      b.disabled = item.key === row.key;
      route.append(b);
    }
  }
  itineraryView();
  const status = element('div', '', 'font-weight:700;margin:8px 0');
  const terrain = muted(''), hint = element('div'), actions = element('div'), spots = waypointPanel(ctx, line, () => trip);
  const meter = element('progress', '', 'width:100%;accent-color:#239e86');
  meter.max = line.length;
  meter.setAttribute('aria-label', t('걸은 거리'));
  const planner = button(t(goal ? '일정으로 돌아가기' : '하루씩 나눠 보기'), () => plan(anchor));
  planner.hidden = !plan;
  let busRequest;
  const buses = element('div');
  const openLabel = t('구간 양끝 버스 찾기');
  function closeBuses() {
    busRequest?.abort();
    busRequest = null;
    buses.replaceChildren();
    busButton.textContent = openLabel;
    busButton.setAttribute('aria-expanded','false');
  }
  const busButton = button(openLabel, async () => {
    if (!ctx.current() || !root.contains(busButton)) return;
    if (busRequest) return closeBuses();
    const request = busRequest = new AbortController();
    busButton.textContent = t('버스 안내 접기');
    busButton.setAttribute('aria-expanded','true');
    buses.replaceChildren(muted(t('불러오는 중')));
    try {
      const { display } = await import('../trail-transit/view.js');
      if (request.signal.aborted || !ctx.current()) return;
      await display(buses,row,ctx,request.signal);
    } catch {
      if (request.signal.aborted || !ctx.current()) return;
      buses.replaceChildren(muted(t('여행 정보를 불러오지 못했어요.')), button(t('다시 시도'), () => {
        if (!request.signal.aborted) { closeBuses(); busButton.click(); }
      }));
    }
  });
  busButton.setAttribute('aria-expanded','false');
  root.replaceChildren(button(t('코스 목록'), back), title(name), muted(summary(row, t)), planner, daily, route, plot.map,
    muted(t('원은 진행 지점, 네모는 도착점이에요.') + (goal?.key === row.key && goal.target ?
      ' ' + t('깃발은 오늘 목표예요.') : '')), status, meter, terrain, hint, effort.box, actions, busButton, buses, spots.box, credits(t));
  if (root.parentElement) root.parentElement.scrollTop = 0;
  const refresh = () => {
    if (trip && !trip.current()) {
      trip = null;
      state = begin(line, saved());
      itineraryView();
      controls();
    }
    if (trip) state = trip.state;
    const { at, day } = state, guide = heading(line, state.reason === 'retrace' ? state.backAt : at);
    if (goal) {
      const lineText = reached(goal, row, state) ? t('하루 목표 달성') :
        t('오늘 목표까지') + ' ' + metres(remaining(goal, row, at, chain));
      daily.textContent = t('여행일') + ' ' + goal.ordinal + ' / ' + goal.total + ', ' + lineText;
    }
    plot.update(at);
    effort.update(at);
    meter.value = at;
    status.textContent = t(statuses[state.reason]) + ' / ' + metres(at) + ' / ' +
      (day ? '100%' : Math.floor(at * 100 / line.length) + '%');
    terrain.textContent = t('추정 고도') + ' ' + Math.round(guide.here.height) + ' m / ' +
      t('최고점') + ' ' + row.high + ' m' + (guide.grade == null ? '' : ' / ' + t('앞쪽 경사') + ' ' + guide.grade + '%');
    if (day) {
      hint.textContent = t('게임 완주 인증') + ' ' + new Date(day * 86400000).toISOString().slice(0, 10);
    } else if (state.reason === 'retrace') {
      hint.textContent = direction(guide.bearing, t) + ' / ' + t('기록 지점까지') + ' ' + metres(at - state.backAt);
    } else if (!state.last) {
      const pos = ctx.position();
      hint.textContent = pos ? t('복귀 방향') + ' ' + direction(bearing(pos, guide.here), t) + ' ' + metres(distance(pos, guide.here)) : t('위치 확인 중');
    } else {
      const turn = guide.turn;
      hint.textContent = direction(guide.bearing, t) + ' ' + Math.round(guide.bearing) + '°' +
        (turn ? ', ' + turn.in + ' m ' + t(turn.side === 'back' ? '급하게 굽은 길' : turn.side === 'left' ? '왼쪽으로' : '오른쪽으로') : '');
    }
    spots.update(state);
  };
  let replacement;
  function start() {
    const run = startTrip(ctx, line, continuous || goal ? chain : [], goal, replacement);
    if (!run) { ctx.notify(t('여행 기록을 확인해 주세요.')); return false; }
    trip = run;
    trip.render = refresh;
    trip.advance = show;
    controls();
    refresh();
    return true;
  }
  function controls() {
    actions.replaceChildren();
    if (goal && reached(goal, row, state)) {
      actions.append(button(t('다음 걷기 일정 확인'), () => plan(anchor), true));
      return;
    }
    if (state.day !== null) {
      if (next) actions.append(button(t('다음 구간 보기'), () => show(next, goal), true));
      return;
    }
    if (goal && trip && !sameGoal(trip.goal, goal)) {
      actions.append(muted(t('기존 기록을 멈춘 뒤 새 목표로 출발하세요.')),
        button(t('기록 일시 정지'), () => trip?.stop()));
      return;
    }
    if (goal) actions.append(muted(t('하루 목표에 도착하면 자동으로 기록을 멈춰요.')));
    const previous = saved();
    replacement = previous && previous.revision !== row.revision ? previous : null;
    if (replacement) {
      actions.append(muted(t('경로가 바뀌었어요. 출발하면 이 구간의 기존 기록을 교체해요.')));
    }
    actions.append(muted(t(row.group === 'cycle' ? '자전거 또는 걸어서 이동하세요.' : '걸어서만 기록할 수 있어요.')));
    if (next && !trip && !goal) {
      const toggle = element('label', '', 'display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer');
      const check = element('input', '', 'accent-color:#239e86;min-height:18px;min-width:18px');
      check.type = 'checkbox';
      check.checked = continuous;
      check.onchange = () => { continuous = check.checked; };
      toggle.append(check, t('다음 미방문 구간도 이어서 기록'));
      actions.append(toggle);
    }
    if (!trip) actions.append(button(t(state.at ? '이어 걷기' : '기록 시작'), start, true));
    else actions.append(button(t('기록 일시 정지'), () => trip?.stop()));
    actions.append(button(t(state.at ? '기록 지점으로 이동' : '출발점으로 이동'), async () => {
      if (!trip && !start()) return;
      const p = line.point(state.at);
      await ctx.go(p.lat, p.lon, name);
    }, !!trip));
    actions.append(button(t('길 안내 켜기'), () => {
      if (!trip && !start()) return;
      const p = nextTarget(line, state);
      ctx.navigate(p.lat, p.lon, name);
    }));
  }
  if (trip) { trip.render = refresh; trip.advance = show; }
  controls();
  refresh();
  return () => { busRequest?.abort(); if (trip?.render === refresh) trip.render = trip.advance = null; };
}
