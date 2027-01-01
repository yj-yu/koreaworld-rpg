import { bulletins } from './bulletins.js';
import { dispatch } from './contingency.js';
import { neighbours, favours } from './neighbours.js';
import { talks } from './encounter.js';

const sessions = new Map();
let current = 0;

export function visitBulletin(index) {
  if (Number.isInteger(index) && bulletins[index]) current = index;
}

export const bulletinPort = {
  read(index) {
    const session = sessions.get(index);
    const data = session?.desk.save();
    return data ? [data, session.side] : null;
  },
  install(index, restored) {
    sessions.set(index, { desk: restored.desk, side: restored.side, hint: false, solved: restored.done });
  },
};

export function bulletinPanel(ui) {
  const { main, tr, action, select, add, minute } = ui;
  const event = bulletins[current];
  if (!sessions.has(current)) sessions.set(current, {
    desk: dispatch(event), side: 0, hint: false, solved: false,
  });
  const session = sessions.get(current);
  const { desk, side } = session;
  const view = desk.snapshot();
  const active = view.branches[side];
  const state = active?.state ?? view.start;
  const split = !!active;
  const text = pair => tr(...pair);
  const name = id => tr(neighbours[id].displayName, neighbours[id].en);
  const minutes = n => n + tr('분', ' min');
  const letter = i => i === 0 ? 'A' : 'B';
  const transport = leg => leg.ride ? tr('자전거', 'Bike') : tr('도보', 'Walk');
  const describe = leg => text(talks[leg.talk].label) + ' / ' + transport(leg) + ' → ' + name(leg.to);
  function change(fn) {
    return () => {
      fn();
      session.hint = false;
      if (desk.snapshot().margin !== null) session.solved = true;
    };
  }

  const header = add(main, 'nav');
  const titles = bulletins.map((b, i) => (sessions.get(i)?.solved ? '✓ ' : '') + (i + 1) + '. ' + text(b.title));
  select(header, 'bulletin', tr('돌발 소식', 'Bulletins'), titles, current, i => { current = i; });
  add(header, 'strong', [...sessions.values()].filter(s => s.solved).length + ' / ' + bulletins.length);
  add(main, 'p', tr('먼저 같은 길로 ', 'Follow one route for ') + event.fork +
    tr('번 이동하세요. 이후 같은 시각과 남은 표로 A와 B를 각각 완주하세요.',
      ' moves. Then finish both A and B from that point with the same time and passes.'));
  const timeline = add(main, 'article');
  add(timeline, 'strong', tr('공통 경로 ', 'Shared route ') + view.start.path.length + ' / ' + event.fork);
  add(timeline, 'div', [name(0), ...view.start.path.map(l => name(l.to))].join(' → '));
  add(timeline, 'small', minute(view.start.time) + ' / 🚲 ' + view.start.passes);
  if (split) {
    action(timeline, 'reviseTrunk', tr('공통 경로 한 칸 수정 (A와 B 초기화)', 'Revise last shared move (clear A and B)'),
      change(() => desk.back(null)));
  }
  event.outcomes.forEach((outcome, i) => {
    const card = add(main, 'article');
    const b = view.branches[i];
    const title = letter(i) + ' / ' + name(outcome.target) + ' ' + minute(outcome.deadline);
    if (split) {
      action(card, 'switch' + i, title, change(() => { session.side = i; }))
        .setAttribute('aria-pressed', String(side === i));
    } else add(card, 'strong', title);
    add(card, 'div', text(outcome.story));
    outcome.errands.forEach((id, n) => {
      const done = n < b?.state.next;
      add(card, 'small', (done ? '✓ ' : '○ ') + name(id) + ' / ' + text(favours[id]), done ? 'ok' : '');
    });
    if (outcome.noBike) add(card, 'small', tr('도보로 진입 ', 'Walk into ') + outcome.noBike.map(name).join(', '));
    for (const [id, pause] of Object.entries(outcome.breaks ?? {})) {
      add(card, 'small', name(id) + tr(' 휴식 ', ' break ') + pause.map(minute).join(' ~ '));
    }
    if (!b) return;
    const suffix = b.state.path.slice(event.fork);
    if (suffix.length) add(card, 'small', suffix.map(l => name(l.to) + ' ' + minute(l.time)).join(' → '));
    if (b.result === 'done') add(card, 'strong', tr('도착! 여유 ', 'Delivered! Spare time ') + minutes(b.slack), 'ok');
    if (b.result === 'late') add(card, 'strong', tr('지각 ', 'Late by ') + minutes(-b.slack), 'warn');
    if (b.result === 'missed') add(card, 'strong', tr('부탁을 놓쳤습니다.', 'Missed an errand.'), 'warn');
    if (b.result === 'lost') add(card, 'strong', tr('목적지를 지나쳤습니다.', 'Wrong destination.'), 'warn');
  });

  const tools = add(main, 'nav');
  action(tools, 'undoDesk', tr('실행 취소', 'Undo'), change(desk.undo), !view.canUndo);
  action(tools, 'redoDesk', tr('다시 실행', 'Redo'), change(desk.redo), !view.canRedo);
  if (split) action(tools, 'backDesk', letter(side) + tr(' 한 걸음 전', ' step back'),
    change(() => desk.back(side)), state.path.length === event.fork);
  if (view.high != null) {
    const score = add(main, 'article');
    add(score, 'strong', tr('두 경로 중 더 짧은 여유 시간', 'Smaller of the two time margins'));
    add(score, 'div', tr('내 최고 ', 'Personal best ') + minutes(view.high) +
      tr(' / 최대 ', ' / Possible ') + minutes(view.optimum));
    if (view.margin !== null) {
      add(score, 'strong', tr('두 경로 완성! 이번 기록 ', 'Both routes ready! This run ') + minutes(view.margin), 'ok')
        .dataset.key = 'bothReady';
      if (current + 1 < bulletins.length) action(score, 'nextDesk', tr('다음 소식', 'Next bulletin'), () => current++);
    }
    action(score, 'recallDesk', tr('최고 기록 보기', 'Recall best plan'), change(desk.recall), view.high === view.margin);
  }
  const decisions = view.margin === null ? null : [
    view.start.path.map(l => l.key),
    view.branches.map(b => b.state.path.slice(event.fork).map(l => l.key)),
  ];
  ui.finishPanel(ui, main, 'alerts', current, decisions);
  if (active?.result === 'done' && view.margin === null) {
    action(main, 'otherDesk', tr('다른 상황으로 이동', 'Plan the other outcome'),
      change(() => { session.side = 1 - side; })).className = 'go';
  } else if (view.margin === null) {
    const report = add(main, 'article');
    report.setAttribute('role', 'status');
    add(report, 'strong', (split ? letter(side) : tr('공통', 'Shared')) + ' / ' + name(state.at) + ' ' +
      minute(state.time) + ' / 🚲 ' + state.passes);
    action(report, 'deskTip', session.hint ? tr('힌트 닫기', 'Hide hint') : tr('길 묻기', 'Ask the way'),
      () => { session.hint = !session.hint; });
    if (session.hint) {
      const tip = desk.guide(side);
      if (tip?.undo) {
        const label = tip.side === null ? tr('공통 경로 수정 (A와 B 초기화)', 'Revise shared route (clear A and B)') :
          letter(side) + tr(' 경로 수정', ' revision');
        action(report, 'deskRepair', label + ' / −' + tip.undo, change(() => desk.back(tip.side, tip.undo)));
      } else if (tip?.leg) {
        add(report, 'div', describe(tip.leg), 'ok');
        if (tip.arrival != null) add(report, 'small', tr('예상 도착 ', 'Projected arrival ') + minute(tip.arrival));
      }
    }
    const choices = active?.choices ?? view.choices;
    for (const [i, talk] of talks.entries()) {
      const group = choices.filter(m => m.leg.talk === i);
      if (!group.length) continue;
      const card = add(main, 'article');
      add(card, 'strong', text(i === 2 ? favours[state.at] : talk.label) + ' +' + minutes(talk.minutes));
      if (group[0].leg.wait) add(card, 'small', tr('휴식 대기 ', 'Wait ') + minutes(group[0].leg.wait));
      const buttons = add(card, 'section');
      for (const { leg } of group) {
        action(buttons, 'deskMove' + leg.key, name(leg.to) + ' / ' + transport(leg) + ' ' + minute(leg.time),
          change(() => desk.move(split ? side : null, leg.key)));
      }
    }
  }
  add(main, 'small', tr('기록 옮기기로 공통 경로와 두 갈래의 진행 상황을 보관하세요.',
    'Use Transfer to keep your shared route and both branches.'));
}
