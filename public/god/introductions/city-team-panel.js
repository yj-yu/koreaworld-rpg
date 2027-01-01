import { outingFinder, outingGuide, leaveOuting } from './city-outing-panel.js';
import { closeInvitations, invitationEntry, invitationPanel } from './city-invitation-panel.js';
import { contractSummary, contractPanel, createBoard } from './city-contract-panel.js';
import { ensureDay } from './city-day-panel.js';
import { formatClock } from './city-calendar.js';
import { meetMissions } from './city-meet.js';
import { teamBook, priorities } from './city-team-book.js';
import { drawMeetings } from './atlas.js';

const shelves = new Map();
let day = 0;
let side = 0;
let goal = 0;
let tip = null;
let missed = false;

export function teamLibrary(d) {
  return shelves.get(d);
}

export async function ensureTeams(graph, d, signal, report) {
  if (shelves.has(d)) return shelves.get(d);
  let last = performance.now();
  const pause = async (n, total) => {
    if (performance.now() - last < 10) return;
    report?.(n, total);
    await new Promise(resolve => setTimeout(resolve, 0));
    last = performance.now();
  };
  const source = await ensureDay(graph, d, { signal, pause: n => pause(n, graph.people.length) });
  const rows = await meetMissions(graph, source.rows, { signal, pause });
  signal.throwIfAborted();
  if (!shelves.has(d)) {
    const hosts = new Map();
    rows.forEach((pair, index) => {
      if (!hosts.has(pair.target)) hosts.set(pair.target, []);
      hosts.get(pair.target).push(index);
    });
    shelves.set(d, { rows, hosts, board: createBoard(rows), index: 0, books: new Map(), done: new Set() });
  }
  return shelves.get(d);
}

export function resumeTeam(d, index, active = null) {
  day = d;
  if (shelves.has(d)) {
    leaveOuting(shelves.get(d));
    const board = shelves.get(d).board;
    board.open = false;
    board.active = active;
  }
  if (index !== undefined) shelves.get(d).index = index;
  side = 0;
  tip = null;
  missed = false;
}

export function teamPanel(ui, graph, describe) {
  const { main, add, tr, select, signal } = ui;
  const header = add(main, 'nav');
  select(header, 'meetDay', tr('일과', 'Schedule'), [tr('평일', 'Weekday'), tr('휴일', 'Day off')], day,
    d => resumeTeam(d));
  if (shelves.has(day)) return render(ui, graph, describe, header);
  const note = add(main, 'p', tr('공동 약속 찾는 중', 'Finding shared appointments'));
  note.setAttribute('role', 'status');
  ensureTeams(graph, day, signal, (n, total) => {
    note.textContent = tr('일과와 합류 경로 확인 중 ', 'Checking routines and routes ') + n + ' / ' + total;
  }).then(() => {
    if (signal.aborted) return;
    note.remove();
    render(ui, graph, describe, header);
  }).catch(error => {
    if (!signal.aborted) throw error;
  });
}

