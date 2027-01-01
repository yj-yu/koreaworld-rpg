import { stages, instruments, entry, exit } from './fan-stages.js';
import { fanMap, fanSteps, criteria, compareFan } from './fan-route.js';
import { fanCast, fanDesk, fanJobs, fanSong, fanTrip, readFan } from './fan-pass.js';
import { transferControls } from './transfer-controls.js';
import { award } from './fan-passport.js';
import { show } from './band-show.js';

const sessions = new Map();
export function fanPanel(root, ui, db, helpers, leave) {
  const { add, tr } = ui;
  const { heading, button, select, city, time, money } = helpers;
  const tools = transferControls(add, 'FAN1');
  const version = db.sample + '/' + db.hash;
  if (!sessions.has(version)) sessions.set(version, {
    map: fanMap(db), desks: new Map(), active: new Map(), best: new Map(), stamps: new Map(), index: 0,
  });
  const book = sessions.get(version);
  const title = i => tr(...fanJobs[i].title);
  const min = n => n === Infinity ? tr('이동 없음', 'No travel') : n + tr('분', ' min');
  const name = id => id === null ? tr('귀가', 'Return home') : tr(...stages[id].title);
  const label = id => id === null ? city(job.home) : city(stages[id].venue) + ' / ' + name(id);
  const parts = bits => instruments(bits, tr) || tr('없음', 'None');
  const reason = {
    more: tr('다른 공연장에 더 들러야 합니다.', 'Visit more venues first.'),
    seen: tr('이미 방문한 공연장', 'Already visited'),
    late: tr('입장 마감 시간 경과', 'Doors closed'),
    delay: tr('지연 여유 부족', 'Not enough delay tolerance'),
    budget: tr('예산 초과', 'Over budget'),
    parts: tr('필수 악기 누락', 'Missing instruments'),
    must: tr('필수 공연장 누락', 'Required venue missing'),
    missing: tr('시간 안에 도착할 편이 없습니다.', 'No service arrives in time.'),
  };
  const goals = {
    cost: tr('최저 요금', 'Lowest fare'), home: tr('빠른 귀가', 'Earliest home'),
    rides: tr('최소 탑승', 'Fewest rides'), margin: tr('최대 여유', 'Largest cushion'),
  };
  let desk, job, filter = 'available', page = 0;
  function enter(i) {
    if (!book.desks.has(i)) book.desks.set(i, fanDesk(book.map, i));
    book.index = i;
    desk = book.desks.get(i);
    job = desk.job;
    page = 0;
    filter = 'available';
  }
  function summary(p) {
    return time(p.at) + ' / ' + money(p.cost) + ' / ' + p.rides + tr('회 탑승', ' rides') +
      tr(' / 여유 ', ' / Cushion ') + min(p.margin);
  }
  function linkDetails(parent, link) {
    if (!link.legs.length) add(parent, 'small', tr('같은 터미널에서 이동', 'Stay at this terminal'));
    for (const leg of link.legs) {
      add(parent, 'p', time(leg.depart) + ' ' + city(leg.from) + ' → ' + time(leg.arrive) + ' ' +
        city(leg.to) + ' / ' + money(leg.fare));
    }
  }
  function route(parent, state, edit = false) {
    for (const [i, { id, link }] of state.rows.entries()) {
      const row = add(parent, 'details');
      add(row, 'summary', (i + 1) + '. ' + name(id) + ' / ' + money(link.cost));
      linkDetails(row, link);
      if (id !== null) {
        const stage = stages[id];
        add(row, 'p', city(stage.venue) + ' / ' + time(stage.start) + ' ~ ' + time(stage.end) + ' / ' + parts(stage.mask));
      }
      if (edit) button(row, 'FanTrim' + i, tr('여기부터 다시', 'Replan from here'), () => update(() => desk.truncate(i)));
    }
  }
  function update(action) {
    action();
    page = 0;
    board();
  }
  function board() {
    heading(tr('하루 공연 여권', 'One-day festival pass'));
    button(root, 'FanExit', tr('배차표로', 'Booking desk'), leave);
    select(root, 'FanJob', tr('관람 미션', 'Festival challenge'), fanJobs.map((j, i) =>
      [i, (book.best.has(i) ? '✓ ' : '') + (i + 1) + '. ' + title(i)]), desk.index, v => { enter(Number(v)); board(); });
    button(root, 'FanPair', tr('둘이 가는 축제', 'Festival for two'), pair);
    button(root, 'FanArchive', tr('도장 수첩 ', 'Stamp book ') + book.stamps.size + '/' + stages.length, archive);
    const active = book.active.get(desk.index);
    if (active) button(root, 'FanResume', tr('관람 계속 ', 'Resume ') + active.shows.length + '/' + job.count, () => trip(active));
    const state = desk.current;
    const intro = add(root, 'article');
    add(intro, 'strong', city(job.home) + ' / ' + time(job.start) + ' ~ ' + time(job.end) + ' / ' + money(job.budget));
    add(intro, 'p', tr('서로 다른 공연장 ', 'Distinct venues ') + job.count + tr('곳 / 지연 여유 ', ' / Cushion ') +
      min(job.delay) + (job.must ? tr(' / 필수 ', ' / Required ') + city(job.must) : ''));
    add(intro, 'p', tr('필요한 악기 ', 'Still needed ') + parts(job.parts & ~state.mask));
    const help = add(intro, 'details');
    add(help, 'summary', tr('관람 규칙', 'Festival rules'));
    add(help, 'p', tr('한 터미널에서 한 공연만 보세요. 매번 한 번까지 환승할 수 있고, 공연 10분 전에 도착해 끝난 뒤 10분 후 출발합니다.',
      'One show per terminal. At most one transfer between shows. Arrive ten minutes early and leave ten minutes after each show.'));
    add(help, 'p', tr('표를 짠 뒤 공연을 끝까지 들으면 도장이 찍힙니다. 박수 점수는 귀가까지 마친 기록끼리 비교합니다.',
      'Plan the route, then listen to each full show to earn stamps. Timing scores compare finished trips.'));
    add(help, 'p', db.sample + tr(' 표본으로 만든 가상 축제이며 실제 예매용이 아닙니다.',
      ' coach sample. This is a fictional festival.'));
    add(root, 'strong', state.count + '/' + job.count + ' / ' + city(state.city) + ' / ' + summary(state)).dataset.key = 'fanState';
    const bar = add(root, 'nav');
    button(bar, 'FanUndo', tr('되돌리기', 'Undo'), () => update(desk.undo), !desk.canUndo);
    button(bar, 'FanRedo', tr('다시 실행', 'Redo'), () => update(desk.redo), !desk.canRedo);
    button(bar, 'FanClear', tr('비우기', 'Clear'), () => update(() => desk.truncate(0)), !state.rows.length);
    select(bar, 'FanGoal', tr('추천 기준', 'Sort routes'), criteria.map(k => [k, goals[k]]), desk.goal, key => desk.prefer(key));
    button(bar, 'FanPlan', tr('전체 추천', 'Plan from scratch'), () => suggest(true));
    if (!state.done) button(bar, 'FanFill', tr('여기서 완성', 'Complete my route'), () => suggest(false));
    else button(bar, 'FanStart', tr('관람 준비', 'Prepare to attend'), () => trip(fanTrip(db, state, desk.index))).className = 'go';
    route(root, state, true);
    if (state.done) return;
    if (state.count === job.count) {
      const result = desk.choices(null);
      if (result.error) add(root, 'p', reason[result.error], 'warn');
      else button(root, 'FanHome', tr('귀가편 선택', 'Choose return trip'), () => tickets(null, 0));
      return;
    }
    select(root, 'FanFilter', tr('공연 필터', 'Show filter'), [
      ['available', tr('갈 수 있는 공연', 'Reachable')], ['parts', tr('부족한 악기', 'Missing instruments')],
      ['all', tr('전체 시간표', 'All shows')],
    ], filter, value => { filter = value; page = 0; board(); });
    const list = stages.map((s, id) => ({ s, id, ...desk.choices(id) })).filter(row =>
      filter === 'all' || (!row.error && (filter !== 'parts' || (row.s.mask & job.parts & ~state.mask))))
      .sort((a, b) => a.s.start - b.s.start);
    if (!list.length) add(root, 'p', tr('조건에 맞는 공연이 없습니다. 필터나 앞 일정을 바꿔 보세요.',
      'No matches. Change the filter or an earlier stop.'), 'warn');
    paginate(list, page, n => { page = n; board(); });
    for (const { id, s, list: links, error } of list.slice(page * 5, page * 5 + 5)) {
      const row = add(root, 'article');
      add(row, 'strong', time(s.start) + ' / ' + label(id));
      add(row, 'p', parts(s.mask));
      if (error) add(row, 'small', reason[error]);
      else button(row, 'FanShow' + id, money(links[0].cost) + tr('부터 / 표 선택', ' and up / Tickets'), () => tickets(id, 0));
    }
  }
  function paginate(list, n, jump) {
    const pages = Math.ceil(list.length / 5);
    if (pages < 2) return;
    const nav = add(root, 'nav');
    button(nav, 'FanPrev', tr('이전', 'Previous'), () => jump(n - 1), n === 0);
    add(nav, 'span', (n + 1) + '/' + pages);
    button(nav, 'FanNext', tr('다음', 'Next'), () => jump(n + 1), n + 1 === pages);
  }
  function tickets(id, n) {
    heading(label(id));
    button(root, 'FanReturn', tr('시간표로', 'Schedule'), board);
    const list = desk.choices(id).list;
    if (id !== null) {
      const s = stages[id];
      add(root, 'p', tr('도착 기한 ', 'Arrive by ') + time(s.start - entry) +
        tr(' / 다음 출발 ', ' / Free from ') + time(s.end + exit));
    }
    paginate(list, n, p => tickets(id, p));
    for (const [i, link] of list.slice(n * 5, n * 5 + 5).entries()) {
      const row = add(root, 'article');
      linkDetails(row, link);
      add(row, 'small', tr('여유 ', 'Cushion ') + min(link.margin));
      button(row, 'FanPick' + i, tr('선택 ', 'Choose ') + money(link.cost), () => update(() => desk.add(id, link.ids)));
    }
  }
  function suggest(all) {
    heading(goals[desk.goal]);
    button(root, 'FanReturn', tr('시간표로', 'Schedule'), board);
    const plans = desk.plans(all);
    if (!plans.length) {
      add(root, 'p', tr('선택한 표로는 귀가까지 마칠 수 없습니다.', 'Cannot get home with these tickets.'), 'warn');
      button(root, 'FanResetPlan', tr('전체 추천', 'Plan from scratch'), () => suggest(true));
    }
    for (const [i, plan] of plans.entries()) {
      const row = add(root, 'article');
      add(row, 'strong', summary(plan));
      add(row, 'p', plan.rows.map(r => r.id === null ? city(job.home) : city(stages[r.id].venue)).join(' → '));
      route(row, plan);
      button(row, 'FanApply' + i, tr('일정에 적용', 'Use route'), () => update(() => desk.replace(fanSteps(plan))));
    }
  }
  function trip(result) {
    heading(title(result.index));
    button(root, 'FanBoard', tr('시간표로', 'Schedule'), board);
    add(root, 'strong', result.shows.length + '/' + job.count + ' / ' + result.points + '/' + job.count * 32)
      .dataset.key = 'fanProgress';
    add(root, 'p', tr('받은 악기 도장 ', 'Instruments heard ') + parts(result.mask));
    if (!result.complete) {
      const active = book.active.get(result.index);
      if (active && active !== result) add(root, 'p', tr('시작하면 진행 중인 관람을 교체합니다.', 'Starting replaces this ongoing trip.'), 'warn');
      button(root, 'FanPlay', tr('관람 ', 'Attend ') + label(result.next.id), () => {
        book.active.set(result.index, result);
        perform(result);
      });
    } else add(root, 'strong', tr('귀가 완료 ', 'Home at ') + time(result.plan.at), 'ok');
    if (result.imported) add(root, 'small', tr('불러온 관람 기록은 최고 점수에 포함되지 않습니다.', 'Imported progress is excluded from personal bests.'));
    const field = tools.area(root, 'fanOut', tr('관람 코드', 'Festival code'));
    field.value = result.code;
    field.readOnly = true;
    button(root, 'FanCopy', tr('코드 선택', 'Select code'), () => { field.focus(); field.select(); });
    add(root, 'small', tr('새로고침 전 이 일정을 코드로 보관하세요.', 'Keep this itinerary code before reloading.'));
    route(root, result.plan);
  }
  function perform(result) {
    const row = result.next;
    heading(label(row.id));
    show(root, { ...ui, button: tools.button }, fanCast(row), fanSong(row.id), (_, taps, panel) => {
      if (!result.record(taps)) return;
      award(book, result);
      add(panel, 'strong', tr('관람 도장 ', 'Stamp earned ') + name(row.id)).dataset.key = 'fanStamp';
      if (result.complete) {
        book.active.delete(result.index);
        const best = book.best.get(result.index);
        if (!result.imported && (!best || result.points > best.points ||
          (result.points === best.points && compareFan(result.plan, best.plan) < 0))) book.best.set(result.index, result);
      }
    }, () => trip(result), null, tr('여권으로', 'Festival pass'));
  }
  async function pair() {
    heading(tr('둘이 가는 축제', 'Festival for two'));
    const note = add(root, 'p', tr('만날 공연을 찾는 중', 'Finding shows together'));
    try {
      const { pairPanel } = await import('./fan-pair-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      pairPanel(root, ui, db, book, { ...helpers, label, linkDetails, min, parts }, board);
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('동행 일정을 열 수 없습니다.', 'Pair schedules unavailable.'));
      button(root, 'FanReturn', tr('시간표로', 'Schedule'), board);
    }
  }
  async function passport(mode) {
    heading(tr('관람 여권', 'Festival passport'));
    const note = add(root, 'p', tr('관람 내역 확인 중', 'Checking stamps'));
    try {
      const { passportPanel } = await import('./fan-passport-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      passportPanel(root, ui, db, book, { ...helpers, title, label, name, route, summary }, mode, archive, day => {
        enter(day.index);
        trip(fanTrip(db, day.plan, day.index));
      });
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('여권을 열 수 없습니다.', 'Passport unavailable.'));
      button(root, 'FanReturn', tr('도장 수첩', 'Stamp book'), archive);
    }
  }
  function archive() {
    heading(tr('도장 수첩', 'Stamp book'));
    button(root, 'FanBoard', tr('시간표로', 'Schedule'), board);
    button(root, 'FanCollect', tr('도장 모으는 일정', 'Plan stamp trips'), () => passport('plan'));
    button(root, 'FanSave', tr('여권 백업', 'Passport backup'), () => passport('backup'));
    const input = tools.area(root, 'fanIn', tr('관람 코드', 'Festival code'));
    const notice = add(root, 'p');
    notice.setAttribute('role', 'status');
    button(root, 'FanRead', tr('코드 확인', 'Inspect code'), () => {
      const result = readFan(db, book.map, input.value);
      if (!result) {
        notice.textContent = tr('공연과 귀가편을 다시 확인하세요.', 'Check the shows and return ticket.');
        return;
      }
      result.imported = !!result.shows.length;
      enter(result.index);
      trip(result);
    });
    add(root, 'small', tr('새로고침 전 여권을 백업하세요. 복원한 도장은 별도로 표시합니다.',
      'Back up before reloading. Restored stamps are marked separately.'));
    for (const [i, result] of book.best) {
      button(root, 'FanBest' + i, title(i) + ' / ' + result.points, () => { enter(i); trip(result); });
    }
    for (const [id, stage] of stages.entries()) {
      const stamp = book.stamps.get(id);
      const row = add(root, 'p', (stamp ? '✓ ' : '○ ') + label(id) + ' / ' + time(stage.start));
      if (stamp) {
        row.className = 'ok';
        row.textContent += ' / ' + stamp.points + '/32' + (stamp.restored ? tr(' / 복원', ' / Restored') : '');
      }
    }
  }
  enter(book.index);
  board();
}
