import { capePanel, fieldTrip } from './cape-panel.js';
import { stationMap } from './south-map.js';
import { tickets, showPace } from './south-race.js';
import { raceRecords } from './south-ticket.js';
import { compareBox, tripFilters } from './south-compare.js';
import { drawYard, yard } from './south-yard.js';
import { towns, encounters, startTrip, choices, travel, limit } from './south-road.js';
import { directions } from './south-guide.js';
import { stops, clock, tripCard } from './south-card.js';

const records = raceRecords();
let opponent = null, parked = null;
let coast = null, practiceTime = 0;
let dispatch = false;
let shift = null, filters = tripFilters();
let book = [startTrip()], cursor = 0, via = 0, plan = null, confirm = null;
const waypoints = [null, ...Object.keys(encounters).slice(1)];
const terms = {
  work: ['근무 중', 'Working'],
  coach: ['고속버스', 'Coach'], rail: ['열차', 'Train'], local: ['시외버스', 'Regional bus'],
  hike: ['걸어서', 'Hike'], meal: ['국밥', 'Hot meal'], room: ['민박에서 아침 6시까지', 'Guesthouse until 6 am'],
  bench: ['무료 쉼터에서 아침 8시까지', 'Free shelter until 8 am'],
  late: ['도착 기한 초과', 'Past deadline'], fare: ['잔액 부족', 'Short of cash'],
  tired: ['체력 부족', 'Need rest'], overnight: ['오늘 운행 종료', 'Last departure gone'],
  full: ['든든함', 'Already full'], quota: ['하루 두 번 완료', 'Both shifts done here'],
  closed: ['오늘 마감', 'Closed for the day'], fly: ['비행', 'Flying'], jump: ['순간이동', 'Teleporting'],
  stranded: ['남은 시간에 할 수 있는 일이 없습니다.', 'No moves left before the deadline.'],
};
const won = x => '₩' + Math.abs(x).toLocaleString('en-US');

