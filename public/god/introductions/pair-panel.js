import { duets } from './duets.js';
import { neighbours, favours } from './neighbours.js';
import { task, duetBook } from './rendezvous.js';
import { options, talks } from './encounter.js';
import { clockPanel } from './pair-clock.js';
import { drawRoute } from './atlas.js';

const shelf = new Map();
let current = 0;
function open(index) {
  if (!shelf.has(index)) shelf.set(index, {
    book: duetBook(duets[index]), side: 0, talk: 0, priority: 0,
    hint: undefined, clock: false, time: 0, wide: false,
  });
  return shelf.get(index);
}

export const pairPort = {
  read(i) {
    const item = shelf.get(i);
    if (!item) return null;
    const resume = item.book.save();
    if (resume[0].length === 1 && !resume[2].length) return null;
    return [resume, item.side, item.clock, item.time];
  },
  install(i, { book, side, clock, time }) {
    shelf.delete(i);
    Object.assign(open(i), { book, side, clock, time });
  },
};

export function visitPair(index) {
  if (Number.isInteger(index) && duets[index]) current = index;
}

export function pairPanel(ui) {
  const { main, tr, minute, add, action, select, signal } = ui;
  const item = open(current);
  const { book, side } = item;
  const stage = duets[current];
  const snapshot = book.snapshot();
  const { states, locks, outcomes, passes, medals, ok } = snapshot;
  const text = pair => tr(...pair);
  const name = i => tr(neighbours[i].displayName, neighbours[i].en);
  const mins = n => n + tr('분', ' min');
  const who = i => i === 0 ? 'A' : 'B';
  const ride = l => l.ride ? tr('자전거', 'Bike') : tr('도보', 'Walk');
  const tasks = i => stage.errands[i].map((id, j) =>
    (j < states[i].next ? '✓ ' : '○ ') + name(id) + ' ' + text(favours[id])).join(' / ');
  const arrival = i => who(i) + ' ' + text(stage.parcels[i]) + ' / ' +
    name(states[i].at) + ' ' + minute(states[i].time);
  function edit(fn) {
    return () => {
      if (!fn()) return;
      item.hint = undefined;
      item.talk = 0;
      const now = book.snapshot();
      item.time = now.time;
      if (now.outcomes[item.side] === 'done' && now.outcomes[1 - item.side] === 'open') {
        item.side = 1 - item.side;
      }
    };
  }
  const header = add(main, 'nav');
  let count = 0;
  const names = duets.map((d, i) => {
    const done = shelf.get(i)?.book.snapshot().medals.includes('meet');
    if (done) count++;
    return (done ? '✓ ' : '') + (i + 1) + '. ' + text(d.title);
  });
  select(header, 'duet', tr('두 사람의 약속', 'Rendezvous'), names, current, i => { current = i; });
  add(header, 'strong', count + ' / ' + duets.length);
  add(main, 'p', text(stage.story));
  const rules = add(main, 'details');
  add(rules, 'summary', tr('약속 규칙', 'Meeting rules'));
  add(rules, 'p', tr('두 사람은 서점에서 동시에 출발합니다. 중간 이웃은 한 사람에게만 길을 소개합니다. ○ 표시가 있는 부탁은 일손을 도와야 완료됩니다.',
    'Both leave the bookshop together. Each intermediate neighbour can help only one traveller. Help with every task marked ○.'));
  add(rules, 'p', tr('늦은 사람이 약속 시간 안에 도착하고 두 도착 시각의 차이가 허용치 이내여야 합니다. 고정한 경로는 길을 물어도 그대로 남습니다.',
    'The later arrival must be in the meeting window and the gap within the limit. Asking for directions preserves locked steps.'));
  for (const [id, pause] of Object.entries(stage.breaks || {})) {
    add(rules, 'small', name(id) + tr(' 휴식 ', ' break ') + minute(pause[0]) + ' ~ ' + minute(pause[1]));
  }
  if (stage.noBike) add(rules, 'small', tr('도보로만 도착 ', 'Walk in only ') + stage.noBike.map(name).join(', '));

  const report = add(main, 'article');
  report.setAttribute('role', 'status');
  add(report, 'strong', name(stage.target) + ' / ' + minute(stage.open) + ' ~ ' + minute(stage.close));
  add(report, 'div', tr('도착 차이 허용 ', 'Allowed gap ') + mins(stage.tolerance) +
    tr(' / 사용한 표 ', ' / Passes used ') + passes + ' / ' + stage.passes);
  for (const i of [0, 1]) {
    add(report, 'div', arrival(i), outcomes[i] === 'done' ? 'ok' : '');
    add(report, 'small', tasks(i));
  }
  if (snapshot.arrived) {
    add(report, 'strong', tr('실제 차이 ', 'Actual gap ') + mins(snapshot.gap), ok ? 'ok' : 'warn');
    if (snapshot.time < stage.open) add(report, 'p', tr('둘 다 너무 일찍 도착했습니다.', 'Both arrived before the window.'), 'warn');
    if (snapshot.gap > stage.tolerance) add(report, 'p', tr('먼저 온 사람이 더 기다릴 수 없습니다.', 'The first arrival cannot wait that long.'), 'warn');
  }
  if (ok) {
    add(report, 'p', tr('두 물건을 함께 전달했습니다!', 'Both parcels delivered together!'), 'ok');
    if (current + 1 < duets.length) action(report, 'nextPair', tr('다음 약속', 'Next rendezvous'), () => current++).className = 'go';
  }
  if (medals.length) {
    const labels = { meet: tr('전달 성공', 'Delivered'), sync: tr('동시 도착', 'In sync'), walk: tr('모두 도보', 'Both on foot') };
    add(report, 'small', tr('획득 기록 ', 'Earned ') + medals.map(m => labels[m]).join(' / '));
  }
  ui.finishPanel(ui, main, 'pair', current, ok ? states.map(s => s.path.map(l => l.key)) : null);
  const tools = add(main, 'nav');
  action(tools, 'undoPair', tr('되돌리기', 'Undo'), edit(book.undo), !snapshot.undo);
  action(tools, 'redoPair', tr('다시 실행', 'Redo'), edit(book.redo), !snapshot.redo);
  action(tools, 'resetPair', tr('새로 출발', 'Start over'), edit(book.reset), !states.some(s => s.path.length));
  action(tools, 'timePair', tr('시간 비교', 'Timeline'), () => { item.clock = !item.clock; })
    .setAttribute('aria-pressed', String(item.clock));
  if (item.clock) clockPanel({ ...ui, name, text, talks }, main, stage, states, item);

  const priorities = ['repair', 'sync', 'walk', 'passes'];
  function calculate() { item.hint = book.hint(priorities[item.priority]); }
  if (!ok) {
    action(tools, 'hintPair', item.hint === undefined ? tr('함께 길 묻기', 'Ask for directions') :
      tr('힌트 닫기', 'Hide directions'), () => {
      if (item.hint === undefined) calculate();
      else item.hint = undefined;
    });
    if (item.hint !== undefined) {
      const guide = add(main, 'article');
      select(guide, 'pairPriority', tr('두 길의 기준', 'Route preference'),
        [tr('가장 적게 되돌리기', 'Fewest steps back'), tr('도착 차이 최소', 'Closest arrivals'),
          tr('총 도보 최소', 'Least total walking'), tr('자전거 표 절약', 'Save passes')],
        item.priority, i => { item.priority = i; calculate(); });
      if (!item.hint) {
        add(guide, 'p', tr('고정한 경로로는 약속을 지킬 수 없습니다. 한쪽의 고정을 풀어 보세요.',
          'No meeting fits the locked steps. Release a lock and try again.'), 'warn');
      } else {
        const hint = item.hint;
        for (const i of [0, 1]) {
          const leg = hint.next[i];
          const label = leg ? text(talks[leg.talk].label) + ' → ' + name(leg.to) + ' / ' + ride(leg)
            : tr('도착 완료', 'Already there');
          add(guide, 'p', who(i) + ' / ' + label);
        }
        add(guide, 'small', tr('예상 만남 ', 'Meet at ') + minute(hint.time) +
          tr(' / 차이 ', ' / Gap ') + mins(hint.gap) + ' / 🚲 ' + hint.passes + ' / ' + hint.walk + ' m');
        if (hint.changes) {
          action(guide, 'fixPair', tr('다음 단계 수만큼 되돌리기 ', 'Undo these steps ') +
            'A ' + hint.changed[0] + ' / B ' + hint.changed[1], edit(hint.rewind));
        }
      }
    }
  }
  if (ok) {
    action(main, 'pairMap', item.wide ? tr('확대', 'Zoom in') : tr('마포구 보기', 'Mapo view'),
      () => { item.wide = !item.wide; });
    drawRoute(main, states[side], tr, signal, item.wide, states[1 - side]);
    add(main, 'small', tr('실선은 선택한 사람, 점선은 동행의 경로입니다.',
      'Solid lines show the selected traveller. Dashes show the partner.'));
  }
  const tabs = add(main, 'section');
  for (const i of [0, 1]) {
    action(tabs, 'runner' + i, who(i) + ' / ' + text(stage.parcels[i]) + (locks[i] ? ' 🔒' : ''),
      () => { item.side = i; item.talk = 0; }).setAttribute('aria-pressed', String(side === i));
  }
  const state = states[side];
  const log = add(main, 'article');
  add(log, 'strong', arrival(side));
  const lock = action(log, 'lockPair', locks[side] ? tr('경로 고정 해제', 'Unlock steps') :
    tr('현재까지 고정', 'Lock steps so far'), edit(() => book.lock(side)), !state.path.length);
  lock.setAttribute('aria-pressed', String(locks[side]));
  state.path.forEach((leg, i) => {
    const row = add(log, 'section');
    action(row, 'trimPair' + i, '↶ ' + name(leg.from), edit(() => book.trim(side, i)), locks[side]);
    add(row, 'small', text(talks[leg.talk].label) + ' / ' + ride(leg) + ' → ' + name(leg.to) + ' ' + minute(leg.time));
  });
  if (outcomes[side] !== 'open') {
    const messages = {
      missed: tr('중간 부탁을 놓쳤습니다.', 'Missed an errand.'),
      late: tr('약속이 끝났습니다.', 'The meeting window has closed.'),
      lost: tr('다른 장소에 도착했습니다.', 'Wrong destination.'),
      done: tr('약속 장소에 도착했습니다.', 'Reached the meeting point.'),
    };
    add(log, 'p', messages[outcomes[side]], outcomes[side] === 'done' ? 'ok' : 'warn');
    return;
  }
  if (locks[side]) {
    add(log, 'small', tr('경로를 더 입력하려면 고정을 푸세요.', 'Unlock to enter more steps.'));
    return;
  }
  const choices = options(task(stage, side), state);
  const conversation = add(main, 'section');
  talks.forEach((talk, i) => {
    const label = i === 2 ? text(favours[state.at]) : text(talk.label);
    action(conversation, 'pairTalk' + i, label + ' +' + mins(talk.minutes), () => { item.talk = i; })
      .setAttribute('aria-pressed', String(item.talk === i));
  });
  const destinations = new Set(choices.map(c => c.leg.to));
  for (const id of destinations) {
    const row = add(main, 'article');
    add(row, 'strong', name(id));
    if (id !== stage.target && states[1 - side].path.some(l => l.to === id)) {
      add(row, 'small', tr('동행에게 이미 소개했습니다.', 'Already helped your partner.'));
      continue;
    }
    const legs = choices.filter(c => c.leg.to === id && c.leg.talk === item.talk);
    if (!legs.length) {
      const min = choices.find(c => c.leg.to === id).leg.talk;
      add(row, 'small', tr('소개 조건 ', 'Requires ') + (min === 2 ? text(favours[state.at]) : text(talks[min].label)));
      continue;
    }
    if (legs[0].leg.wait) add(row, 'small', tr('휴식 대기 ', 'Wait for break ') + mins(legs[0].leg.wait));
    const buttons = add(row, 'section');
    for (const { leg } of legs) {
      const btn = action(buttons, 'pairVisit' + leg.key, ride(leg) + ' → ' + minute(leg.time),
        edit(() => book.advance(side, leg.key)), leg.ride && passes >= stage.passes);
      btn.setAttribute('aria-label', name(id) + ' ' + btn.textContent);
    }
  }
}
