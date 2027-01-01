import { stages } from './fan-stages.js';
import { invitations, pairOptions, pairSearch, comparePair, pairGoals } from './fan-pair.js';
import { pairTrip, readDuet, compareDuet } from './fan-duet.js';
import { invitationBook, mission, inviteCode, readInvite } from './fan-invite.js';
import { duetStage } from './fan-duet-stage.js';
import { transferControls } from './transfer-controls.js';

export function pairPanel(root, ui, db, book, helpers, leave) {
  const { tr, add } = ui;
  const { heading, button, select, city, time, money, label, min, parts, linkDetails } = helpers;
  const tools = transferControls(add, 'DUO1');
  const store = book.pairs ||= { index: 0, active: new Map(), best: new Map() };
  const recent = store.recent ||= invitationBook();
  const names = [
    tr('A 가는 편', 'A outbound'), tr('B 가는 편', 'B outbound'),
    tr('두 사람 함께', 'Together'), tr('A 귀가', 'A home'), tr('B 귀가', 'B home'),
  ];
  const goals = {
    cost: tr('최저 운임', 'Lowest fare'), gap: tr('짧은 대기', 'Shortest wait'),
    home: tr('빠른 귀가', 'Earliest return'), margin: tr('최대 지연 여유', 'Largest cushion'),
  };
  const title = i => {
    const item = mission(db, i);
    return item.title ? tr(...item.title) : tr('초대 / ', 'Invite / ') + item.homes.map(city).join(' + ') +
      ' / ' + money(item.budget) + ' / ' + time(item.end);
  };
  const summary = p => money(p.cost) + tr(' / 대기 ', ' / Wait ') + min(p.gap) +
    tr(' / 귀가 ', ' / Home ') + time(p.home) + tr(' / 지연 여유 ', ' / Cushion ') + min(p.margin);
  const route = p => label(p.first) + ' → ' + label(p.second);
  let options, job, page = 0, goal = 'cost', current, pins, undo;
  function enter(i, plans) {
    if (typeof i === 'string') recent.keep(i);
    store.index = i;
    job = mission(db, i);
    options = plans || pairOptions(book.map, job);
    page = 0;
  }
  async function design() {
    heading(tr('동행 초대장 만들기', 'Create an invitation'));
    const note = add(root, 'p', tr('시간표 여는 중', 'Opening timetable'));
    try {
      const { invitePanel } = await import('./fan-invite-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      invitePanel(root, ui, db, book.map, helpers, job, board, (code, plans) => {
        enter(code, plans);
        board();
      });
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('초대장을 열 수 없습니다.', 'Invitations unavailable.'));
      button(root, 'PairHome', tr('목록으로', 'Back to shows'), board);
    }
  }
  function rules() {
    add(root, 'strong', 'A ' + city(job.homes[0]) + ' / B ' + city(job.homes[1]) + ' / ' + money(job.budget));
    add(root, 'p', time(job.start) + ' ~ ' + time(job.end) + tr(' / 대기 한도 ', ' / Wait limit ') +
      min(job.wait) + tr(' / 지연 대비 ', ' / Delay buffer ') + min(job.delay));
    add(root, 'p', tr('두 공연에서 들을 악기 ', 'Required instruments ') + parts(job.parts));
  }
  function board() {
    heading(tr('둘이 가는 축제', 'Festival for two'));
    button(root, 'PairExit', tr('하루 여권으로', 'Festival pass'), leave);
    const choices = [...invitations.keys(), ...recent.list()];
    select(root, 'PairJob', tr('동행 미션', 'Pair mission'),
      choices.map((i, n) => [n, (store.best.has(i) ? '✓ ' : '') + title(i)]), choices.indexOf(store.index),
      v => { enter(choices[Number(v)]); board(); });
    button(root, 'PairDesign', tr('초대장 만들기', 'Create invitation'), design);
    if (typeof store.index === 'string') {
      const field = tools.area(root, 'inviteOut', tr('친구에게 보낼 조건', 'Invitation to share'));
      field.readOnly = true;
      field.value = inviteCode(db, job);
      button(root, 'PairSelectInvite', tr('초대 코드 선택', 'Select invitation'), () => { field.focus(); field.select(); });
      add(root, 'small', tr('MEET1은 조건만 공유합니다. 같은 표로 연주하려면 표를 고른 뒤 DUO2 코드를 전달하세요.',
        'MEET1 shares the rules. For matching tickets, choose a trip and share its DUO2 code.'));
    }
    button(root, 'PairArchive', tr('코드와 기록', 'Codes and records'), archive);
    const active = store.active.get(store.index);
    if (active) button(root, 'PairResume', tr('함께 듣기 계속', 'Resume duet'), () => passport(active));
    rules();
    const help = add(root, 'details');
    add(help, 'summary', tr('만나는 방법', 'How to meet'));
    add(help, 'p', tr('첫 공연 10분 전까지 모여 같은 버스로 두 번째 공연장에 갑니다. 두 공연 모두 끝난 뒤 10분부터 이동합니다.',
      'Meet ten minutes before the first show. Ride together to the next venue. Leave ten minutes after each performance.'));
    add(help, 'p', tr('가는 편이 늦어져도 대기 한도를 지켜야 합니다. 현지 친구는 도착 시간에 맞춰 나옵니다. 같이 타는 구간은 두 장을 결제합니다.',
      'The wait limit includes possible delays. A local friend meets you on arrival. Shared rides cost two fares.'));
    add(help, 'small', db.sample + tr(' 표본을 이용한 가상 일정입니다.', ' timetable sample for a fictional trip.'));
    select(root, 'PairGoal', tr('추천 기준', 'Preference'), pairGoals.map(key => [key, goals[key]]), goal,
      v => { goal = v; page = 0; board(); });
    const sorted = options.slice().sort((a, b) => comparePair(a.best[goal], b.best[goal], goal));
    paginate(sorted.length, page, n => { page = n; board(); });
    for (const [i, option] of sorted.slice(page * 4, page * 4 + 4).entries()) {
      const row = add(root, 'article');
      add(row, 'strong', route(option));
      add(row, 'p', time(stages[option.first].start) + ' / ' + time(stages[option.second].start));
      add(row, 'small', summary(option.best[goal]));
      button(row, 'PairOpen' + i, tr('왕복표 조정', 'Edit tickets'), () => {
        current = option;
        pins = Array(5).fill(null);
        undo = [];
        edit();
      });
    }
  }
  function paginate(length, at, jump) {
    const pages = Math.ceil(length / 4);
    if (pages < 2) return;
    const nav = add(root, 'nav');
    button(nav, 'PairPrev', tr('이전', 'Previous'), () => jump(at - 1), !at);
    add(nav, 'small', (at + 1) + '/' + pages);
    button(nav, 'PairNext', tr('다음', 'Next'), () => jump(at + 1), at + 1 === pages);
  }
  function setPins(next) {
    undo.push(pins);
    if (undo.length > 40) undo.shift();
    pins = next;
    edit();
  }
  function edit() {
    heading(route(current));
    button(root, 'PairList', tr('다른 공연', 'Other shows'), board);
    rules();
    select(root, 'PairPreference', tr('추천 기준', 'Preference'), pairGoals.map(key => [key, goals[key]]), goal,
      v => { goal = v; edit(); });
    button(root, 'PairUndo', tr('되돌리기', 'Undo'), () => { pins = undo.pop(); edit(); }, !undo.length);
    button(root, 'PairClear', tr('고정 해제', 'Unpin all'), () => setPins(Array(5).fill(null)), !pins.some(Boolean));
    const result = pairSearch(job, current.first, current.second, current.lists, pins);
    const plan = result.optimal?.(goal);
    if (plan) {
      add(root, 'strong', summary(plan), 'ok').dataset.key = 'pairSummary';
      button(root, 'PairAccept', tr('이 표로 관람', 'Attend with these tickets'), () =>
        passport(pairTrip(db, store.index, plan)));
    } else {
      const reason = result.error === 'budget' ? tr('예산 초과 ', 'Over budget ') + money(result.extra) :
        tr('고정한 표로는 대기 한도를 지킬 수 없습니다.', 'These tickets exceed the wait limit.');
      add(root, 'p', reason, 'warn').dataset.key = 'pairProblem';
    }
    for (const [side, list] of current.lists.entries()) {
      const row = add(root, 'article');
      const link = plan?.links[side] ?? list.find(item => item.ids === pins[side]);
      add(row, 'strong', names[side] + (pins[side] ? tr(' / 고정', ' / Pinned') : ''));
      if (link) {
        linkDetails(row, link);
        add(row, 'small', money(link.cost * (side === 2 ? 2 : 1)) + tr(' / 여유 ', ' / Cushion ') + min(link.margin));
      }
      button(row, 'PairEdit' + side, tr('표 선택 ', 'Pick ticket ') + list.length, () => tickets(side, 0));
      if (pins[side]) button(row, 'PairFree' + side, tr('해제', 'Unpin'),
        () => setPins(pins.map((v, i) => side === i ? null : v)));
    }
  }
  function tickets(side, at) {
    heading(names[side]);
    button(root, 'PairEditor', tr('표 조정으로', 'Edit tickets'), edit);
    const list = current.lists[side];
    paginate(list.length, at, n => tickets(side, n));
    for (const [i, link] of list.slice(at * 4, at * 4 + 4).entries()) {
      const row = add(root, 'article');
      linkDetails(row, link);
      add(row, 'small', money(link.cost * (side === 2 ? 2 : 1)) + tr(' / 여유 ', ' / Cushion ') + min(link.margin));
      button(row, 'PairPin' + i, tr('고정하고 다시 계산', 'Pin and recalculate'),
        () => setPins(pins.map((v, j) => j === side ? link.ids : v)));
    }
  }
  function passport(trip) {
    heading(title(trip.index));
    button(root, 'PairHome', tr('공연 목록', 'Shows'), board);
    add(root, 'strong', route(trip.plan));
    add(root, 'p', summary(trip.plan));
    const tickets = add(root, 'details');
    add(tickets, 'summary', tr('다섯 구간의 표', 'All five tickets'));
    trip.plan.links.forEach((link, i) => {
      add(tickets, 'strong', names[i]);
      linkDetails(tickets, link);
    });
    const score = trip.total;
    add(root, 'strong', score.points + '/160' + tr(' / 호흡 ', ' / Sync ') + score.bonus +
      tr(' / 관객 ', ' / Audience ') + score.listeners).dataset.key = 'pairTotal';
    add(root, 'small', tr('한 기기에서 같이 누르거나 A와 B가 각자 연주하고 코드를 합치세요. 박자 오차 차이가 0.14박 이하면 보너스 1점입니다.',
      'Share a device or play separate parts and combine codes. Timing offsets within 0.14 beats earn one bonus point.'));
    if (trip.imported) add(root, 'small', tr('가져온 연주는 개인 기록에서 제외됩니다.', 'Imported performances are excluded from personal bests.'));
    const active = store.active.get(trip.index);
    if (active && active !== trip && !trip.complete) add(root, 'p',
      tr('연주를 시작하면 이 미션의 진행 기록이 교체됩니다.', 'Playing replaces the active run for this mission.'), 'warn');
    const records = trip.records;
    for (const [n, row] of records.entries()) {
      const block = add(root, 'article');
      add(block, 'strong', label(n ? trip.plan.second : trip.plan.first));
      const ready = [0, 1].filter(i => !row[i] && (!n || records[0][i]));
      if (ready.length === 2) button(block, 'PairBoth' + n, tr('함께 연주', 'Play together'), () => play(trip, n, ready));
      for (const i of ready) button(block, 'PairSolo' + n + i, i ? tr('B만', 'B only') : tr('A만', 'A only'),
        () => play(trip, n, [i]));
      const report = trip.result(n);
      add(block, 'p', row.map((hits, i) => (i ? 'B ' : 'A ') + (hits ? report.scores[i] + '/32' : tr('대기', 'Pending'))).join(' / '));
      if (row.every(Boolean)) {
        const details = add(block, 'details');
        add(details, 'summary', tr('연속 호흡 ', 'Sync streak ') + report.streak + ' / ' + report.points + '/80');
        report.details.forEach(({ a, b, together }, i) => add(details, 'p', (i + 1) + '. A ' +
          (a?.points || 0) + ' / B ' + (b?.points || 0) + (together ? ' +1' : '')));
      }
    }
    if (trip.complete) button(root, 'PairAgain', tr('같은 표로 다시', 'Retry these tickets'),
      () => passport(pairTrip(db, trip.index, trip.plan)));
    const out = tools.area(root, 'duetOut', tr('동행 코드', 'Pair code'));
    out.readOnly = true;
    out.value = trip.code;
    button(root, 'PairCopy', tr('코드 선택', 'Select code'), () => { out.focus(); out.select(); });
    if (!trip.complete) {
      const input = tools.area(root, 'duetMerge', tr('같은 표로 연주한 친구 코드', 'Friend code using the same tickets'));
      const note = add(root, 'p');
      note.setAttribute('role', 'status');
      button(root, 'PairMerge', tr('연주 합치기', 'Combine parts'), () => {
        const other = readDuet(db, book.map, input.value);
        if (!trip.combine(other)) {
          note.textContent = tr('표가 다르거나 연주가 충돌하거나 추가할 기록이 없습니다.',
            'Tickets differ, parts conflict or nothing is new.');
          return;
        }
        trip.imported = true;
        if (trip.complete && store.active.get(trip.index) === trip) store.active.delete(trip.index);
        passport(trip);
      });
    }
  }
  function play(trip, n, sides) {
    store.active.set(trip.index, trip);
    duetStage(root, ui, helpers, trip, n, sides, () => {
      if (trip.complete) {
        store.active.delete(trip.index);
        const old = store.best.get(trip.index);
        if (!trip.imported && (!old || compareDuet(trip, old) < 0)) store.best.set(trip.index, trip);
      }
      passport(trip);
    });
  }
  function archive() {
    heading(tr('동행 기록', 'Pair records'));
    button(root, 'PairHome', tr('공연 목록', 'Shows'), board);
    add(root, 'small', tr('초대 조건 MEET1 또는 동행표 DUO1, DUO2를 입력하세요.',
      'Paste a MEET1 invitation or DUO1 or DUO2 tickets.'));
    const input = tools.area(root, 'duetIn', tr('동행 코드', 'Pair code'));
    const note = add(root, 'p');
    note.setAttribute('role', 'status');
    button(root, 'PairRead', tr('표 확인', 'Check tickets'), () => {
      const invitation = readInvite(db, book.map, input.value);
      if (invitation) {
        enter(inviteCode(db, invitation.job), invitation.options);
        board();
        return;
      }
      const trip = readDuet(db, book.map, input.value);
      if (!trip) {
        note.textContent = tr('일정이나 연주를 확인할 수 없습니다.', 'Could not verify the trip or performance.');
        return;
      }
      trip.imported = trip.records.flat().some(Boolean);
      enter(trip.index);
      passport(trip);
    });
    let count = 0;
    for (const [index, trip] of store.active) {
      if (typeof index === 'string') button(root, 'PairActive' + count++, tr('진행 중 / ', 'Continue / ') + title(index),
        () => { enter(index); passport(trip); });
    }
    for (const [index, trip] of store.best) button(root, 'PairBest' + (typeof index === 'string' ? 'Custom' + count++ : index), title(index) + ' / ' +
      trip.total.points + '/160', () => { enter(index); passport(trip); });
  }
  enter(store.index);
  board();
}