export function southPanel(ui) {
  const { main, tr, add, action, select, signal } = ui;
  const s = book[cursor];
  const city = id => tr(...towns[id]);
  const word = id => tr(...terms[id]);
  const when = n => clock(n, tr);
  const line = a => {
    if (a.kind === 'work') {
      const [ko, en, work, job] = encounters[a.from || s.at];
      return tr(ko, en) + ' / ' + tr(work, job);
    }
    return word(a.kind) + (a.from ? a.from !== a.to ? ' → ' + city(a.to) : '' :
      a.to !== s.at ? ' → ' + city(a.to) : '');
  };
  const pay = a => (a.cost > 0 ? '−' : '+') + won(a.cost);
  function step(id) {
    const next = travel(s, id);
    if (!next) return;
    if (plan?.log[cursor]?.id !== id || next.end) plan = null;
    if (next.at === 'cape') records.record(next);
    book.splice(cursor + 1, Infinity, next);
    cursor++;
    confirm = null;
  }
  if (dispatch) {
    const leave = () => { dispatch = false; };
    const loading = add(main, 'p', tr('분실물 센터 여는 중', 'Opening the lost property desk'));
    import('./dispatch-panel.js').then(async ({ dispatchPanel }) => {
      if (signal.aborted) return;
      loading.remove();
      await dispatchPanel(ui, leave);
    }).catch(() => {
      if (signal.aborted) return;
      loading.remove();
      action(main, 'southDeskBack', tr('센터를 열 수 없습니다. 여행으로', 'Desk unavailable. Back to trip'), leave);
    });
    return;
  }
  if (coast) {
    return capePanel(ui, coast, () => { coast = null; }, code => {
      step('walk-' + code);
      coast = null;
    });
  }
  if (shift) {
    return drawYard(ui, shift, () => { shift = null; }, code => {
      step('dock-' + code);
      shift = null;
    });
  }
  const heading = add(main, 'article');
  heading.dataset.key = 'southStatus';
  heading.setAttribute('role', 'status');
  add(heading, 'strong', city(s.at) + ' / ' + when(s.time));
  add(heading, 'p', won(s.money) + tr(' / 체력 ', ' / Energy ') + s.stamina + '/10' +
    tr(' / 인연 ', ' / Friends ') + s.met.length);
  add(heading, 'small', stops(s).map(a => city(a.to)).join(' → '));
  if (s.log.length) {
    const last = s.log.at(-1);
    add(heading, 'small', line(last) + ' ' + pay(last));
    if (last.handling) {
      add(heading, 'small', tr('운반 수당 포함 ', 'Includes handling bonus ') + won(last.handling.bonus));
    }
    if (last.kind === 'work') add(heading, 'p', tr(...encounters[s.at].slice(4)));
  }
  const bar = add(main, 'nav');
  const seek = delta => { cursor += delta; plan = confirm = null; };
  action(bar, 'southUndo', tr('되돌리기', 'Undo'), () => seek(-1), !cursor);
  action(bar, 'southRedo', tr('다시 진행', 'Redo'), () => seek(1), cursor === book.length - 1);
  action(bar, 'southRestart', tr('처음부터', 'Start over'), () => { confirm = 'reset'; }, book.length === 1);
  if (confirm) {
    add(main, 'p', confirm === 'reset' ? tr('현재 여정을 지울까요?', 'Discard this journey?') :
      word(confirm) + tr('을 선택하면 도전이 끝납니다.', ' ends this attempt.'));
    const ask = add(main, 'nav');
    action(ask, 'southStay', tr('취소', 'Cancel'), () => { confirm = null; });
    action(ask, 'southAccept', tr('확인', 'Confirm'), () => {
      if (confirm !== 'reset') return step(confirm);
      opponent = null;
      book = [startTrip()];
      via = cursor = 0;
      filters = tripFilters();
      plan = confirm = null;
    });
    return;
  }
  action(main, 'southDesk', tr('막차 분실물 센터 / 환승 도전', 'Last coach / Transfer challenge'), () => { dispatch = true; });
  const current = { book, cursor, opponent };
  const install = incoming => {
    parked = current;
    ({ book, cursor, opponent } = incoming);
    filters = tripFilters();
    via = 0;
    plan = confirm = null;
  };
  tickets(ui, current, {
    city, when, line, won, records, parked, install, swap: () => install(parked),
  });
  showPace(ui, current, { city, word, when, won, stop() { opponent = null; } });
  const refreshMap = stationMap(ui, {
    s, opponent, plan, city, word, when, won, step,
    setRoute(id, journey) { via = waypoints.indexOf(id); plan = journey; },
  });
  if (s.at === 'cape') {
    add(main, 'h3', tr('땅끝 도착! 나의 여행 한 장', 'Made it! My travel card'));
    const canvas = add(main, 'canvas');
    canvas.dataset.key = 'southCard';
    tripCard(s, canvas, tr);
    const last = s.log.at(-1);
    if (last.walk) {
      action(main, 'southViewCape', tr('촬영 기록과 사진첩', 'View hike and prints') + ' / ★ ' + last.walk.score,
        () => { coast = fieldTrip(last.depart, 'review', last.walk.code); });
    }
    const a = add(main, 'a', tr('여행 엽서 저장 (PNG)', 'Save postcard (PNG)'));
    a.style.color = '#a8edd8';
    a.download = 'seoul-to-ttangkkeut.png';
    a.href = canvas.toDataURL('image/png');
    for (const id of s.met) {
      const [ko, en, , , sentence, phrase] = encounters[id];
      add(main, 'p', city(id) + ' / ' + tr(ko, en) + ' / ' + tr(sentence, phrase));
    }
  } else if (s.end) {
    add(main, 'p', word(s.end) + tr(' 도전 종료. 되돌려 다른 길을 찾아보세요.', ' Trip over. Undo to try another way.'));
  } else {
    add(main, 'p', tr('만 원으로 땅끝까지 / 기한 ', 'Reach Ttangkkeut on ₩10,000 by ') + when(limit));
    add(main, 'small', tr('가상 요금과 시각입니다. 지역마다 하루 두 번 일하고 연속 근무하면 보수가 오릅니다. 게임 지갑은 그대로입니다.',
      'Fictional fares and times. Work twice per town per day. Consecutive shifts pay more. Your game wallet stays unchanged.'));
    const field = add(main, 'details');
    field.dataset.key = 'southPractice';
    add(field, 'summary', tr('땅끝까지 네 장 / 사진 여행', 'Four frames to the cape'));
    add(field, 'small', tr('직접 걷기는 해남에서 오전 10시까지 체력 9 이상일 때 열립니다. 도보 470분에는 전망대 관람이 포함됩니다. 연습에서는 여행 기록을 바꾸지 않습니다.',
      'Walk from Haenam by 10 am with 9 energy. The 470 minutes include time at the lookout. Practice leaves your trip unchanged.'));
    const practice = add(field, 'nav');
    const times = [480, 360, 600, 1830, 1950, 3240, 3420];
    const time = add(practice, 'select');
    time.dataset.key = 'southPracticeTime';
    time.setAttribute('aria-label', tr('연습 출발', 'Practice start'));
    times.forEach((t, i) => { add(time, 'option', when(t)).value = String(i); });
    time.value = String(practiceTime);
    time.onchange = () => { practiceTime = Number(time.value); };
    action(practice, 'southTryWalk', tr('연습하기', 'Practice'), () => {
      coast = fieldTrip(times[practiceTime], 'practice');
    });
    const options = add(main, 'nav');
    select(options, 'southVia', tr('경유지', 'Via'), waypoints.map(id => id ?
      tr('경유 ', 'Via ') + city(id) : tr('경유지 자유', 'Any route')), via, i => { via = i; plan = null; });
    const guide = add(options, 'button', tr('길 찾기', 'Find route'));
    guide.dataset.key = 'southGuide';
    guide.type = 'button';
    const result = add(main, 'div');
    result.setAttribute('aria-live', 'polite');
    function show() {
      result.replaceChildren();
      if (!plan) {
        add(result, 'p', tr('가능한 경로가 없습니다. 경유지를 바꾸거나 되돌려 보세요.', 'No route. Change the stop or undo a turn.'));
        return;
      }
      const next = plan.log[cursor];
      if (next.kind === 'hike') {
        action(result, 'southStartWalk', tr('직접 걸으며 촬영', 'Walk and take photos'), () => {
          coast = fieldTrip(next.depart, 'trip');
        }).className = 'go';
      }
      action(result, 'southHint', tr('추천 한 수 / ', 'Next / ') + line(next), () => step(next.id));
      const detail = add(result, 'details');
      add(detail, 'summary', tr('도착 ', 'Arrival ') + when(plan.time) + ' / ' + won(plan.money));
      for (const a of plan.log.slice(cursor)) add(detail, 'small', when(a.depart) + ' / ' + line(a) + ' ' + pay(a));
    }
    const hiking = add(field, 'button', tr('해남에서 걷는 경로 찾기', 'Plan a trip ending on foot'));
    hiking.type = 'button';
    hiking.dataset.key = 'southPlanHike';
    const compute = async onFoot => {
      hiking.disabled = true;
      guide.disabled = true;
      result.textContent = tr('경로 계산 중', 'Checking connections');
      const found = await directions(s, waypoints[via], signal, undefined,
        onFoot ? { avoid: ['local-cape'], priority: 'work' } : undefined);
      if (signal.aborted) return;
      hiking.disabled = guide.disabled = false;
      plan = found;
      refreshMap(plan);
      show();
    };
    hiking.onclick = () => compute(true);
    guide.onclick = () => compute(false);
    if (plan) show();
    compareBox(ui, {
      s, via: waypoints[via], when, word, won, city, line, pay, filters,
      choose(journey) { plan = journey; },
    });
    const list = choices(s);
    for (const moving of [false, true]) {
      add(main, 'h3', moving ? tr('다음 차편과 도보', 'Connections and walks') : tr('일과 휴식', 'Work and rest'));
      for (const a of list.filter(x => (x.to !== s.at) === moving)) {
        const box = add(main, 'article');
        action(box, 'southGo-' + a.id, line(a), () => step(a.id), !!a.reason);
        if (a.kind === 'hike' && !a.reason) {
          action(box, 'southCape', tr('직접 걷기', 'Interactive walk'), () => { coast = fieldTrip(a.depart, 'trip'); });
        }
        if (a.id === 'work' && !a.reason) {
          action(box, 'southYard', tr('직접 운반 / 수당 ₩600~1,200', 'Handle cargo / extra ₩600 to 1,200'),
            () => { shift = yard(s.at, s.shifts === 1); });
        }
        const effort = Math.min(10 - s.stamina, -a.effort);
        add(box, 'small', when(a.depart) + ' → ' + when(a.time));
        add(box, 'small', pay(a) + tr(' / 체력 ', ' / Energy ') + (effort > 0 ? '+' : '') + effort +
          (a.reason ? ' / ' + word(a.reason) : ''));
      }
    }
    const quit = add(main, 'details');
    add(quit, 'summary', tr('도전 포기', 'End attempt'));
    for (const key of ['fly', 'jump']) action(quit, 'southQuit-' + key, word(key), () => { confirm = key; });
  }
  if (!s.log.length) return;
  const history = add(main, 'details');
  add(history, 'summary', tr('여행 가계부', 'Trip ledger'));
  let total = 10000;
  for (const [i, a] of s.log.entries()) {
    total -= a.cost;
    if (a.handling) {
      action(history, 'southReplay' + i, city(a.from) + tr(' 운반 기록 ', ' replay ') + '+' + won(a.handling.bonus),
        () => { shift = yard(a.from, a.handling.second, a.handling.code); });
    }
    add(history, 'p', when(a.depart) + ' / ' + city(a.from) + ' / ' + line(a) + ' ' + pay(a) + ' → ' + won(total));
  }
}
