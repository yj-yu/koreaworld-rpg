import { deskTransfer } from './dispatch-transfer.js';
import { counter } from './dispatch-counter.js';
import { terminals, grades, loadBoard } from './dispatch-board.js';
import { cases } from './dispatch-jobs.js';
import { alternatives, blocked, protectedOptions, review, transfer } from './dispatch-route.js';
import { dispatchSession, emptyLog } from './dispatch-session.js';

const logs = new Map();
const labels = {
  missed: ['출발함', 'Departed'], wrong: ['불가', 'Unavailable'], repeat: ['이미 방문', 'Repeat stop'],
  pickup: ['인수 전', 'Collect first'], late: ['기한 초과', 'Too late'], fare: ['예산 초과', 'Over budget'],
  limit: ['승차 횟수 초과', 'Too many legs'],
  early: ['가장 빠른 배송', 'Earliest delivery'], thrifty: ['최저 요금', 'Lowest fare'],
  safe: ['모든 구간 대비', 'Backup on every leg'],
  finish: ['전달 완료', 'Delivered'], rescue: ['놓친 차 만회', 'Recovered'],
};
const money = n => '₩' + n.toLocaleString('en-US');
const two = n => String(n).padStart(2, '0');
const time = n => two(Math.floor(n / 60)) + ':' + two(n % 60);
const pageSize = 6;

