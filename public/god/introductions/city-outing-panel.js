import { objectives, outingPage, nextOutingStep } from './city-outing.js';
import { findContracts } from './city-contracts.js';
import { formatClock } from './city-calendar.js';

const sessions = new WeakMap();
function session(shelf) {
  if (!sessions.has(shelf)) sessions.set(shelf, { goal: 0, minimum: 0, open: false, offset: 0 });
  return sessions.get(shelf);
}

export function leaveOuting(shelf) {
  const state = session(shelf);
  state.open = false;
  state.selected = null;
}

function names(tr) {
  return [
    tr('많이 초대하기', 'Most guests'), tr('일찍 복귀하기', 'Earliest return'),
    tr('적게 걷기', 'Least walking'), tr('표 아끼기', 'Fewest tickets'),
  ];
}

function summary(tr, score) {
  return tr('초대 ', 'Guests ') + score.guests + ' / ' + formatClock(score.end) +
    tr(' 복귀 / 총 승차권 ', ' return / Total tickets ') + score.used + ' / ' + score.walk + ' m';
}

export function outingFinder(ui, graph, shelf, describe, header, resume) {
  const { add, main, tr, action, select, signal } = ui;
  const state = session(shelf);
  action(header, 'outingSearch', state.open ? tr('합류로 돌아가기', 'Back to meetup') :
    tr('배달까지 계획', 'Plan through delivery'), () => {
    state.open = !state.open;
    if (!state.open) return;
    const active = shelf.board.active;
    const matching = active ? findContracts(shelf, active).matches.map(m => m.index) :
      shelf.rows.map((_, index) => index);
    state.indices = [shelf.index, ...matching.filter(index => index !== shelf.index)];
    state.offset = 0;
  });
  if (!state.open) return false;

  const info = add(main, 'article');
  add(info, 'strong', tr('합류부터 초대장 배달까지', 'From meetup to final delivery'));
  add(info, 'p', tr('두 팀이 손님을 초대하고 20시까지 돌아올 수 있는 약속만 표시합니다. 거리와 표는 합류 전후를 합산합니다.',
    'Both teams must invite guests and return by 20:00. Walking and ticket totals include both stages.'));
  if (shelf.board.active) add(info, 'small', tr('현재 약속과 검색 결과를 살펴봅니다. 맞춤 조건은 합류까지 적용됩니다.',
    'Checking the current meetup and filtered results. Your limits apply to the meetup stage.'));
  const controls = add(info, 'nav');
  select(controls, 'outingGoal', tr('우선 목표', 'Priority'), names(tr), state.goal, i => { state.goal = i; });
  select(controls, 'outingGuests', tr('최소 초대 인원', 'Minimum guests'), [2, 3, 4].map(n =>
    tr('최소 ', 'At least ') + n + tr('명', ' guests')), state.minimum, i => { state.minimum = i; });
  const { offset, indices } = state;
  const pager = add(main, 'nav');
  action(pager, 'outingPrev', tr('앞 목록', 'Previous group'), () => { state.offset -= 8; }, offset === 0);
  add(pager, 'strong', (offset + 1) + ' ~ ' + Math.min(indices.length, offset + 8) + ' / ' + indices.length);
  action(pager, 'outingMore', tr('다음 목록', 'Next group'), () => { state.offset += 8; }, offset + 8 >= indices.length);
  const status = add(main, 'p', tr('복귀 경로 계산 중', 'Checking return trips'));
  status.setAttribute('role', 'status');
  const settings = {
    goal: objectives[state.goal], minimum: state.minimum + 2, signal, limits: shelf.board.active?.limits,
    pause: () => new Promise(resolve => setTimeout(resolve, 0)),
    progress: (n, total) => { status.textContent = tr('확인 중 ', 'Checking ') + n + ' / ' + total; },
  };
  outingPage(graph, shelf.rows, indices, offset, settings).then(results => {
    if (signal.aborted) return;
    status.dataset.key = 'outingCount';
    status.textContent = results.length ? tr('이 목록에서 가능한 약속 ', 'Feasible in this group ') + results.length :
      tr('이 목록에는 없습니다. 다음 목록이나 더 적은 초대 인원을 선택하세요.',
        'No matches here. Try another group or fewer guests.');
    for (const { index, plan } of results) {
      const pair = shelf.rows[index];
      const card = add(main, 'article');
      add(card, 'strong', (index + 1) + '. ' + describe(pair.target));
      add(card, 'div', pair.missions.map(m => describe(m.start)).join(' + '));
      add(card, 'div', formatClock(plan.meeting.result.end) + tr(' 합류 완료 / ', ' meetup finish / ') + summary(tr, plan.score));
      add(card, 'small', tr('배달 가능한 합류 경로 ', 'Feasible meetup routes ') + plan.feasible);
      const outline = add(card, 'details');
      add(outline, 'summary', tr('경로 미리보기', 'Preview both stages'));
      for (const i of [0, 1]) {
        const steps = [...plan.meeting.paths[i], ...plan.delivery.paths[i].slice(0, -1)];
        const route = steps.map(k => describe(Number(k.split('.')[0])));
        add(outline, 'p', (i ? 'B / ' : 'A / ') + route.join(' → ') + ' → ' + describe(pair.target));
      }
      action(card, 'outingPick' + index, tr('이 계획으로 도전', 'Play this plan'), () => {
        resume(index, shelf.board.active);
        state.selected = { ...plan, goal: state.goal };
        state.open = false;
      });
    }
  }).catch(error => {
    if (!signal.aborted) throw error;
  });
  return true;
}

export function pinnedOuting(shelf) {
  return session(shelf).selected;
}

export function outingGuide(ui, shelf, book, view, preferred, describe, after, delivery = false) {
  const { main, tr, action, add } = ui;
  const state = session(shelf);
  const plan = state.selected;
  if (!plan) return;
  const route = delivery ? plan.delivery : plan.meeting;
  const step = nextOutingStep(route.paths, view.events, preferred);
  const box = add(main, 'article');
  add(box, 'strong', names(tr)[plan.goal] + ' / ' + summary(tr, plan.score));
  if (step.complete) {
    add(box, 'div', delivery ? tr('합류와 배달 계획을 모두 완수했습니다.', 'Meetup and delivery complete.') :
      tr('합류 완료. 이 경로에서 배달을 시작하세요.', 'Meetup complete. Start deliveries from this route.'), 'ok')
      .dataset.key = delivery ? 'outingDone' : 'outingReady';
  } else if (step.rewind) {
    add(box, 'p', tr('현재 경로가 계획과 다릅니다. 되돌릴 수 ', 'Route differs from the plan. Steps to undo ') + step.rewind);
    action(box, 'outingRepair', tr('갈림길로 돌아가기', 'Return to the split'), () => {
      book.seek(step.keep);
      after(step.side);
    });
  } else {
    const option = view.choices[step.side].find(o => (o.move ?? o).key === step.key);
    if (option && !option.reason) {
      const m = option.move ?? option;
      const destination = m.returning ? tr('복귀', 'Return') : describe(m.to);
      add(box, 'p', (step.side ? 'B / ' : 'A / ') + destination + ' / ' +
        (m.ride ? tr('승차', 'Transit') : tr('도보', 'Walk')) + ' / ' + formatClock(m.end));
      action(box, 'outingStep', tr('계획대로 한 수 진행', 'Play next step'), () => after(step.side, m));
    }
  }
  action(box, 'outingRelease', tr('계획 해제', 'Unpin plan'), () => { state.selected = null; });
}
