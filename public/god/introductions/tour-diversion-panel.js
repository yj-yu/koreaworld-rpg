import { diversion, outages, repairedRun, readiness } from './tour-diversion.js';
import { transfer } from './dispatch-route.js';
import { stops } from './tour-circuit.js';

export function diversionPanel(root, ui, db, helpers, network, run, leave) {
  const { add, tr, signal } = ui;
  const { button, select, city, money, time, heading, day, label, min, path, cost, alternatives } = helpers;
  const events = outages(run);
  const title = tr('장비 운송 차질 훈련', 'Kit disruption drill');
  const destination = i => i === null ? tr('기지 반납', 'Return to base') : label(i);
  const ride = leg => time(leg.depart) + ' ' + city(leg.from) + ' → ' + time(leg.arrive) + ' ' + city(leg.to);
  let active = 0, drill, target, page = 0, audit = null;
  const perPage = 4;
  function open(index) {
    active = index;
    const e = events[active];
    drill = diversion(db, network, run, e.day, e.leg);
    target = drill.original[e.day] ?? null;
    page = 0;
    board();
  }
  function board() {
    heading(title);
    button(root, 'FixBack', tr('원래 순회표로', 'Original itinerary'), () => leave());
    const { incident, job } = drill;
    const { coach, leg } = incident;
    add(root, 'p', tr('승객 표는 유효하지만 탑승 직전 장비 적재가 취소됐습니다. 미사용 운임은 환불됩니다.',
      'Passenger tickets stand, but the kit lost its space at boarding. Unused fares are refunded.'));
    select(root, 'FixEvent', tr('적재 취소 구간', 'Lost baggage space'), events.map((e, n) =>
      [n, day(e.day) + ' / ' + (e.leg + 1) + ' / ' + ride(e.coach)]), active, value => open(Number(value)));
    const original = run.plan.rows[incident.day];
    add(root, 'strong', ride(coach), 'warn');
    add(root, 'p', tr('재예매 가능 ', 'Rebook from ') + time(coach.depart + transfer) +
      ' / ' + city(coach.from) + tr(' / 지연 여유 ', ' / Cushion ') + min(job.cushion));
    if (leg) add(root, 'p', tr('이미 탑승한 구간 ', 'Already travelled ') + ride(original.link.legs[0]));
    const prior = run.plan.rows.slice(0, incident.day);
    const paid = prior.reduce((sum, r) => sum + r.link.cost + r.team.cost, 0) +
      (leg ? original.link.legs[0].fare : 0);
    add(root, 'p', tr('확정 지출 ', 'Committed ') + money(paid) + tr(' / 남은 예산 ', ' / Remaining ') + money(job.budget - paid));
    add(root, 'p', tr('기존 순회 ', 'Original ') + path(run.plan) + ' / ' + cost(run.plan));
    const controls = add(root, 'nav');
    button(controls, 'FixAudit', tr('전 구간 점검', 'Check every leg'), inspectAll);
    button(controls, 'FixSame', tr('공연 순서 유지', 'Keep all shows'), () => search(drill.original, null));
    button(controls, 'FixFree', tr('남은 일정 재편', 'Replan remaining days'), () => search(drill.locked, null));
    add(root, 'h3', tr('직접 대체편 고르기', 'Choose a replacement'));
    add(root, 'small', tr('직접 선택하면 이날의 표만 고정하고 이후 공연은 다시 배정합니다.',
      'Choose one ticket for this day. Later concerts can change.'));
    if (target !== null) {
      select(root, 'FixTarget', tr('변경할 공연', 'New concert'), drill.remaining.map(i => [i,
        (job.required.includes(i) ? '★ ' : '') + destination(i) + ' (' + drill.offers(i).length + ')']), target,
      value => { target = Number(value); page = 0; board(); });
    }
    const offers = drill.offers(target);
    const pages = Math.ceil(offers.length / perPage);
    if (!offers.length) {
      add(root, 'p', tr('이 목적지에는 가능한 대체편이 없습니다.', 'No replacement for this destination.'), 'warn')
        .dataset.key = 'fixEmpty';
    } else {
      const bar = add(root, 'nav');
      button(bar, 'FixPrev', tr('이전', 'Previous'), () => { page--; board(); }, page === 0);
      add(bar, 'span', (page + 1) + '/' + pages);
      button(bar, 'FixNext', tr('다음', 'Next'), () => { page++; board(); }, page + 1 >= pages);
    }
    for (let n = page * perPage; n < Math.min(offers.length, (page + 1) * perPage); n++) {
      const link = offers[n];
      const row = add(root, 'article');
      add(row, 'strong', money(link.cost) + ' / ' + min(link.minutes) + tr(' / 지연 여유 ', ' / Cushion ') + min(link.margin));
      if (!link.legs.length) add(row, 'p', tr('현재 터미널에 보관', 'Store at this terminal'));
      for (const item of link.legs) add(row, 'p', ride(item));
      button(row, 'FixPick' + n, tr('이 표로 확인', 'Check this ticket'), () => {
        search(target === null ? drill.locked : [...drill.locked, target], n);
      });
    }
  }

  async function inspectAll() {
    heading(tr('전 구간 점검', 'Check every leg'));
    button(root, 'FixCancel', tr('대체편 목록', 'Back to tickets'), board);
    const note = add(root, 'p', tr('예비 운송표 계산 중', 'Checking contingencies'));
    note.setAttribute('role', 'status');
    const live = () => !signal.aborted && note.isConnected;
    if (!audit) {
      const result = await readiness(db, network, run, live, (n, total, e) => {
        note.textContent = (n + 1) + '/' + total + ' / ' + day(e.day) + ' / ' + ride(e.coach);
      });
      if (!live() || !result) return;
      audit = result;
    }
    const { counts, results, reserve } = audit;
    note.dataset.key = 'fixCoverage';
    note.textContent = tr('복구 가능 ', 'Recoverable ') + (counts.retained + counts.changed) + '/' + results.length;
    add(root, 'p', tr('한 번에 한 구간만 취소합니다. 기존 순서를 우선하고 가능한 최저 운임을 비교합니다.',
      'One loss at a time. Keep the order if possible, then compare the cheapest feasible fares.'));
    add(root, 'p', tr('복구 가능한 경우에 필요한 최대 추가 운임 ', 'Maximum extra fare for recoverable cases ') + money(reserve));
    const status = {
      retained: tr('순서 유지', 'Same order'),
      changed: tr('공연 변경 필요', 'Must change shows'),
      over: tr('시간 또는 예산 초과', 'Over time or budget'),
      stranded: tr('연결 불가', 'No connection'),
    };
    const bar = add(root, 'nav');
    const rows = add(root, 'section');
    function render(filter) {
      rows.replaceChildren();
      for (const [i, item] of results.entries()) {
        if (filter && item.status !== filter) continue;
        const row = add(rows, 'article');
        add(row, 'strong', day(item.event.day) + ' / ' + ride(item.event.coach));
        add(row, 'p', status[item.status], item.plan ? 'ok' : 'warn');
        if (item.plan) {
          add(row, 'p', path(item.plan) + ' / ' + cost(item.plan));
          button(row, 'FixReady' + i, tr('복구 순회표 열기', 'Open revised tour'), () => {
            leave(repairedRun(db, run, item.event, item.plan));
          });
        } else alternatives(row, item.frontier);
        button(row, 'FixInspect' + i, tr('직접 대체편 찾기', 'Find another ticket'), () => open(i));
      }
    }
    select(bar, 'FixFilter', tr('결과 분류', 'Filter by outcome'), [
      ['', tr('전체', 'All')], ...Object.keys(counts).filter(k => counts[k]).map(k => [k, status[k] + ' ' + counts[k]]),
    ], '', render);
    render('');
  }

  async function search(order, choice) {
    heading(title);
    button(root, 'FixCancel', tr('대체편 목록', 'Back to tickets'), board);
    const note = add(root, 'p', tr('남은 공연 확인 중', 'Checking remaining shows'));
    const live = () => !signal.aborted && note.isConnected;
    const result = await drill.plan(order, choice).suggest(live, n => { note.textContent = day(n); });
    if (!live()) return;
    if (!result.feasible.length) {
      note.textContent = result.frontier.length ? tr('예산이나 시간을 초과합니다.', 'Over budget or time limit.') :
        tr('공연과 장비 반납을 모두 마칠 수 없습니다.', 'Cannot finish every show and return the kit.');
      note.dataset.key = 'fixFailed';
      alternatives(root, result.frontier);
      if (order.length > drill.locked.length || choice !== null) {
        button(root, 'FixRetry', tr('남은 일정 재편', 'Replan remaining days'), () => search(drill.locked, null));
      }
      return;
    }
    note.textContent = tr('복구 가능한 운송표 ', 'Available schedules ') + result.feasible.length;
    const delta = n => (n > 0 ? '+' : '') + n;
    for (const [i, plan] of result.feasible.entries()) {
      const row = add(root, 'article');
      add(row, 'strong', cost(plan));
      add(row, 'p', path(plan));
      add(row, 'p', tr('운임 변화 ', 'Fare change ') + delta(plan.cost - run.plan.cost) +
        tr('원 / 시간 변화 ', ' KRW / Time change ') + min(delta(plan.minutes - run.plan.minutes)));
      const diff = add(row, 'details');
      const changed = stops(plan).filter((v, n) => v !== drill.original[n]).length;
      add(diff, 'summary', tr('변경 공연 ', 'Changed shows ') + changed);
      for (let n = drill.incident.day; n < plan.rows.length; n++) {
        const before = run.plan.rows[n], after = plan.rows[n];
        if (before.index === after.index && before.link.ids.join() === after.link.ids.join()) continue;
        add(diff, 'strong', day(n) + ' / ' + destination(before.index) + ' → ' + destination(after.index));
        if (!after.link.legs.length) add(diff, 'p', tr('이동 없음', 'No travel'));
        for (const item of after.link.legs) add(diff, 'p', ride(item));
      }
      button(row, 'FixUse' + i, tr('복구 순회표 열기', 'Open revised tour'), () => {
        const next = repairedRun(db, run, drill.incident, plan, choice);
        if (next) leave(next);
      });
    }
  }
  open(0);
}