function render(ui, graph, describe, header) {
  const { main, add, tr, select, action, signal } = ui;
  const shelf = shelves.get(day);
  const { rows, index, books, done, hosts } = shelf;
  add(header, 'strong', done.size + ' / ' + rows.length);
  if (!rows.length) return add(main, 'p', tr('함께 만날 수 있는 약속이 없습니다.', 'No shared appointment is available.'));
  const { board } = shelf;
  const resume = (i, active) => resumeTeam(day, i, active);
  action(header, 'meetBoard', board.open ? tr('현재 약속으로', 'Current meetup') : tr('약속 찾기', 'Find a meetup'),
    () => { board.open = !board.open; tip = null; });
  if (board.open) return contractPanel(ui, shelf, describe, resume);
  if (outingFinder(ui, graph, shelf, describe, header, (i, active) => {
    closeInvitations(books.get(i));
    resume(i, active);
  })) return;
  const limits = board.active?.limits;
  const pair = rows[index];
  const targets = [...hosts.keys()];
  const group = hosts.get(pair.target);
  const pos = group.indexOf(index);
  const first = pos - pos % 16;
  const picker = add(main, 'nav');
  select(picker, 'meetHost', tr('만날 시민', 'Host'), targets.map(id =>
    describe(id) + ' (' + hosts.get(id).length + ')'), targets.indexOf(pair.target),
    i => resumeTeam(day, hosts.get(targets[i])[0]));
  const title = i => (done.has(i) ? '✓ ' : '') + (i + 1) + '. ' +
    rows[i].missions.map(m => '#' + (m.start + 1) + ' (' + m.length + ')').join(' + ');
  select(picker, 'meetSelect', tr('출발 시민과 소개 횟수', 'Starts and introduction counts'),
    group.slice(first, first + 16).map(title), pos - first, i => resumeTeam(day, group[first + i]));
  action(picker, 'meetPrev', tr('앞 목록', 'Previous group'), () => resumeTeam(day, group[first - 16]), !first);
  action(picker, 'meetMore', tr('다음 목록', 'Next group'), () => resumeTeam(day, group[first + 16]), first + 16 >= group.length);
  if (!books.has(index)) books.set(index, teamBook(graph, pair));
  const book = books.get(index);
  const view = book.snapshot();
  if (invitationEntry(ui, book, view.score)) {
    tip = null;
    return invitationPanel(ui, book, describe, pair.target, shelf);
  }
  outingGuide(ui, shelf, book, view, side, describe, (i, move) => {
    if (move) play(i, move);
    else { side = i; tip = null; }
  });
  contractSummary(ui, main, shelf, view, resume);
  const team = i => (i ? 'B' : 'A') + tr('팀', ' team');
  const goals = [tr('일찍 끝내기', 'Finish early'), tr('도착 차이 줄이기', 'Arrive together'), tr('적게 걷기', 'Walk less')];
  const summary = s => formatClock(s.begin) + ' → ' + formatClock(s.end) +
    tr(' / 도착 차이 ', ' / Arrival gap ') + s.gap + tr('분', ' min') +
    tr(' / 승차권 ', ' / Tickets ') + s.used + ' / ' + s.walk + ' m';
  const panel = add(main, 'article');
  panel.setAttribute('role', 'status');
  add(panel, 'strong', tr('합류 장소의 시민 ', 'Meet with ') + describe(pair.target));
  add(panel, 'p', tr('두 팀은 다른 시민을 거쳐 같은 휴식 시간에 만나야 합니다. 먼저 온 팀은 기다립니다. 승차권은 함께 씁니다.',
    'Use separate contacts and meet during the same break. The first team waits. Both teams share tickets.'));
  add(panel, 'strong', tr('남은 승차권 ', 'Tickets left ') + view.left + ' / ' + pair.budget);
  for (const [i, state] of view.states.entries()) {
    const mission = pair.missions[i];
    const text = team(i) + ' ' + state.log.length + ' / ' + (mission.length + 1) + ' / ';
    add(panel, 'div', text + (state.at === null ? describe(mission.start) :
      state.at === pair.target ? tr('도착 ', 'Arrived ') + formatClock(state.log.at(-1).arrive) :
        describe(state.at) + ' ' + formatClock(state.time)));
  }
  const edit = add(main, 'nav');
  const seek = n => () => {
    tip = null;
    if (n < view.cursor) side = view.events[n][0];
    book.seek(n);
  };
  action(edit, 'meetBack', tr('한 수 취소', 'Undo'), seek(view.cursor - 1), !view.cursor);
  action(edit, 'meetRedo', tr('다시 진행', 'Redo'), seek(view.cursor + 1), !view.redo);
  action(edit, 'meetReset', tr('처음으로', 'Rewind'), seek(0), !view.cursor);
  function play(i, move) {
    if (book.move(i, move.key, limits && Object.values(limits).some(v => v != null) ? limits : null)) {
      const next = book.snapshot();
      if (next.score) done.add(index);
      side = next.states[1 - i].at === pair.target ? i : 1 - i;
    }
    tip = null;
  }
  const method = m => m.kind === 'start' ? tr('첫 만남', 'Start') : m.ride ? tr('승차', 'Ride') : tr('도보', 'Walk');
  const label = m => method(m) + ' / ' + describe(m.to) + ' / ' + formatClock(m.kind === 'start' ? m.begin : m.arrive) +
    tr(' 도착, 휴식 ', ' arrival, break ') + formatClock(m.window.start) + ' → ' + formatClock(m.window.end);
  if (view.score) {
    const result = add(main, 'article');
    add(result, 'strong', tr('두 팀이 만났습니다!', 'Both teams met!'), 'ok').dataset.key = 'meetDone';
    add(result, 'div', summary(view.score));
    add(result, 'small', view.score.waiting.map((n, i) => team(i) + tr(' 대기 ', ' wait ') + n + tr('분', ' min')).join(' / '));
    if (!board.active) action(result, 'meetNext', tr('다음 합류', 'Next meetup'), () => {
      let next = (index + 1) % rows.length;
      while (done.has(next) && next !== index) next = (next + 1) % rows.length;
      resumeTeam(day, next === index ? (index + 1) % rows.length : next);
    }, rows.length === 1);
    const points = view.states.map(s => s.log.map(m => m.window.place));
    add(result, 'small', team(side) + tr(' 경로와 다른 팀의 경로 비교', ' route over the other team’s route'));
    action(result, 'meetLayer', tr('앞에 표시할 팀 바꾸기', 'Swap map layers'), () => { side = 1 - side; });
    drawMeetings(result, points[side], tr, signal, null, false, view.states[side].log.slice(1), points[1 - side]);
  } else {
    const choices = add(main, 'nav');
    for (const i of [0, 1]) {
      action(choices, 'meetTeam' + i, team(i), () => { side = i; tip = null; })
        .setAttribute('aria-pressed', String(side === i));
    }
    select(choices, 'meetGoal', tr('힌트 목표', 'Hint priority'), goals, goal, n => { goal = n; tip = null; });
    action(choices, 'meetHint', tr('힌트', 'Hint'), () => { tip = book.hint(priorities[goal], side, limits); });
    if (tip) {
      const advice = add(main, 'article');
      add(advice, 'strong', team(tip.side) + ' / ' + label(tip.move));
      add(advice, 'small', tr('취소할 수 ', 'Steps to undo ') + tip.rewind + ' / ' + summary(tip.score));
      action(advice, 'meetFollow', tr('힌트대로 진행', 'Follow hint'), () => {
        book.seek(view.cursor - tip.rewind);
        play(tip.side, tip.move);
      });
    }
    const reasons = {
      busy: tr('다른 팀의 시민', 'Other team’s contact'), late: tr('시간 부족', 'Too late'),
      fare: tr('승차권 부족', 'No tickets left'), closed: tr('함께 대화할 시간 부족', 'No joint time slot'),
    };
    const options = view.choices[side];
    if (!options.some(o => !o.reason)) add(main, 'p', view.states[side].at === pair.target ?
      tr('도착했습니다. 다른 팀을 선택하세요.', 'Arrived. Choose the other team.') :
      tr('진행할 수 없습니다. 힌트로 돌아갈 지점을 찾으세요.', 'No moves left. Use a hint to find a way back.'));
    if (options.some(o => o.reason)) action(main, 'meetMissed', missed ?
      tr('불가능한 약속 숨기기', 'Hide unavailable') : tr('불가능한 약속 보기', 'Show unavailable'), () => { missed = !missed; });
    for (const [i, { move, reason }] of options.entries()) {
      if (reason && !missed) continue;
      const line = add(main, 'article');
      add(line, 'div', label(move));
      if (reason) add(line, 'small', reasons[reason]);
      else action(line, 'meetMove' + i, move.to === pair.target ? tr('합류 지점으로', 'Go to meetup') :
        tr('대화 종료 ', 'Finish at ') + formatClock(move.end), () => play(side, move));
    }
  }
  for (const [i, [who]] of view.events.entries()) {
    const step = view.events.slice(0, i).filter(([n]) => n === who).length;
    const move = view.states[who].log[step];
    action(main, 'meetStep' + i, (i + 1) + '. ' + team(who) + ' / ' + label(move), seek(i));
  }
  if (view.contract) {
    action(main, 'meetContractRecord', tr('최근 조건 달성 ', 'Last qualifying route ') + summary(view.contract), () => {
      tip = null;
      book.recall('contract');
    });
  }
  for (const record of view.records) {
    action(main, 'meetRecord' + record.goal, goals[priorities.indexOf(record.goal)] + ' / ' + summary(record), () => {
      tip = null;
      book.recall(record.goal);
    });
  }
}
