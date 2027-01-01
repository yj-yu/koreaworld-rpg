import { planner, rehearsal } from './tour-standby.js';
import { simulate } from './tour-cover.js';
import { services } from './tour-rescue.js';
import { details, duty, memberName, timeline } from './tour-strip.js';

export function coverPanel(root, ui, db, helpers, game, leave, records = new Map(), dateIndex = 0) {
  const { add, tr } = ui;
  const { city, money, time, button, select, heading } = helpers;
  const { job } = game;
  const plan = planner(db, game);
  const member = i => memberName(job, i, tr);
  const text = [
    tr('조건 없음', 'Optional'), tr('가는 편 필수', 'Outbound required'),
    tr('귀가편 필수', 'Return required'), tr('왕복 필수', 'Both required'),
  ];
  const protectedName = [
    tr('미확보', 'No cover'), tr('가는 편', 'Outbound'), tr('귀가편', 'Return'), tr('왕복', 'Both ways'),
  ];
  const legText = l => city(l.from) + ' ' + time(l.depart) + ' → ' + city(l.to) + ' ' + time(l.arrive);
  const amount = n => n + tr('분', ' min');
  const summary = t => tr('왕복 ', 'Round trips ') + t.full + '/' + job.crew.length +
    tr(' / 가는 편 ', ' / Out ') + t.out + tr(' / 귀가편 ', ' / Return ') + t.back;
  const tally = t => money(t.cost) + ' + ' + money(t.reserve) + ' = ' + money(t.need);
  function route(parent, r) {
    for (const leg of r.legs) add(parent, 'small', legText(leg) + ' / ' + money(leg.fare));
  }
  function anchor(element) {
    element.tabIndex = -1;
    element.style.scrollMarginTop = '90px';
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'start' });
  }
  function board(target) {
    heading(tr('결행 대비 예매', 'Cancellation planning'));
    const nav = add(root, 'nav');
    button(nav, 'CoverBack', tr('배차표로', 'Booking desk'), leave);
    button(nav, 'CoverClear', tr('조건 초기화', 'Reset filters'), () => { plan.clear(); board(); });
    const tips = add(root, 'article');
    add(tips, 'strong', city(job.venue) + ' / ' + time(job.curtain) + ' / ' + money(job.budget));
    add(tips, 'p', tr('한 대가 출발 직전에 결행돼도 다음 차로 갈 수 있도록 예비비를 남기세요.',
      'Keep money for a later ride if one service is cancelled at departure.'));
    const help = add(tips, 'details');
    add(help, 'summary', tr('계산 방법과 제한', 'How coverage works'));
    add(help, 'p', tr('역할을 바꾸지 않고 그 편의 어느 차가 결행돼도 도착할 수 있어야 합니다. 같은 시각 출발은 제외하며 이미 탄 표는 유지합니다.',
      'Every individual cancellation on that journey needs a fallback without changing duties. Keep ridden tickets. Simultaneous departures do not count.'));
    add(help, 'p', tr('남은 표를 전액 환불한 뒤 가장 큰 추가금을 사람별, 방향별로 따로 잡습니다. 한 번에 한 대의 결행만 시험합니다. 대체편에 다시 결행이 생기면 보장하지 않습니다.',
      'Reserve the largest extra fare after unused tickets are refunded, separately per rider and direction. Test one cancelled service at a time. A second cancellation is outside the plan.'));
    add(help, 'p', tr('현재 표를 고정하지 않으면 모든 출발편을 비교합니다. 같은 보장 인원 조합에서는 운임과 예비비 합계가 가장 작은 일정을 표시합니다.',
      'Unlocked tickets can use any departure. For each combination of coverage counts the list keeps the lowest total including reserves.'));
    const controls = add(root, 'nav');
    select(controls, 'CoverGoal', tr('우선순위', 'Priority'), [
      ['full', tr('왕복 인원 우선', 'Most round trips')], ['out', tr('공연 도착 우선', 'Most outbound')],
      ['back', tr('귀가 우선', 'Most returns')],
    ], plan.priority, key => { plan.prefer(key); board(); });
    select(controls, 'CoverDelay', tr('환승과 도착 여유', 'Connection and arrival cushion'),
      [0, 5, 10, 15, 20, 30, 45, 60].map(d => [d, tr('대체편도 여유 ', 'All tickets need ') + amount(d)]),
      plan.cushion, v => { plan.protect(Number(v)); board(); });
    const requirements = add(root, 'details');
    requirements.open = target === 'members';
    add(requirements, 'summary', tr('개인별 필수 조건과 기존 표 고정', 'Individual requirements and ticket locks'));
    const locks = add(requirements, 'nav');
    button(locks, 'CoverHold', tr('기존 표 모두 고정', 'Hold existing picks'), () => {
      plan.holdAll(true); board('members');
    }, !plan.original.some(Boolean));
    button(locks, 'CoverFree', tr('모두 풀기', 'Release all'), () => { plan.holdAll(false); board('members'); });
    for (const [i, c] of job.crew.entries()) {
      const line = add(requirements, 'article');
      add(line, 'strong', member(i) + ' / ' + city(c.home));
      const fields = add(line, 'nav');
      select(fields, 'CoverNeed' + i, member(i), text.map((t, k) => [k, t]), plan.required[i], v => {
        plan.require(i, Number(v)); board('members');
      });
      if (plan.original[i]) {
        const b = button(fields, 'CoverLock' + i, plan.fixed[i] ? tr('고정 해제', 'Release') : tr('표 고정', 'Lock ticket'),
          () => { plan.toggle(i); board('members'); });
        b.setAttribute('aria-pressed', String(plan.fixed[i]));
      }
    }
    const { affordable, selected, gap, top, impossible, index } = plan.view();
    const result = add(root, 'article');
    result.setAttribute('role', 'status');
    if (target === 'members') anchor(requirements);
    if (target === 'plan') anchor(result);
    if (!selected) {
      const problem = impossible.length ? tr('가능한 표가 없는 멤버 ', 'No eligible tickets for ') + impossible.map(member).join(', ') :
        !Number.isFinite(gap) ? tr('설치와 철수 역할을 나눌 수 없습니다.', 'Cannot cover both duties.') :
          tr('최소 부족액 ', 'Short by ') + money(gap);
      add(result, 'p', problem, 'warn').dataset.key = 'coverProblem';
      add(result, 'small', tr('고정한 표를 풀거나 필수 방향과 지연 여유를 줄여 보세요.',
        'Release a ticket, remove a requirement or lower the delay cushion.'));
      return;
    }
    add(result, 'strong', summary(selected), 'ok').dataset.key = 'coverTotal';
    add(result, 'p', tr('운임 + 예비비 ', 'Fare + reserve ') + tally(selected)).dataset.key = 'coverFare';
    add(result, 'small', tr('남는 예산 ', 'Unallocated ') + money(job.budget - selected.need));
    if (top.need > job.budget) add(result, 'small', tr('예산 제한을 풀면 ', 'Without budget cap ') + summary(top) +
      tr(' / 추가 필요 ', ' / Additional ') + money(top.need - job.budget), 'warn');
    const pager = add(root, 'nav');
    button(pager, 'CoverPrev', tr('이전', 'Previous'), () => { plan.choose(index - 1); board('plan'); }, index === 0);
    add(pager, 'small', (index + 1) + '/' + affordable.length);
    button(pager, 'CoverNext', tr('다음', 'Next'), () => { plan.choose(index + 1); board('plan'); }, !affordable[index + 1]);
    const actions = add(root, 'nav');
    button(actions, 'CoverApply', tr('기본 표와 여유 적용', 'Use tickets and cushion'), () => {
      if (plan.commit()) leave();
    }).className = 'go';
    button(actions, 'CoverTest', tr('결행 시험', 'Test a cancellation'), () => simulation(selected));
    button(actions, 'CoverPractice', tr('대체편 찾기 훈련', 'Find a backup'), () => practice(selected),
      !selected.out && !selected.back);
    add(root, 'small', tr('적용하면 배차표의 기본 표와 지연 조건이 바뀝니다. 예비비는 계획용으로만 표시합니다.',
      'Applying changes the primary tickets and delay filter. Reserves are planning estimates only.'));
    const best = records.get(dateIndex);
    if (best) add(root, 'p', tr('훈련 최고 연속 정답 ', 'Best training streak ') + best.streak +
      tr(' / 총 첫 시도 정답 ', ' / First tries ') + best.first + '/' + best.total);
    for (const c of selected.members) {
      const row = add(root, 'article');
      add(row, 'strong', member(c.pass.i) + ' / ' + protectedName[c.mask], c.mask ? 'ok' : 'warn');
      add(row, 'small', duty(c.pass.role, tr) + ' / ' + money(c.pass.cost) + ' + ' + money(c.reserve));
      details(row, ui, helpers, job, c.pass, plan.cushion);
      for (const dir of [c.go, c.ret]) {
        if (!dir.covered) continue;
        for (const [k, leg] of dir.route.legs.entries()) {
          const backup = add(row, 'details');
          add(backup, 'summary', tr('결행 시 ', 'If cancelled ') + legText(leg));
          route(backup, dir.alternate[k]);
          add(backup, 'small', tr('운임 차이 ', 'Fare change ') + money(dir.alternate[k].cost - dir.route.cost));
        }
      }
    }
  }
  function simulation(team, index = 0) {
    heading(tr('한 대가 결행되면', 'One cancelled service'));
    button(root, 'CoverResume', tr('비교로', 'Back to comparison'), () => board('plan'));
    const members = team.members.map(m => m.pass);
    const rows = services({ members });
    select(root, 'CoverService', tr('결행 차량', 'Cancelled coach'), rows.map(({ leg }, i) =>
      [i, legText(leg) + ' / ' + money(leg.fare)]), index, v => simulation(team, Number(v)));
    const result = simulate(db, job, team, rows[index].leg.id);
    add(root, 'p', tr('영향받은 멤버 ', 'Affected riders ') + result.affected.map(member).join(', '));
    if (result.missing.length) {
      add(root, 'p', tr('예비비 계획에 포함되지 않은 멤버 ', 'Outside this plan ') + result.missing.map(member).join(', '), 'warn');
      add(root, 'small', tr('운행 차질 대응실에서는 역할을 바꾸는 조합도 찾아볼 수 있습니다.',
        'The disruption desk can also try changes of duty.'));
      return;
    }
    add(root, 'p', tr('변경 후 운임 ', 'Revised fares ') + money(result.cost) +
      tr(' / 예산 잔액 ', ' / Remaining ') + money(job.budget - result.cost), 'ok').dataset.key = 'coverPaid';
    timeline(root, ui, helpers, job, { members: result.updates }, plan.cushion);
  }
  function practice(team) {
    const run = rehearsal(db, job, team, plan.cushion);
    let streak = 0, best = 0;
    const attempts = [];
    const feedback = {
      gone: tr('결행을 알았을 때 이미 출발한 차입니다.', 'Already departed when cancellation was announced.'),
      price: tr('이 방향에 배정한 예비비를 넘습니다.', 'Exceeds this direction’s reserve.'),
      slack: tr('요청한 시간 여유가 부족합니다.', 'Insufficient time cushion.'),
    };
    function turn() {
      const step = run.current();
      heading(tr('대체편 찾기 훈련', 'Backup practice'));
      button(root, 'CoverQuit', tr('비교로', 'Back to comparison'), () => board('plan'));
      if (!step) {
        const prior = records.get(dateIndex);
        if (!prior || best > prior.streak || (best === prior.streak && run.firstTry > prior.first)) {
          records.set(dateIndex, {
            streak: best, first: run.firstTry, total: run.total,
            proof: [plan.cushion, team.members.map(c => c.pass.ids), team.members.map(c => c.mask), attempts.slice()],
          });
        }
        add(root, 'strong', tr('첫 시도 정답 ', 'Correct on first try ') + run.firstTry + '/' + run.total, 'ok').dataset.key = 'coverFinished';
        add(root, 'p', tr('최고 연속 정답 ', 'Best streak ') + best);
        for (const { card, route: chosen, mistakes } of run.results) {
          const answer = add(root, 'details');
          add(answer, 'summary', legText(card.leg) + ' / ' + tr('오답 ', 'Misses ') + mistakes);
          route(answer, chosen);
        }
        return;
      }
      const { card, options } = step;
      add(root, 'p', (run.results.length + 1) + '/' + run.total + ' / ' + member(card.member.pass.i)).dataset.key = 'coverRound';
      add(root, 'strong', tr('결행 ', 'Cancelled ') + legText(card.leg), 'warn');
      add(root, 'p', tr('편도 한도 ', 'One-way limit ') + money(card.dir.need) +
        tr(' / 필요한 여유 ', ' / Minimum cushion ') + amount(plan.cushion));
      add(root, 'small', tr('출발 시각이 지난 표는 쓸 수 없습니다. 이미 탄 구간을 포함한 편도 총액으로 비교하세요.',
        'Only later departures count. Compare total fares including any ride already taken.'));
      const message = add(root, 'p');
      message.setAttribute('role', 'status');
      for (const [i, option] of options.entries()) {
        const cardBox = add(root, 'article');
        route(cardBox, option);
        add(cardBox, 'p', money(option.cost) + tr(' / 여유 ', ' / Cushion ') + amount(option.margin));
        const choose = button(cardBox, 'CoverAnswer' + i, tr('이 표로 변경', 'Take this option'), () => {
          const outcome = run.pick(i);
          if (outcome) attempts.push(i);
          if (outcome === 'ok') {
            streak++;
            best = Math.max(best, streak);
            turn();
          } else {
            streak = 0;
            choose.disabled = true;
            message.textContent = feedback[outcome];
            anchor(message);
          }
        });
      }
    }
    turn();
  }
  board();
}
