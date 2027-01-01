import { audit, disruptions } from './tour-rescue.js';
import { drill, report, compareDrill, readReport } from './tour-incident.js';
import { duty, details, memberName, timeline } from './tour-strip.js';
import { priorities, compare } from './tour-coach.js';
import { dates } from './tour-dates.js';
import { cast } from './tour-booking.js';
import { transferControls } from './transfer-controls.js';
import { show } from './band-show.js';

export function emergency(root, ui, db, helpers, snapshot, leave, records = []) {
  const { tr, add } = ui;
  const { button, select, time, money, city, heading, label, stats } = helpers;
  const { area, button: stageButton } = transferControls(add, 'SOS1');
  let minutes = 30, filter = 'all', current = null, active = 0, page = 0, advice = -1;
  const status = {
    all: tr('전체', 'All'), safe: tr('표 유지', 'No change'), repair: tr('복구 가능', 'Recoverable'),
    money: tr('예산 부족', 'Over budget'), stranded: tr('대안 없음', 'No connection'),
    open: tr('조합 가능', 'Compatible'), done: tr('복구 완료', 'Restored'),
    repeat: tr('역할 중복', 'Duty conflict'), unfilled: tr('역할 공석', 'Missing duty'),
  };
  const title = index => tr(...dates[index].title);
  const incident = d => d ? d + tr('분 지연', ' min late') : tr('결행', 'Cancelled');
  const legName = leg => time(leg.depart) + ' ' + city(leg.from) + ' → ' + city(leg.to);
  const groupIds = g => g.members.map(m => m.ids);
  const prepare = (index, original, id, delay, rival = null) => {
    const game = drill(db, index, original, id, delay);
    if (!game) return;
    current = { game, index, original, id, delay, rival };
    active = game.run.event.riders[0].i;
    page = 0;
    advice = -1;
    play();
  };

  function screen() {
    heading(tr('운행 차질 대응실', 'Disruption desk'));
    const nav = add(root, 'nav');
    button(nav, 'RescueExit', tr('배차표로', 'Booking desk'), leave);
    button(nav, 'RescueArchive', tr('복구 기록과 대결', 'Records and challenges'), archive);
    if (!snapshot) {
      add(root, 'p', tr('모두의 왕복표와 두 역할을 예산 안에서 고르면 각 버스의 운행 차질을 시험할 수 있습니다.',
        'Pick return tickets and fill both duties within budget to test each coach.'));
      return;
    }
    const { index, picks } = snapshot;
    const job = dates[index];
    add(root, 'strong', title(index) + ' / ' + city(job.venue) + ' / ' + time(job.curtain));
    add(root, 'p', tr('각 행은 그 차 한 대만 늦거나 결행되는 독립된 연습입니다. 실제 배차표는 바뀌지 않습니다.',
      'Each row tests one late or cancelled service in isolation. Your regular booking stays unchanged.'));
    const rows = audit(db, job, picks, minutes);
    const options = add(root, 'nav');
    select(options, 'RescueDelay', tr('차질 종류', 'Incident'), disruptions.map(d => [d, incident(d)]), minutes, value => {
      minutes = Number(value);
      filter = 'all';
      screen();
    });
    select(options, 'RescueFilter', tr('결과', 'Outcome'), ['all', 'safe', 'repair', 'money', 'stranded'].map(k =>
      [k, status[k] + ' (' + rows.filter(r => k === 'all' || r.status === k).length + ')']), filter,
    key => { filter = key; screen(); });
    const viable = rows.filter(r => ['safe', 'repair'].includes(r.status));
    add(root, 'p', tr('공연과 귀가가 가능한 경우 ', 'Show and return possible ') + viable.length + '/' + rows.length);
    const visible = rows.filter(r => filter === 'all' || filter === r.status);
    if (!visible.length) add(root, 'small', tr('조건에 맞는 차가 없습니다.', 'No services match.'));
    for (const [i, row] of visible.entries()) {
      const item = add(root, 'article');
      add(item, 'strong', legName(row.leg));
      add(item, 'small', row.riders.map(r => memberName(job, r.i, tr)).join(', '));
      add(item, 'p', status[row.status], ['safe', 'repair'].includes(row.status) ? 'ok' : 'warn');
      if (row.status === 'money') add(item, 'small', tr('최소 부족액 ', 'Short by ') + money(row.minimum - job.budget));
      if (row.status === 'repair') add(item, 'small', tr('복구 최저 운임 합계 ', 'Minimum revised total ') + money(row.minimum));
      if (row.status !== 'safe') button(item, 'RescueOpen' + i, tr('대응하기', 'Investigate'), () =>
        prepare(index, picks, row.leg.id, minutes));
    }
  }
  function update() {
    advice = -1;
    play();
  }
  function play() {
    const { game, index, delay, rival } = current;
    const { job, run } = game;
    const { event } = run;
    heading(title(index) + ' / ' + incident(delay));
    const nav = add(root, 'nav');
    button(nav, 'RescueBack', tr('대응실로', 'Disruption desk'), screen);
    button(nav, 'RescueUndo', tr('되돌리기', 'Undo'), () => { game.undo(); update(); }, !game.canUndo);
    button(nav, 'RescueRedo', tr('다시 실행', 'Redo'), () => { game.redo(); update(); }, !game.canRedo);
    button(nav, 'RescueClear', tr('선택 해제', 'Clear picks'), () => { game.clear(); update(); }, !game.picks.some(Boolean));
    const card = add(root, 'article');
    add(card, 'strong', legName(event.leg));
    add(card, 'p', city(job.venue) + ' / ' + time(job.curtain) + ' ~ ' + time(job.curtain + job.duration) +
      tr(' / 예산 ', ' / Budget ') + money(job.budget));
    add(card, 'small', delay ?
      tr('탑승한 차는 끝까지 갑니다. 환승에는 12분이 필요합니다.', 'Finish the delayed ride. Allow 12 minutes to transfer.') :
      tr('결행은 출발 시각에 알게 됩니다. 같은 시각의 다른 차는 탈 수 없습니다.', 'Cancellation is announced at departure. Other coaches that minute are gone.'));
    add(card, 'small', tr('탄 표와 영향 없는 여정은 유지합니다. 쓰지 않는 표는 전액 환불됩니다.',
      'Keep ridden legs and unaffected journeys. Unused fares are refunded in full.'));
    add(card, 'small', event.maySwap ? tr('설치 시작 전이라 역할을 바꿀 수 있습니다.', 'Duties may change before setup.') :
      tr('설치가 시작되어 역할은 고정입니다.', 'Setup has begun. Duties are fixed.'));
    for (const { i } of event.riders) {
      const rule = event.locked[i];
      add(card, 'p', memberName(job, i, tr) + ' / ' + city(rule.at) + ' ' + time(rule.ready) +
        (rule.at === rule.to ? tr(' 도착', ' arrival') : tr('부터 탑승', ' earliest ride')));
    }
    const original = add(card, 'details');
    add(original, 'summary', tr('원래 일정', 'Original plan'));
    timeline(original, ui, helpers, job, run.base, 0);
    if (rival) add(card, 'p', tr('상대 기록 ', 'Rival ') + money(rival.group.cost) + ' / ' + rival.stats.points + '/32');
    const reason = game.reason();
    const progress = add(root, 'p', game.picks.filter(Boolean).length + '/' + job.crew.length + ' / ' + status[reason],
      ['open', 'done'].includes(reason) ? 'ok' : 'warn');
    progress.dataset.key = 'rescueProgress';
    progress.setAttribute('role', 'status');
    const { teams, minimum } = game.proposal();
    if (reason === 'money') add(root, 'p', tr('최소 부족액 ', 'Short by ') + money(minimum - job.budget));
    const line = add(root, 'nav');
    select(line, 'RescueOrder', tr('우선순위', 'Priority'), priorities.map(k => [k, label(k)]), game.priority,
      key => { game.sort(key); page = 0; update(); });
    const checked = game.review();
    if (checked) {
      settlement(checked, job);
      button(root, 'RescueStage', tr('복구한 일정으로 공연', 'Play the rescued show'), () => perform(checked)).className = 'go';
    } else if (teams.length) {
      button(line, 'RescueSuggest', tr('선택 유지하고 비교', 'Compare with picks held'), () => { advice = 0; play(); });
      if (advice >= 0) {
        const plan = teams[advice];
        const view = add(root, 'article');
        add(view, 'strong', (advice + 1) + '/' + teams.length + ' / ' + stats(plan));
        const selectPlan = add(view, 'nav');
        button(selectPlan, 'RescuePrev', tr('이전', 'Previous'), () => { advice--; play(); }, !advice);
        button(selectPlan, 'RescueNext', tr('다음', 'Next'), () => { advice++; play(); }, !teams[advice + 1]);
        button(selectPlan, 'RescueApply', tr('조합 적용', 'Apply plan'), () => { game.apply(advice); update(); });
        for (const member of plan.members) details(view, ui, helpers, job, member, 0);
      }
    }
    const personal = add(root, 'article');
    add(personal, 'strong', tr('개인별 표와 역할', 'Tickets and duties'));
    select(personal, 'RescueMember', tr('멤버 선택', 'Select member'), job.crew.map((_, i) =>
      [i, (game.picks[i] ? '✓ ' : '') + memberName(job, i, tr) + ' / ' + duty(run.base.members[i].role, tr)]),
    active, key => { active = Number(key); page = 0; play(); });
    const options = run.lists[active].slice().sort((a, b) => compare(a, b, game.priority));
    if (!options.length) add(personal, 'p', tr('이 멤버는 제한 시각 안에 도착할 수 없습니다.', 'This member cannot meet the deadline.'), 'warn');
    if (game.picks[active]) {
      details(personal, ui, helpers, job, game.picks[active], 0);
      button(personal, 'RescueRelease', tr('이 선택 해제', 'Release this pick'), () => { game.lock(active, null); update(); });
    }
    if (options.length > 4) {
      const pager = add(personal, 'nav');
      button(pager, 'RescueLeft', tr('앞쪽', 'Previous page'), () => { page--; play(); }, page === 0);
      add(pager, 'small', (page + 1) + '/' + Math.ceil(options.length / 4));
      button(pager, 'RescueRight', tr('뒤쪽', 'Next page'), () => { page++; play(); }, page * 4 + 4 >= options.length);
    }
    for (const [j, pass] of options.slice(page * 4, page * 4 + 4).entries()) {
      const row = add(personal, 'div');
      details(row, ui, helpers, job, pass, 0);
      button(row, 'RescuePick' + j, tr('선택 ', 'Pick ') + time(pass.go.start) + ' ~ ' + time(pass.ret.end), () => {
        game.lock(active, pass);
        active = Math.max(0, game.picks.indexOf(null));
        page = 0;
        update();
      }, game.picks[active] === pass);
    }
  }
  function settlement(result, job) {
    const box = add(root, 'article');
    add(box, 'strong', tr('표 정산', 'Settlement'));
    add(box, 'p', money(result.base.cost) + ' − ' + money(result.refund) + ' + ' + money(result.payment) +
      ' = ' + money(result.group.cost)).dataset.key = 'rescueFare';
    for (const [i, entry] of result.ledger.entries()) {
      if (!entry.roleChanged && !entry.returned.length && !entry.bought.length) continue;
      add(box, 'p', memberName(job, i, tr));
      if (entry.roleChanged) add(box, 'small', duty(result.base.members[i].role, tr) + ' → ' + duty(result.group.members[i].role, tr));
      for (const leg of entry.returned) add(box, 'small', tr('환불 ', 'Refund ') + legName(leg) + ' / ' + money(leg.fare));
      for (const leg of entry.bought) add(box, 'small', tr('발권 ', 'Buy ') + legName(leg) + ' / ' + money(leg.fare));
    }
    timeline(box, ui, helpers, job, result.group, 0);
  }
  function share(parent, record) {
    const field = area(parent, 'rescueOut', tr('복구 공연 코드', 'Rescue show code'));
    field.readOnly = true;
    field.value = record.code;
    button(parent, 'RescueCopy', tr('전체 선택', 'Select all'), () => { field.focus(); field.select(); });
    add(parent, 'small', tr('새로 고치기 전에 코드를 복사해 두세요.', 'Copy the code before reloading.'));
  }
  function perform(checked) {
    const { game, index, original, id, delay, rival } = current;
    heading(title(index));
    show(root, { ...ui, button: stageButton }, cast(game.job, checked.group), 'tour/' + game.job.venue + '/' + index,
      (_, taps, parent) => {
        const result = report(db, index, original, id, delay, groupIds(checked.group), taps);
        if (!result) return;
        const before = records.find(r => r.key === result.key);
        if (!before || compareDrill(result, before) < 0) {
          if (before) records.splice(records.indexOf(before), 1);
          records.unshift(result);
          records.length = Math.min(records.length, 12);
          add(parent, 'strong', tr('이 차질에서 내 최고 기록', 'Personal best for this incident'), 'ok');
        }
        if (rival) {
          const cmp = compareDrill(result, rival);
          add(parent, 'p', cmp === 0 ? tr('무승부', 'Draw') : cmp < 0 ? tr('승리', 'Win') : tr('상대 승리', 'Rival wins'));
        }
        share(parent, result);
      }, play, rival, tr('복구 일정으로', 'Back to recovery'));
  }
  function inspect(record) {
    heading(title(record.index));
    button(root, 'RescueRecords', tr('기록 목록', 'All records'), archive);
    add(root, 'p', legName(record.event.leg) + ' / ' + incident(record.event.delay) + ' / ' + record.stats.points + '/32');
    button(root, 'RescueChallenge', tr('같은 차질에 도전', 'Try the same disruption'), () =>
      prepare(record.index, groupIds(record.base), record.event.leg.id, record.event.delay, record));
    settlement(record, dates[record.index]);
    share(root, record);
  }
  function archive() {
    heading(tr('복구 공연 기록', 'Recovery records'));
    button(root, 'RescueReturn', tr('대응실로', 'Disruption desk'), screen);
    add(root, 'p', tr('같은 원본과 차질에서는 총요금, 박자 점수, 지연 여유, 합산 외출 시간 순으로 비교합니다. 최근 갱신한 최고 기록 12개를 남깁니다.',
      'For identical incidents compare fares, timing, delay cushion and time away. Keep twelve recently updated bests.'));
    const input = area(root, 'rescueIn', tr('받은 복구 코드', 'Received rescue code'));
    const warning = add(root, 'p', '', 'warn');
    button(root, 'RescueRead', tr('기록 열기', 'Open record'), () => {
      const record = readReport(db, input.value);
      if (record) inspect(record);
      else warning.textContent = tr('이 시간표에서 복구를 재현하지 못했습니다.', 'Cannot replay this recovery with this timetable.');
    });
    for (const [i, record] of records.entries()) {
      button(root, 'RescueBest' + i, title(record.index) + ' / ' + incident(record.event.delay) + ' / ' +
        money(record.group.cost) + ' / ' + record.stats.points + '/32', () => inspect(record));
    }
  }
  screen();
}