export async function dispatchPanel(ui, leave) {
  const { main, tr, add, action, signal } = ui;
  const bar = add(main, 'nav');
  action(bar, 'southLeaveDesk', tr('여행으로', 'Back to trip'), leave);
  add(bar, 'strong', tr('막차 분실물 센터', 'Last coach lost property'));
  const root = add(main, 'div');
  const wait = add(root, 'p', tr('표본 시간표 여는 중', 'Loading the timetable sample'));
  wait.setAttribute('role', 'status');
  let db;
  try {
    db = await loadBoard(signal);
  } catch {
    if (signal.aborted) return;
    wait.textContent = tr('시간표를 읽지 못했습니다. 여행 기록은 그대로입니다.', 'Timetable unavailable. Your trip is unchanged.');
    action(root, 'southDeskRetry', tr('다시 시도', 'Retry'), () => {});
    return;
  }
  if (!db || signal.aborted) return;
  const version = db.sample + '/' + db.hash;
  if (!logs.has(version)) logs.set(version, emptyLog());
  let log = logs.get(version);
  let game = dispatchSession(db, log);
  async function concerts() {
    root.replaceChildren();
    const notice = add(root, 'p', tr('원정 공연장 여는 중', 'Opening tour bookings'));
    try {
      const { tourPanel } = await import('./tour-panel.js');
      if (!signal.aborted && notice.isConnected) {
        tourPanel(root, ui, db, { time, money, city, button, select }, () => draw('Summary'));
      }
    } catch {
      if (signal.aborted) return;
      root.replaceChildren();
      add(root, 'p', tr('공연장을 열 수 없습니다.', 'Tour unavailable.'));
      button(root, 'TourExit', tr('센터로', 'Back to desk'), () => draw('Summary'));
    }
  }
  async function news() {
    root.replaceChildren();
    const wait = add(root, 'p', tr('취재실 여는 중', 'Opening newsroom'));
    try {
      const { reportPanel } = await import('./report-panel.js');
      if (!signal.aborted) await reportPanel(root, ui, db, { time, money, city, button, select }, () => draw('Summary'));
    } catch {
      if (signal.aborted) return;
      wait.textContent = tr('취재실을 열 수 없습니다.', 'Newsroom unavailable.');
      button(root, 'NewsExit', tr('센터로', 'Back to desk'), () => draw('Summary'));
    }
  }
  function backup() {
    deskTransfer(root, ui, db, log, next => {
      if (next) {
        log = next;
        logs.set(version, log);
        game = dispatchSession(db, log);
        page = 0;
        target = '';
        suggested = null;
      }
      if (log.bag) multi();
      else draw('Summary');
    });
  }
  function multi() {
    log.bag = true;
    counter(ui, db, log, root, {
      time, money, city, button, select, backup, leave() { log.bag = false; draw('Summary'); },
    });
  }
  let target = '', page = 0, order = 'time', suggested = null;
  const city = id => tr(...terminals[id]);
  const term = k => tr(...labels[k]);
  function button(parent, key, label, fn, disabled = false) {
    const b = add(parent, 'button', label);
    b.type = 'button';
    b.dataset.key = 'desk' + key;
    b.disabled = disabled;
    b.onclick = () => { if (!signal.aborted) fn(); };
    return b;
  }
  function select(parent, key, label, pairs, current, fn) {
    const picker = add(parent, 'select');
    picker.dataset.key = 'desk' + key;
    picker.setAttribute('aria-label', label);
    for (const [k, title] of pairs) add(picker, 'option', title).value = String(k);
    picker.value = String(current);
    picker.onchange = () => fn(picker.value);
    return picker;
  }
  function advance(move) {
    move();
    page = 0;
    target = '';
    suggested = null;
    draw('Summary');
  }
  function draw(focus) {
    const snap = game.snapshot();
    root.replaceChildren();
    if (!snap) {
      add(root, 'p', tr('이 기록과 시간표가 일치하지 않습니다.', 'The saved moves do not match this timetable.'));
      return;
    }
    const { job, s, index, missed, result } = snap;
    const top = add(root, 'nav');
    button(top, 'Tour', tr('막차 원정 악단', 'Last coach concert tour'), concerts);
    button(top, 'News', tr('막차 특파원', 'Last coach reporter'), news);
    button(top, 'Backup', tr('기록 옮기기', 'Transfer records'), backup);
    button(top, 'Bag', tr('묶음 배송', 'Multi-drop shifts'), multi);
    select(top, 'Job', tr('분실물', 'Lost item'), cases.map((j, i) =>
      [i, (game.completed(i) ? '✓ ' : '') + (i + 1) + '. ' + tr(...j.title)]),
    index, v => advance(() => game.open(Number(v))));
    add(top, 'strong', cases.filter((_, i) => game.completed(i)).length + '/' + cases.length);
    add(root, 'small', tr('국토교통부 TAGO 하루 표본 ', 'MOLIT TAGO sample ') + db.sample +
      tr(' / 게임용 임무, 현행 운행 정보 아님', ' / Game scenarios, not live service'));
    const stamps = add(root, 'details');
    stamps.dataset.key = 'deskStamps';
    add(stamps, 'summary', tr('분실물 수첩과 배지', 'Cases and badges'));
    const symbols = { finish: '✓', early: '»', thrifty: '₩', rescue: '↺', safe: '◆' };
    for (const [name, mark] of Object.entries(symbols)) {
      const earned = cases.filter((_, i) => game.awards(i).includes(name)).length;
      add(stamps, 'small', mark + ' ' + term(name) + ' / ' + earned);
    }
    add(stamps, 'small', tr('모든 임무에 대체편이 있는 것은 아닙니다.', 'Some jobs have no backup service.'));
    const stampGrid = add(stamps, 'div');
    stampGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:5px;margin:6px 0';
    cases.forEach((j, i) => {
      const b = button(stampGrid, 'Stamp' + i, (i + 1) + '. ' + tr(...j.title), () => advance(() => game.open(i)));
      b.style.textAlign = 'left';
      b.setAttribute('aria-pressed', String(index === i));
      const awards = game.awards(i);
      if (awards.length) add(b, 'div', awards.map(k => symbols[k]).join('  '));
      b.setAttribute('aria-label', tr(...j.title) + ' / ' + awards.map(term).join(', '));
    });
    const rules = add(root, 'details');
    add(rules, 'summary', tr('배차표 읽는 법과 자료 출처', 'Rules and data credits'));
    add(rules, 'p', tr('18개 터미널의 당일 출발만 사용합니다. 같은 터미널에서만 환승하며 다시 방문할 수 없습니다. 구간 소요 시간 중 가장 긴 값에 환승 12분을 더합니다. 경유지에 들르면 자동 인수합니다.',
      'One day at 18 terminals. Change only at the same terminal, with no repeat visits. Allow the longest sampled trip plus 12 minutes to transfer. Pickup occurs on arrival.'));
    add(rules, 'p', tr('일정과 어른 요금은 표본에서 가져왔습니다. 의뢰와 예산, 환승 규칙은 가상이며 본 여행의 시간과 돈은 그대로입니다.',
      'Departures and adult fares come from the sample. Jobs, budgets and transfer rules are fictional. Your main trip stays unchanged.'));
    add(rules, 'small', 'MOLIT TAGO / KOGL Type 1 / iseohyun/transit / OpenStreetMap contributors (ODbL)');
    add(root, 'p', tr(...job.story));
    const summary = add(root, 'article');
    summary.dataset.key = 'deskSummary';
    summary.tabIndex = -1;
    summary.style.scrollMarginTop = '84px';
    summary.setAttribute('role', 'status');
    add(summary, 'strong', [job.from, job.via, job.to].filter(Boolean).map(city).join(' → '));
    add(summary, 'small', time(job.open) + ' → ' + time(job.close) + ' / ' + money(job.money));
    add(summary, 'p', city(s.at) + ' / ' + time(s.ready) + ' / ' + money(job.money - s.spent));
    add(summary, 'small', tr('승차 ', 'Legs ') + s.legs.length + '/' + job.max +
      (job.via ? (s.visited.includes(job.via) ? tr(' / 인수 완료', ' / Collected') :
        tr(' / 찾아갈 곳 ', ' / Collect at ') + city(job.via)) : ''));
    if (missed !== null) {
      add(summary, 'p', tr('놓친 차 만회 중 / ', 'Recovery drill / ') + (missed + 1), 'warn');
      button(summary, 'Return', tr('원래 기록으로', 'Return to original'), () => advance(game.leaveDrill));
    }
    const undo = add(root, 'nav');
    button(undo, 'Undo', tr('되돌리기', 'Undo'), () => advance(game.undo), !snap.undo);
    button(undo, 'Redo', tr('다시', 'Redo'), () => advance(game.redo), !snap.redo);
    button(undo, 'Restart', tr('처음부터', 'Restart'), () => advance(game.restart), !snap.undo);
    if (s.legs.length) {
      const record = add(root, 'details');
      record.open = !!result;
      add(record, 'summary', tr('승차권 ', 'Tickets ') + money(s.spent));
      for (const [i, a] of s.legs.entries()) {
        add(record, 'p', time(a.depart) + ' ' + city(a.from) + ' → ' + time(a.arrive) + ' ' + city(a.to));
        add(record, 'small', tr(a.grade, grades.get(a.grade)) + ' / ' + money(a.fare) + (i ?
          tr(' / 환승 여유 ', ' / Spare min ') + (a.depart - s.legs[i - 1].arrive - transfer) : ''));
      }
    }
    if (result) {
      const outcome = add(root, 'article');
      outcome.dataset.key = 'deskResult';
      add(outcome, 'strong', term(missed == null ? 'finish' : 'rescue') + ' / ' + time(s.ready), 'ok');
      add(outcome, 'p', tr('남은 시간 ', 'Minutes left ') + (job.close - s.ready) + ' / ' + money(job.money - s.spent));
      if (missed === null) {
        add(outcome, 'p', tr('놓쳐도 대안이 있는 구간 ', 'Recoverable legs ') + result.covered + '/' + s.legs.length);
        for (const [i, test] of result.misses.entries()) {
          const row = add(outcome, 'nav');
          const alt = test.choices[0];
          button(row, 'Miss' + i, time(test.lost.depart) + tr(' 차 놓치기', ' Miss coach'),
            () => advance(() => game.drill(i)), !alt);
          add(row, 'small', alt ? tr('빠른 대안 ', 'Next finish ') + time(alt.ready) : tr('당일 대안 없음', 'No recovery'));
        }
      }
      button(root, 'Next', tr('다음 의뢰', 'Next job'), () => advance(() => game.open((index + 1) % cases.length)));
    } else {
      showBoard(s, job, missed);
    }
    if (snap.wins.length) {
      const best = add(root, 'details');
      add(best, 'summary', tr('완료 기록 보기 ', 'Revisit records ') + snap.wins.length);
      for (const key of snap.wins) button(best, 'Proof-' + key, term(key), () => advance(() => game.resumeProof(key)));
    }
    if (focus) {
      const el = root.querySelector('[data-key="desk' + focus + '"]');
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'nearest' });
    }
  }
  function showBoard(s, job, missed) {
    const guide = add(root, 'details');
    guide.dataset.key = 'deskGuidance';
    guide.open = false;
    add(guide, 'summary', tr('빠른 길과 저렴한 길 비교', 'Compare quick and cheap routes'));
    const controls = add(guide, 'nav');
    const offer = add(guide, 'div');
    const pick = (cheap, safe = false) => {
      const options = safe ? protectedOptions(db, job, s) : alternatives(db, job, s);
      suggested = cheap ? options.at(-1) : options[0];
      offer.replaceChildren();
      if (!suggested) {
        if (safe) {
          add(offer, 'p', tr('모든 구간을 대비할 수 없습니다. 이전 구간을 바꾸거나 일반 경로를 선택하세요.', 'No fully backed route. Change prior legs or choose a normal route.'), 'warn');
          return;
        }
        add(offer, 'p', tr('가능한 연결이 없습니다. 앞 구간을 바꿔 보세요.', 'No feasible connection. Try changing an earlier leg.'), 'warn');
        return;
      }
      add(offer, 'strong', time(suggested.ready) + ' / ' + money(suggested.spent));
      if (safe) {
        const proof = review(db, job, suggested.legs.map(l => l.id));
        const backup = add(offer, 'details');
        backup.dataset.key = 'deskBackups';
        add(backup, 'summary', tr('한 대를 놓친 경우의 대안', 'If you miss one coach'));
        for (const test of proof.misses) {
          const a = test.choices[0];
          const next = a.legs[test.stranded.legs.length];
          add(backup, 'p', city(test.lost.from) + ' / ' + time(test.lost.depart) + ' → ' +
            time(next.depart) + ' ' + city(next.to));
          add(backup, 'small', tr('최종 도착 ', 'Finish ') + time(a.ready) + ' / ' + money(a.spent));
        }
      }
      const steps = suggested.legs.slice(s.legs.length);
      for (const a of steps) add(offer, 'small', time(a.depart) + ' ' + city(a.from) + ' → ' + city(a.to));
      button(offer, 'Hint', tr('다음 차 타기', 'Take suggested coach'), () => advance(() => game.take(steps[0].id))).className = 'go';
    };
    button(controls, 'Quick', tr('도착 우선', 'Earliest'), () => pick(false));
    button(controls, 'Cheap', tr('요금 우선', 'Cheapest'), () => pick(true));
    if (missed === null) {
      button(controls, 'Safe', tr('한 번 놓쳐도 되는 길', 'One miss allowed'), () => pick(true, true));
    }
    const all = db.outgoing.get(s.at).filter(a => a.depart >= s.ready);
    const destinations = [...new Set(all.map(a => a.to))];
    const group = add(root, 'nav');
    select(group, 'To', tr('목적지', 'Destination'), [['', tr('전체 행선지', 'All destinations')],
      ...destinations.map(id => [id, city(id)])], target, v => { target = v; page = 0; draw('To'); });
    select(group, 'Order', tr('정렬', 'Sort'), [['time', tr('출발순', 'Departure')],
      ['money', tr('요금순', 'Fare')], ['arrive', tr('도착순', 'Arrival')]], order, v => { order = v; page = 0; draw('Order'); });
    const rows = all.filter(a => !target || a.to === target);
    if (order === 'money') rows.sort((a, b) => a.fare - b.fare || a.depart - b.depart);
    if (order === 'arrive') rows.sort((a, b) => a.arrive - b.arrive || a.fare - b.fare);
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    const paging = add(root, 'nav');
    button(paging, 'Prev', tr('이전', 'Prev'), () => { page--; draw('Page'); }, !page);
    const count = add(paging, 'strong', (page + 1) + ' / ' + pages);
    count.tabIndex = -1;
    count.dataset.key = 'deskPage';
    button(paging, 'More', tr('다음', 'Next'), () => { page++; draw('Page'); }, page + 1 >= pages);
    if (!rows.length) add(root, 'p', tr('남은 차편이 없습니다.', 'No later departures.'));
    for (const [i, leg] of rows.slice(page * pageSize, (page + 1) * pageSize).entries()) {
      const ticket = add(root, 'article');
      const reason = blocked(job, s, leg);
      button(ticket, 'Board' + i, time(leg.depart) + ' → ' + city(leg.to), () => advance(() => game.take(leg.id)), !!reason);
      add(ticket, 'small', tr(leg.grade, grades.get(leg.grade)) + ' / ' + money(leg.fare));
      add(ticket, 'small', tr('도착 ', 'Arrival ') + time(leg.earliest) +
        (leg.arrive !== leg.earliest ? ' ~ ' + time(leg.arrive) : ''));
      if (reason) add(ticket, 'small', term(reason), 'warn');
    }
  }
  if (log.bag) multi();
  else draw();
}
