import { weekMode, closeWeek, weekToggle, weekPanel, budgetBar } from './city-week-panel.js';
import { dayBook, dayMissions, formatClock, tickets } from './city-calendar.js';
import { drawMeetings } from './atlas.js';

const catalogues = new Map();
let day = 0;
let priority = 0;
let showTip = false;
let missed = false;
const goals = ['time', 'tickets', 'walk'];

export function dayLibrary(d) {
  return catalogues.get(d);
}

export async function ensureDay(graph, d, options) {
  if (!catalogues.has(d)) {
    const rows = await dayMissions(graph, d, options);
    options.signal?.throwIfAborted();
    if (!catalogues.has(d)) catalogues.set(d, { rows, index: 0, books: new Map(), done: new Set() });
  }
  return catalogues.get(d);
}

export function resumeDay(d, index) {
  closeWeek();
  day = d;
  catalogues.get(d).index = index;
  showTip = missed = false;
  priority = 0;
}

export function dayPanel(ui, graph, describe) {
  const { main, add, select, tr, signal, action } = ui;
  const header = add(main, 'nav');
  weekToggle(ui, header);
  if (!weekMode()) select(header, 'dayKind', tr('일과', 'Schedule'), [tr('평일', 'Weekday'), tr('휴일', 'Day off')], day, n => {
    closeWeek();
    day = n;
    showTip = false;
    missed = false;
  });
  function render() {
    if (weekMode()) {
      return weekPanel(ui, graph, catalogues, describe, (d, index) => {
        day = d;
        catalogues.get(d).index = index;
        showTip = false;
        priority = 0;
        missed = false;
      });
    }
    const library = catalogues.get(day);
    const { rows, done, books } = library;
    add(header, 'strong', done.size + ' / ' + rows.length);
    if (!rows.length) {
      add(main, 'p', tr('이 일과에는 가능한 소개가 없습니다.', 'No introductions fit this schedule.'));
      return;
    }
    const counts = [3, 4, 5, 6].map(n => rows.filter(r => r.length === n).length);
    const sizes = [3, 4, 5, 6].filter(n => counts[n - 3]);
    function jump(n) {
      closeWeek();
      library.index = n;
      showTip = false;
      missed = false;
    }
    const index = library.index;
    const mission = rows[index];
    const first = rows.findIndex(r => r.length === mission.length);
    const count = counts[mission.length - 3];
    const offset = first + Math.floor((index - first) / 16) * 16;
    select(header, 'dayLength', tr('소개 횟수', 'Introductions'),
      sizes.map(n => n + tr('다리', ' steps') + ' (' + counts[n - 3] + ')'),
      sizes.indexOf(mission.length), n => jump(rows.findIndex(r => r.length === sizes[n])));
    const picker = add(main, 'nav');
    const slice = rows.slice(offset, Math.min(offset + 16, first + count));
    select(picker, 'dayTarget', tr('오늘의 약속', 'Today’s appointment'), slice.map((m, i) =>
      (done.has(offset + i) ? '✓ ' : '') + (offset + i + 1) + '. ' + describe(m.target)),
      index - offset, i => jump(offset + i));
    action(picker, 'dayEarlier', tr('앞 목록', 'Previous group'), () => jump(offset - 16), offset === first);
    action(picker, 'dayLater', tr('다음 목록', 'Next group'), () => jump(offset + 16), offset + 16 >= first + count);
    if (!books.has(index)) books.set(index, dayBook(graph, mission));
    const book = books.get(index);
    const view = book.snapshot();
    const { state } = view;
    const steps = state.log.length;
    const mins = m => m + tr('분', ' min');
    const cost = (time, left, walk) => formatClock(time) + ' / ' + tr('승차권 ', 'Tickets ') +
      (tickets - left) + ' / ' + walk + ' m';
    const activity = {
      cafe_break: tr('카페 휴식', 'Café break'), social_chat: tr('이야기 나누기', 'Social visit'),
      park_leisure: tr('공원 산책', 'Park visit'), lunch_local: tr('점심', 'Lunch'),
    };
    const how = move => move.kind === 'start' ? tr('첫 약속', 'First meeting') :
      move.ride ? tr('대중교통', 'Transit') : tr('도보', 'Walk');
    const summary = move => how(move) + ' / ' + formatClock(move.begin) + ' → ' + formatClock(move.end);
    const after = fn => () => {
      showTip = false;
      fn();
      if (book.snapshot().done) done.add(index);
    };
    const goalNames = [tr('일찍 도착', 'Finish early'), tr('표 아끼기', 'Save tickets'), tr('적게 걷기', 'Walk less')];
    const report = add(main, 'article');
    report.setAttribute('role', 'status');
    add(report, 'strong', describe(mission.start) + ' → ' + describe(mission.target));
    add(report, 'div', tr('만남 ', 'Meetings ') + steps + ' / ' + (mission.length + 1) +
      tr('  남은 승차권 ', '  Tickets left ') + state.left);
    if (steps) {
      add(report, 'div', formatClock(state.time) + ' / ' + describe(state.at));
      add(report, 'small', tr('걸은 거리 ', 'Walked ') + state.walk + ' m / ' +
        tr('약속 사이 대기 ', 'Wait between visits ') + mins(state.wait));
    }
    const limit = budgetBar(ui, report, day, index);
    const help = add(main, 'details');
    add(help, 'summary', tr('약속 규칙과 이동 시간', 'Meeting and travel rules'));
    add(help, 'p', tr('첫 만남 장소에서 시작합니다. 소개받은 사람이 쉬는 동안 대화를 마치세요. 만남은 기본 5분에 소개 시간 1분, 3분 또는 6분이 더해집니다.',
      'Start at the first meeting. Finish each conversation during a public break. Allow five minutes plus one, three or six for an introduction.'));
    add(help, 'p', tr('직선거리 기준 분당 도보 70m, 대중교통 360m와 환승 대기 9분을 가정합니다. 도보보다 빠를 때만 승차권을 쓸 수 있습니다. 게임용 추정치입니다.',
      'Game estimates use straight-line distance at 70 m/min on foot or 360 m/min plus nine minutes by transit. Tickets are available only when faster.'));
    const controls = add(main, 'nav');
    action(controls, 'dayBack', tr('한 약속 전', 'Back'), after(() => book.seek(steps - 1)), !steps);
    action(controls, 'dayRedo', tr('다시 진행', 'Redo'), after(() => book.seek(steps + 1)), !view.redo);
    action(controls, 'dayReset', tr('처음부터', 'Restart'), after(() => book.seek(0)), !steps);
    if (view.done) {
      add(report, 'strong', tr('모든 약속을 지켰습니다!', 'All appointments kept!'), 'ok').dataset.key = 'dayDone';
      add(report, 'small', tr('가장 이른 완료 ', 'Earliest finish ') + formatClock(mission.finish));
      drawMeetings(main, state.log.map(m => m.window.place), tr, signal, null, false, state.log.slice(1));
      add(main, 'small', tr('초록은 도보, 노랑은 대중교통입니다. 선은 공개 만남 장소를 잇습니다.',
        'Green for walking, gold for transit. Lines connect public meeting places.'));
      action(main, 'dayNext', tr('다음 약속', 'Next appointment'), () => {
        const n = rows.findIndex((_, i) => i > index && !done.has(i));
        jump(n < 0 ? rows.findIndex((_, i) => !done.has(i)) : n);
      }, done.size === rows.length).className = 'go';
    } else {
      action(controls, 'dayHint', tr('시간표 힌트', 'Schedule hint'), () => { showTip = !showTip; });
      if (showTip) {
        const tips = add(main, 'article');
        select(tips, 'dayGoal', tr('목표', 'Preference'), goalNames, priority, n => { priority = n; });
        const tip = book.hint(goals[priority], limit);
        if (tip?.rewind) {
          action(tips, 'dayRepair', tr('돌아갈 약속 수 ', 'Meetings to undo ') + tip.rewind,
            after(() => book.seek(steps - tip.rewind)));
        } else if (tip?.leg) {
          add(tips, 'p', describe(tip.leg.to) + ' / ' + summary(tip.leg));
          add(tips, 'small', tr('예상 기록 ', 'Projected result ') + cost(tip.finish, tip.left, tip.walk));
          action(tips, 'dayFollow', tr('이 약속 선택', 'Choose this appointment'), after(() => book.move(tip.leg.key)));
        }
      }
      const late = view.choices.filter(m => m.late);
      if (!view.choices.length || late.length === view.choices.length) {
        add(main, 'p', tr('이대로는 연결되지 않습니다. 앞선 약속을 바꿔 보세요.',
          'No onward meeting fits. Revise an earlier appointment.'), 'warn');
      }
      if (late.length) action(main, 'dayMissed', (missed ? tr('놓친 약속 닫기', 'Hide missed visits') :
        tr('놓친 약속 보기', 'Show missed visits')) + ' (' + late.length + ')', () => { missed = !missed; });
      for (const m of view.choices) {
        if (!missed && m.late) continue;
        const card = add(main, 'article');
        add(card, 'strong', describe(m.to) + ' / ' + activity[m.window.activity]);
        add(card, 'small', tr('가능 시간 ', 'Available ') + formatClock(m.window.start) + ' ~ ' + formatClock(m.window.end));
        if (steps) add(card, 'small', tr('이동 ', 'Travel ') + mins(m.trip.minutes) + tr(' / 대기 ', ' / Wait ') + mins(m.wait));
        if (m.late) add(card, 'div', how(m) + ' / ' + mins(m.late) + tr(' 초과', ' too late'), 'warn');
        else action(card, 'dayVisit' + m.key, summary(m), after(() => book.move(m.key)));
      }
    }
    if (view.records.length) {
      const records = add(main, 'article');
      add(records, 'strong', tr('내 최고 기록', 'Personal records'));
      for (const record of view.records) {
        action(records, 'dayRecord' + record.goal, goalNames[goals.indexOf(record.goal)] + ' / ' +
          cost(record.finish, record.left, record.walk), after(() => book.recall(record.goal)));
      }
    }
    for (const [i, m] of state.log.entries()) {
      const row = add(main, 'section');
      action(row, 'dayStep' + i, (i + 1) + '. ' + describe(m.to), after(() => book.seek(i)));
      add(row, 'small', summary(m) + ' / ' + activity[m.window.activity]);
    }
    add(main, 'small', tr('시민 약속 기록은 이 탭에서만 유지됩니다.', 'City appointments last for this tab.'));
  }
  const missing = (weekMode() ? [0, 1] : [day]).filter(d => !catalogues.has(d));
  if (!missing.length) return render();
  const note = add(main, 'p', tr('시민 일과 확인 중', 'Reading routines'));
  note.setAttribute('role', 'status');
  async function load() {
    for (const requested of missing) {
      await ensureDay(graph, requested, { signal, pause: n => {
        note.textContent = tr('시민 일과 확인 중 ', 'Reading routines ') + n + ' / ' + graph.people.length;
        return new Promise(resolve => setTimeout(resolve, 0));
      } });
      if (signal.aborted) return;
    }
    note.remove();
    render();
  }
  load().catch(error => {
    if (!signal.aborted) throw error;
  });
}
