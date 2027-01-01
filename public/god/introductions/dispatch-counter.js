import { workshop } from './dispatch-workshop.js';
import { duel } from './dispatch-duel.js';
import { receive } from './dispatch-race.js';
import { itinerary } from './dispatch-strip.js';
import { repair, instructions, departureDiff } from './dispatch-timeline.js';
import { manifests } from './dispatch-manifests.js';
import { handling, metrics, pickup, progress, ready, ride, used } from './dispatch-batch.js';
import { courier, newShelf } from './dispatch-shelf.js';
import { grades } from './dispatch-board.js';
import { transfer } from './dispatch-route.js';

const labels = {
  waiting: ['인수 전', 'Waiting'], aboard: ['운반 중', 'On board'], delivered: ['전달 완료', 'Delivered'],
  full: ['가방 공간 부족', 'No room'], limit: ['남은 승차 횟수 부족', 'Too few rides left'],
  late: ['마감 초과', 'Too late'], fare: ['예산 부족', 'Over budget'],
  time: ['먼저 도착', 'Earliest'], farePlan: ['최저 요금', 'Lowest fare'], rides: ['최소 승차', 'Fewest rides'],
};
const pageSize = 5;

export function counter({ add, tr, signal }, db, log, root, helpers) {
  const { time, money, city, button, select, leave } = helpers;
  log.multi ||= newShelf();
  let game, race;
  function start(racing) {
    race = racing && log.rival ? receive(db, log.rival.code) : null;
    log.racing = !!race;
    game = race ? courier(db, log.rival.memory, [race.job]) : courier(db, log.multi);
  }
  start(log.racing);
  const label = key => tr(...labels[key]);
  const objective = key => label(key === 'fare' ? 'farePlan' : key);
  const duration = n => n + tr('분', ' min');
  let page = 0, destination = '', order = 'time', active;
  function abort() {
    active?.abort();
    active = null;
  }
  signal.addEventListener('abort', abort, { once: true });
  function move(fn) {
    fn();
    page = 0;
    destination = '';
    draw('Status');
  }
  const ticket = (parent, s, job, key, options) =>
    itinerary(parent, { add, tr }, db, job, s, helpers, key, options);
  function describe(event, job) {
    return typeof event.id === 'number' ? time(event.start) + ' ↑ ' + tr(...job.parcels[event.id].name) : time(event.start) + ' → ' + city(event.at);
  }
  function cargo(job, state) {
    const facts = progress(job, state);
    const heading = add(root, 'article');
    heading.dataset.key = 'deskBagStatus';
    heading.tabIndex = -1;
    heading.setAttribute('role', 'status');
    heading.style.cssText = 'scroll-margin-top:86px;background:#f4e5c4;color:#152d33;border-radius:12px;padding:14px';
    add(heading, 'strong', city(state.at) + ' / ' + time(state.time));
    const budget = add(heading, 'p', money(job.budget - state.spent) + tr(' 남음 / 승차 ', ' left / Rides ') +
      state.rides + '/' + job.max);
    budget.style.borderBottom = '1px dashed #967d58';
    budget.style.paddingBottom = '8px';
    const count = used(job, state);
    add(heading, 'span', tr('가방 ', 'Bag ') + '■'.repeat(count) + '□'.repeat(job.capacity - count) +
      tr(' / 전달 ', ' / Delivered ') + facts.filter(f => f.phase === 'delivered').length + '/' + job.parcels.length);
    if (ready(state) > state.time) add(heading, 'p', tr('승차 가능 ', 'Board from ') + time(ready(state)));
    const bar = add(root, 'nav');
    const { cursor, canRedo } = game.snapshot();
    button(bar, 'BagUndo', tr('되돌리기', 'Undo'), () => move(() => game.seek(cursor - 1)), !cursor);
    button(bar, 'BagRedo', tr('다시', 'Redo'), () => move(() => game.seek(cursor + 1)), !canRedo);
    button(bar, 'BagRestart', tr('처음부터', 'Restart'), () => move(() => game.seek(0)), !cursor);
    if (state.track.length) ticket(root, state, job, 'History', {
      minute: state.time, seek: i => move(() => game.seek(i)),
    });
    const cards = add(root, 'div');
    const sorted = job.parcels.map((p, i) => ({ p, i, fact: facts[i] }));
    function urgency({ p, fact }) {
      return fact.arrival != null ? 3 : fact.phase === 'waiting' && p.from === state.at ? 0 :
        fact.phase === 'aboard' ? 1 : 2;
    }
    sorted.sort((a, b) => urgency(a) - urgency(b) || a.p.due - b.p.due);
    for (const { p, i, fact } of sorted) {
      const card = add(cards, 'article');
      card.dataset.key = 'deskParcel' + i;
      const done = fact.phase === 'delivered';
      card.style.borderLeft = '4px solid ' + (done ? '#8ce4bd' : fact.phase === 'aboard' ? '#ffbc65' : '#7895a7');
      add(card, 'strong', (i + 1) + '. ' + tr(...p.name) + ' / ' + '■'.repeat(p.size));
      add(card, 'small', city(p.from) + ' ' + time(p.release) + ' → ' + city(p.to) + ' ' + time(p.due));
      add(card, 'small', label(fact.phase) + ' / ' + (done ? time(fact.arrival) + ' / ' : '') +
        duration(fact.remaining) + tr(' 여유', ' left'), done ? 'ok' : '');
      if (p.from !== state.at || fact.phase !== 'waiting') continue;
      const next = pickup(job, state, i);
      const reason = typeof next === 'string' ? next : null;
      const text = reason ? label(reason) : tr('인수 완료 시각 ', 'Collect by ') + time(next.time);
      button(card, 'BagPick' + i, text, () => move(() => game.take(i)), !!reason);
    }
  }
  function planner(job, state, plan) {
    const panel = add(root, 'article');
    if (plan) {
      const next = plan.track[state.track.length];
      add(panel, 'strong', tr('선택한 경로', 'Pinned route'));
      add(panel, 'small', time(plan.time) + ' / ' + money(plan.spent));
      const bar = add(panel, 'nav');
      button(bar, 'BagFollow', tr('다음 / ', 'Next / ') + describe(next, job),
        () => move(() => game.take(next.id))).className = 'go';
      button(bar, 'BagClear', tr('안내 종료', 'Unpin'), () => move(game.unpin));
      ticket(panel, plan, job, 'Pinned', { minute: state.time });
    }
    const run = button(panel, 'BagPlan', tr('남은 배송 경로 비교', 'Compare remaining routes'), async () => {
      if (active) {
        abort();
        prepare();
        return;
      }
      active = new AbortController();
      const live = active.signal;
      run.textContent = tr('계산 중지', 'Cancel search');
      report.textContent = tr('연결편 찾는 중', 'Checking connections');
      const found = await repair(db, job, state, live);
      if (live.aborted || signal.aborted) return;
      active = null;
      prepare();
      if (!found) {
        add(report, 'p', tr('이 상태로는 모두 배달할 수 없습니다. 짐을 싣는 순서나 앞 차편을 바꾸세요.',
          'No complete route. Undo a pickup or change an earlier coach.'), 'warn');
        return;
      }
      if (found.back) {
        const message = add(report, 'p', tr('현재 경로로는 모두 전달할 수 없습니다. 최소 ' + found.back + '번 되돌리세요.',
          'Cannot finish from here. Undo at least ' + found.back + ' moves.'), 'warn');
        message.dataset.key = 'deskBagRepair';
        add(report, 'small', tr('다시 시작할 곳 ', 'Resume at ') + city(found.prefix.at) + ' / ' + time(found.prefix.time));
        add(report, 'small', tr('경로를 고르면 해당 시점으로 돌아갑니다. 새 행동 전에는 다시 진행할 수 있습니다.',
          'Pin a route to rewind. Redo stays available until you take a new action.'));
      }
      for (const [n, { modes, plan }] of found.routes.entries()) {
        const first = plan.track[found.index];
        const next = describe(first, job);
        add(report, 'p', modes.map(objective).join(' / '), 'ok');
        add(report, 'small', time(plan.time) + ' / ' + money(plan.spent) + tr(' / 승차 ', ' / Rides ') + plan.rides);
        if (found.back) {
          const diff = departureDiff(state, plan, found.index);
          add(report, 'small', tr('기존 ', 'Previous ') + describe(state.track[found.index], job));
          add(report, 'small', tr('변경 ', 'Replace with ') + next);
          const minutes = Math.abs(diff.difference);
          if (minutes) add(report, 'small', diff.difference < 0 ?
            tr(minutes + '분 일찍 시작', 'Start ' + minutes + ' min earlier') :
            tr(minutes + '분 늦게 시작', 'Start ' + minutes + ' min later'));
        } else {
          button(report, 'BagHint' + n, tr('다음 / ', 'Next / ') + next, () => move(() => game.take(first.id)));
        }
        button(report, 'BagPin' + n, found.back ? tr('되돌려 경로 선택', 'Rewind and pin') :
          tr('경로 선택', 'Pin route'), () => move(() => game.pin(instructions(plan), found.index)));
        ticket(report, plan, job, 'Option' + n, { minute: found.prefix.time });
      }
    });
    const report = add(panel, 'div');
    report.setAttribute('aria-live', 'polite');
    function prepare() {
      report.replaceChildren();
      run.textContent = tr('남은 배송 경로 비교', 'Compare remaining routes');
    }
  }
  function board(job, state) {
    const options = db.outgoing.get(state.at).filter(l => l.depart >= ready(state));
    add(root, 'h3', tr('다음 차편', 'Departures') + ' / ' + city(state.at));
    const bar = add(root, 'nav');
    const towns = [...new Set(options.map(l => l.to))];
    const selectTo = [['', tr('전체 행선지', 'All destinations')], ...towns.map(k => [k, city(k)])];
    select(bar, 'BagTo', tr('행선지', 'Destination'), selectTo, destination, v => {
      destination = v;
      page = 0;
      draw('To');
    });
    const sorts = [['time', tr('출발순', 'Departure')], ['fare', tr('요금순', 'Fare')]];
    select(bar, 'BagOrder', tr('정렬', 'Sort'), sorts, order, v => { order = v; page = 0; draw('Order'); });
    const legs = options.filter(l => !destination || l.to === destination);
    if (order === 'fare') legs.sort((a, b) => a.fare - b.fare || a.depart - b.depart);
    const pages = Math.max(1, Math.ceil(legs.length / pageSize));
    const pager = add(root, 'nav');
    button(pager, 'BagPrev', tr('이전', 'Prev'), () => { page--; draw('Page'); }, !page);
    const marker = add(pager, 'strong', (page + 1) + ' / ' + pages);
    marker.dataset.key = 'deskBagPage';
    marker.tabIndex = -1;
    button(pager, 'BagMore', tr('다음', 'Next'), () => { page++; draw('Page'); }, page + 1 === pages);
    if (!legs.length) add(root, 'small', tr('남은 차편이 없습니다.', 'No later coaches.'));
    legs.slice(page * pageSize, (page + 1) * pageSize).forEach((l, i) => {
      const option = ride(job, state, l);
      const row = add(root, 'article');
      const bad = typeof option === 'string';
      button(row, 'BagRide' + i, time(l.depart) + ' → ' + city(l.to), () => move(() => game.take(l.id)), bad);
      add(row, 'small', tr(l.grade, grades.get(l.grade)) + ' / ' + money(l.fare) + tr(' / 도착 ', ' / Arrival ') + time(l.arrive));
      if (bad) add(row, 'small', label(option), 'warn');
      else for (const d of option.track.at(-1).deliveries) add(row, 'small',
        '↓ ' + time(d.time) + ' ' + tr(...job.parcels[d.index].name), 'ok');
    });
  }
  function draw(focus) {
    abort();
    root.replaceChildren();
    const snap = game.snapshot();
    const { job, index, state, best, complete, plan } = snap;
    const top = add(root, 'nav');
    button(top, 'BagExit', tr('단건 배송', 'Single jobs'), () => {
      abort();
      signal.removeEventListener('abort', abort);
      leave();
    });
    if (!race) {
      const winners = game.winners();
      add(top, 'strong', tr('묶음 배송 ', 'Multi-drop ') + winners.size + '/' + manifests.length);
      const jobs = manifests.map((m, i) => [i, (winners.has(i) ? '✓ ' : '') + (i + 1) + '. ' + tr(...m.title)]);
      select(top, 'BagJob', tr('근무 선택', 'Shift'), jobs, index, v => move(() => game.open(Number(v))));
    }
    button(top, 'Backup', tr('기록 옮기기', 'Transfer records'), () => {
      abort();
      signal.removeEventListener('abort', abort);
      helpers.backup();
    });
    button(top, 'Make', tr('배송 출제실', 'Shift workshop'), () => {
      abort();
      workshop(root, { add, tr, signal }, db, log, job, helpers, play => {
        if (play) move(() => start(true));
        else draw('Status');
      }, ticket);
    });
    duel(root, { add, tr }, db, log, race, snap, helpers, mode => move(() => start(mode)), ticket);
    add(root, 'small', tr('국토교통부 TAGO 표본 ', 'MOLIT TAGO sample ') + db.sample +
      tr(' / 가상 배송 임무', ' / Fictional courier jobs'));
    const info = add(root, 'details');
    add(info, 'summary', tr('짐 싣기와 시간 계산', 'Loading and timing'));
    add(info, 'p', tr('짐을 직접 고릅니다. 아직 도착하지 않은 짐을 누르면 기다립니다. 같은 터미널을 다시 방문해도 됩니다. 도착하면 마감이 빠른 짐부터 자동 전달합니다.',
      'Choose what to carry. Selecting a later pickup waits for it. Revisit terminals freely. Deliveries at each stop are automatic, earliest deadline first.'));
    add(info, 'small', tr('짐 하나를 받거나 건네는 시간 ', 'Per pickup or delivery ') + duration(handling) +
      tr(' / 도착 후 최소 환승 시간 ', ' / Minimum transfer from arrival ') + duration(transfer));
    add(info, 'small', tr('하루치 어른 요금과 가장 긴 소요 시간을 씁니다. 여행 지갑은 그대로입니다.',
      'Uses sampled adult fares and the longest trip time on each route. Your trip wallet is unchanged.'));
    add(info, 'small', 'MOLIT TAGO / KOGL Type 1 / iseohyun/transit / OpenStreetMap contributors (ODbL)');
    cargo(job, state);
    if (complete) {
      const outcome = add(root, 'article');
      outcome.dataset.key = 'deskBagResult';
      const stats = metrics(job, state);
      add(outcome, 'strong', tr('모두 전달했습니다!', 'All delivered!'), 'ok');
      add(outcome, 'small', tr('가장 빠듯한 마감 여유 ', 'Tightest deadline margin ') + duration(stats.tightest));
      add(outcome, 'small', tr('대기와 환승 ', 'Waiting and transfers ') + duration(stats.waiting));
      if (race) button(outcome, 'DuelRetry', tr('다시 도전', 'Race again'), () => move(() => game.seek(0)));
      else button(outcome, 'BagNext', tr('다음 근무', 'Next shift'), () => move(() => game.open((index + 1) % manifests.length)));
    } else {
      planner(job, state, plan);
      board(job, state);
    }
    if (best.length) {
      const history = add(root, 'details');
      add(history, 'summary', tr('내 기록', 'Personal records'));
      for (const row of best) {
        add(history, 'p', objective(row.mode) + ' / ' + time(row.state.time) + ' / ' + money(row.state.spent));
        ticket(history, row.state, job, 'Best' + row.mode);
      }
    }
    if (focus) {
      const el = root.querySelector('[data-key="deskBag' + focus + '"]');
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'nearest' });
    }
  }
  draw('Status');
}
