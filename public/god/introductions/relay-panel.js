import { resetWorkshop, workshopSession, workshopLink, workshopBar, shareShift, showWorkshop } from './relay-workshop.js';
import { challengeTools, relayReview } from './relay-review.js';
import { neighbours } from './neighbours.js';
import { relays } from './relay-stages.js';
import { commands, crossing, earliest } from './relay.js';
import { relayBoard } from './relay-board.js';
import { drawShuttles } from './relay-map.js';

const sessions = new Map();
let selected = 0;

function sessionAt(i) {
  if (!sessions.has(i)) sessions.set(i, { board: relayBoard(relays[i]), solved: false });
  return sessions.get(i);
}

export function leaveReview() {
  const session = sessions.get(selected);
  if (session) session.review = null;
}

export function visitRelay(i) {
  if (Number.isInteger(i) && relays[i]) {
    resetWorkshop();
    selected = i;
  }
}
export const relayPort = {
  read(i) { return sessions.get(i)?.board.save() ?? null; },
  install(i, restored) { sessions.set(i, { board: restored.board, solved: restored.done }); },
};

export function relayPanel(ui) {
  const { main, add, action, select, tr, minute, signal } = ui;
  if (showWorkshop(ui)) return;
  const custom = workshopSession();
  const stage = custom?.stage ?? relays[selected];
  const session = custom ?? sessionAt(selected);
  const { board } = session;
  const view = board.snapshot();
  const { state, preview } = view;
  const time = n => minute(n * 3);
  const name = at => {
    const person = neighbours[stage.stops[at]];
    return (at + 1) + ' ' + tr(person.displayName, person.en);
  };
  const item = i => '#' + (i + 1) + ' ' + tr(...stage.cargo[i].item);
  const team = i => String.fromCharCode(65 + i);
  const types = {
    ride: tr('자전거', 'Bike'), walk: tr('도보 출발', 'Start walk'),
    wait: tr('대기', 'Wait'), arrive: tr('도보 도착', 'Finish walk'),
  };
  const command = m => m.kind === 'wait' ? types.wait : types[m.kind] + ' / ' +
    (m.load < 0 ? tr('빈손', 'Empty') : item(m.load));
  if (session.review) return relayReview(ui, selected, session, name, command);
  const score = s => time(s.finish) + tr(' / 빈 이동 ', ' / Empty trips ') + s.empty + ' / 🚲 ' + s.rides;
  const header = add(main, 'nav');
  if (custom) workshopBar(ui, header, session);
  else {
    workshopLink(ui, header, selected);
    select(header, 'shift', tr('인계 작전', 'Relay shifts'), relays.map((r, i) =>
    (sessions.get(i)?.solved ? '✓ ' : '') + (i + 1) + '. ' + tr(...r.title)), selected, visitRelay);
    add(header, 'strong', [...sessions.values()].filter(s => s.solved).length + ' / ' + relays.length);
  }
  add(main, 'p', tr(...stage.story));
  const rules = add(main, 'details');
  add(rules, 'summary', tr('인계 방법', 'How to hand off'));
  add(rules, 'p', tr('팀마다 한 구간을 왕복합니다. 각 팀의 행동을 정하고 3분씩 함께 진행하세요. 도보는 6분, 자전거는 3분입니다. 계단에서는 걸어야 합니다.',
    'Teams shuttle on their own block. Set all actions and advance three minutes together. Walking takes six minutes and cycling three. Walk on stairs.'));
  add(rules, 'p', tr('목적지 방향으로 물품 하나를 운반하거나 빈손으로 갈 수 있습니다. 도착한 물품과 자전거는 다음 차례부터 누구나 쓸 수 있습니다.',
    'Carry one parcel toward its destination or travel empty. Any team can use a bike or parcel from the round after it arrives.'));
  add(rules, 'p', tr('일찍 끝낼수록 좋습니다. 동점이면 빈 이동 횟수, 그다음 자전거 사용 횟수가 적은 기록이 앞섭니다.',
    'Finish early. Ties favour fewer empty trips and then fewer bike rides.'));
  const map = add(main, 'article');
  add(map, 'strong', time(state.round) + (preview ? ' → ' + time(state.round + 1) : ''));
  drawShuttles(map, stage, view, tr, name);
  add(map, 'small', tr('점은 현재 팀 위치, 화살표는 다음 이동입니다.', 'Dots show teams now. Arrows preview the next round.'));
  const orders = add(main, 'article');
  orders.setAttribute('role', 'status');
  stage.cargo.forEach((p, i) => {
    const done = state.delivered[i] !== null;
    const at = state.cargo[i];
    const ready = (p.ready ?? 0) <= state.round;
    const late = earliest(stage, state, i) > p.due;
    const location = done ? '✓ ' + time(state.delivered[i]) : !ready ?
      tr('준비 예정 ', 'Ready at ') + time(p.ready) : at === -1 ?
        team(state.teams.findIndex(t => t.walking === i)) + tr(' 운반 중', ' in transit') : name(at);
    add(orders, 'div', item(i) + ' / ' + location, done ? 'ok' : late ? 'warn' : '');
    add(orders, 'small', (!ready ? name(p.from) : '') + ' → ' + name(p.to) + ' ' + time(p.due));
    if (late) add(orders, 'small', tr('마감에 늦습니다. 이전 차례를 수정하세요.', 'Cannot arrive in time. Revise an earlier round.'), 'warn');
  });
  if (view.status === 'done') {
    session.solved = true;
    add(orders, 'strong', tr('모두 전달했습니다! ', 'All delivered! ') + score(view.score), 'ok').dataset.key = 'shiftDone';
    if (!custom && selected + 1 < relays.length) action(orders, 'nextShift', tr('다음 작전', 'Next shift'), () => selected++).className = 'go';
  }
  if (view.best) {
    add(orders, 'small', tr('최고 기록 ', 'Best ') + score(view.best));
    action(orders, 'recallShift', tr('최고 기록 열기', 'Open best run'), board.recall);
  }
  const bar = add(main, 'nav');
  action(bar, 'prevShift', tr('한 차례 전', 'Undo round'), () => board.seek(state.round - 1), !state.round);
  action(bar, 'redoShift', tr('다시 진행', 'Redo round'), () => board.seek(state.round + 1), !view.redo);
  action(bar, 'rewindShift', tr('출발로', 'To start'), () => board.seek(0), !state.round);
  if (preview) {
    state.teams.forEach((t, i) => {
      const card = add(main, 'article');
      const menu = commands(stage, state, i);
      const to = t.at === i ? i + 1 : i;
      add(card, 'strong', team(i) + ' / ' + name(t.at) + ' → ' + name(to));
      if (stage.stairs?.includes(i)) add(card, 'small', tr('계단 / 도보 전용', 'Stairs / Walk only'));
      if (t.walking === null) add(card, 'small', tr('출발지 자전거 ', 'Bikes here ') + state.stock[t.at]);
      const picker = select(card, 'order' + i, team(i) + tr('팀 행동', ' team action'),
        menu.map(key => command(crossing(stage, state, i, key))), menu.indexOf(view.draft[i]), n => board.pick(i, menu[n]));
      picker.disabled = menu.length === 1;
    });
    if (preview.error === 'bike') {
      add(main, 'p', name(preview.at) + tr('에 자전거가 부족합니다. 한 팀을 걸어서 보내세요.',
        ' has too few bikes. Send a team on foot.'), 'warn').dataset.key = 'bikeConflict';
    }
    const tools = add(main, 'nav');
    action(tools, 'advanceShift', tr('함께 3분 진행', 'Advance 3 minutes'), board.advance, !!preview.error).className = 'go';
    action(tools, 'clearShift', tr('선택 해제', 'Clear orders'), board.clear);
  }
  if (view.status !== 'done') {
    const guide = add(main, 'article');
    const button = add(guide, 'button', tr('인계 힌트', 'Relay hint'));
    button.type = 'button';
    button.dataset.key = 'shiftHint';
    const note = add(guide, 'small');
    note.setAttribute('role', 'status');
    button.onclick = async () => {
      button.disabled = true;
      note.textContent = tr('동시 이동 계산 중', 'Checking joint moves');
      try {
        const hint = await board.hint({ signal, pause: () => new Promise(resolve => setTimeout(resolve, 0)) });
        if (signal.aborted) return;
        if (!hint) {
          note.textContent = tr('경로 없음', 'No route');
          return;
        }
        note.textContent = tr('예상 완료 ', 'Estimated finish ') + time(hint.finish);
        if (hint.rewind) {
          action(guide, 'applyShiftHint', tr('돌아갈 차례 수 ', 'Rounds to undo ') + hint.rewind,
            () => board.seek(state.round - hint.rewind));
        } else {
          hint.move.forEach((key, i) => add(guide, 'div', team(i) + ' / ' + command(crossing(stage, state, i, key))));
          action(guide, 'applyShiftHint', tr('이번 차례에 적용', 'Fill this round'),
            () => hint.move.forEach((key, i) => board.pick(i, key)));
        }
      } catch (error) {
        if (!signal.aborted) throw error;
      }
    };
  }
  if (custom) shareShift(ui, session);
  else challengeTools(ui, selected, session, guest => {
    visitRelay(guest.index);
    const target = sessionAt(selected);
    target.guest = guest.code;
    target.review = { t: 0, parcel: 0, opponent: true };
  });
  if (view.log.length) {
    const diary = add(main, 'details');
    add(diary, 'summary', tr('인계 일지', 'Handoff log'));
    for (const { before, moves, after } of view.log) {
      const card = add(diary, 'article');
      action(card, 'reviseShift' + before.round, time(before.round) + ' → ' + time(after.round) +
        tr(' 수정', ' Revise'), () => board.seek(before.round));
      moves.forEach((m, i) => add(card, 'small', team(i) + ' / ' + command(m) + ' → ' + name(m.to)));
    }
  }
}
