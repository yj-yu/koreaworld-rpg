import { outages, readRepair, repairLimit } from './tour-diversion.js';
import { dates } from './tour-dates.js';
import { cast } from './tour-booking.js';
import { transferControls } from './transfer-controls.js';
import { show } from './band-show.js';
import { timeline } from './tour-strip.js';
import { assess } from './tour-coach.js';
import { circuitNetwork, stops, loadIn, returnBy } from './tour-circuit.js';
import { series, seriesDesk, concertRun, compareSeries, readSeries, seriesLimit } from './tour-series.js';

const sessions = new Map();
export function circuitPanel(root, ui, db, helpers, leave) {
  const { add, tr, signal } = ui;
  const { button, select, city, money, time, heading, name } = helpers;
  const tools = transferControls(add, 'SET1');
  const key = db.sample + '/' + db.hash;
  if (!sessions.has(key)) sessions.set(key, {
    network: circuitNetwork(db), desks: new Map(), best: new Map(), repaired: new Map(), runs: new Map(), index: 0,
  });
  const state = sessions.get(key);
  let desk, job;
  const title = i => tr(...series[i].title);
  const min = n => n + tr('분', ' min');
  const label = i => city(dates[i].venue) + ' / ' + name(i);
  const cost = p => money(p.cost) + ' / ' + min(p.minutes);
  const path = p => [city(job.base), ...p.rows.map(r => city(r.link.to))].join(' → ');
  const day = i => tr((i + 1) + '일차', 'Day ' + (i + 1));
  const grade = run => run.total.points + '/' + (series[run.index].slots * 32) +
    tr(' / 누적 관객 ', ' / Audience ') + run.total.listeners;
  const errors = {
    required: tr('필수 공연을 넣을 자리가 부족합니다.', 'Leave room for required shows.'),
    ensemble: tr('출연진 왕복표가 지연 조건을 충족하지 못합니다.', 'The local ensemble cannot meet the delay buffer.'),
    coach: tr('장비가 설치 시간까지 도착하지 못합니다.', 'The kit cannot arrive before setup.'),
    return: tr('다음 날 장비를 기지로 돌려보낼 수 없습니다.', 'The kit cannot return to base the next day.'),
    limits: tr('예산과 시간을 동시에 맞출 수 없습니다.', 'No route fits both limits.'),
  };
  function enter(i) {
    state.index = i;
    if (!state.desks.has(i)) state.desks.set(i, seriesDesk(state.network, i));
    desk = state.desks.get(i);
    job = desk.job;
  }

  function board() {
    heading(tr('순회 녹음', 'Recording tour'));
    button(root, 'SeriesExit', tr('배차표로', 'Booking desk'), leave);
    select(root, 'SeriesCase', tr('녹음 의뢰', 'Recording contract'),
      series.map((c, i) => [i, (state.best.has(i) ? '✓ ' : '') + title(i)]), desk.index,
      value => { enter(Number(value)); board(); });
    button(root, 'SeriesRecords', tr('녹음 보관함', 'Recordings'), archive);
    const current = state.runs.get(desk.index);
    if (current) button(root, 'SeriesContinue', tr('진행 중 ', 'Resume ') + current.shows.length + '/' + job.slots,
      () => itinerary(current));
    add(root, 'p', tr('기지 ', 'Base ') + city(job.base) + ' / ' + job.slots + tr('회 공연', ' shows') +
      ' / ' + money(job.budget) + ' / ' + min(job.limit) + tr(' / 지연 여유 ', ' / Cushion ') + min(job.cushion));
    const guide = add(root, 'details');
    add(guide, 'summary', tr('장비 운송 규칙', 'How to move the kit'));
    add(guide, 'p', tr('매일 한 무대씩 녹음합니다. 현지 악단은 당일 왕복하고 장비 담당자는 공연장에서 숙박합니다. 첫날은 기지에서 출발합니다.',
      'Record one show a day. Local musicians go home each night. The technician starts at base and stays overnight at each venue.'));
    add(guide, 'p', tr('장비 담당자는 아침 6시부터 한 번까지 환승해 공연 1시간 전에 도착해야 합니다. 마지막 공연 다음 날 18시까지 기지로 돌아오세요.',
      'Leave from 06:00 with at most one transfer. Arrive an hour before curtain and return to base by 18:00 the day after the final show.'));
    add(guide, 'p', tr('예산에는 출연진과 장비 운임이 모두 포함됩니다. 시간 제한은 장비의 첫 탑승부터 하차까지 환승 대기를 더해 계산합니다.',
      'Fares include musicians and kit. The time limit covers the technician from first departure to final arrival each travel day, including connections.'));
    add(guide, 'p', db.sample + tr(' 표본을 매일 반복하는 가상 일정입니다. 일반 공연 표와 기록은 별도입니다.',
      ' sample repeated daily. This fictional tour has separate tickets and records.'));
    const picks = desk.order;
    const report = desk.inspect();
    const summary = add(root, 'strong', picks.length + '/' + job.slots + ' / ' +
      (report.error ? errors[report.error] + (report.i === undefined ? '' : ' ' + label(report.i)) : cost(report.cheapest)),
      report.error ? 'warn' : 'ok');
    summary.dataset.key = 'seriesStatus';
    const controls = add(root, 'nav');
    const edit = fn => { fn(); board(); };
    button(controls, 'SeriesUndo', tr('되돌리기', 'Undo'), () => edit(desk.undo), !desk.canUndo);
    button(controls, 'SeriesRedo', tr('다시 실행', 'Redo'), () => edit(desk.redo), !desk.canRedo);
    button(controls, 'SeriesClear', tr('비우기', 'Clear'), () => edit(() => desk.set([])), !picks.length);
    button(controls, 'SeriesFill', tr('이 순서로 완성', 'Finish this order'), () => suggest(false), !!report.error);
    button(controls, 'SeriesSolve', tr('전체 추천', 'Plan from scratch'), () => suggest(true));
    if (picks.length === job.slots && !report.error) {
      button(root, 'SeriesReview', tr('운송표 비교', 'Compare tickets'), () => compare(report.feasible));
    }
    if (report.error === 'limits') alternatives(root, report.frontier);
    for (const [n, i] of picks.entries()) {
      const row = add(root, 'article');
      add(row, 'strong', day(n) + ' / ' + label(i));
      button(row, 'SeriesUp' + n, tr('앞으로', 'Earlier'), () => edit(() => desk.move(n, -1)), n === 0);
      button(row, 'SeriesDown' + n, tr('뒤로', 'Later'), () => edit(() => desk.move(n, 1)), n === picks.length - 1);
      button(row, 'SeriesDrop' + n, tr('제외', 'Remove'), () => edit(() => desk.drop(n)));
    }
    for (const i of job.allowed) {
      if (picks.includes(i)) continue;
      button(root, 'SeriesAdd' + i, (job.required.includes(i) ? tr('필수 / ', 'Required / ') : '') +
        time(dates[i].curtain) + ' ' + label(i), () => edit(() => desk.add(i)), picks.length >= job.slots);
    }
  }

  function alternatives(parent, frontier) {
    if (!frontier.length) return;
    add(parent, 'p', tr('최저 비용과 최단 시간', 'Lowest fare and shortest time'));
    for (const option of new Set([frontier[0], frontier.at(-1)])) {
      add(parent, 'p', cost(option) + tr(' / 초과 ', ' / Over by ') +
        money(Math.max(0, option.cost - job.budget)) + ' / ' + min(Math.max(0, option.minutes - job.limit)));
    }
  }
  async function suggest(reset) {
    heading(title(desk.index));
    button(root, 'SeriesCancel', tr('계산 취소', 'Cancel search'), board);
    const note = add(root, 'p', tr('공연 순서 비교 중', 'Comparing orders'));
    const live = () => !signal.aborted && note.isConnected;
    const result = await desk.suggest(reset, live, n => { note.textContent = day(n) + ' / ' + job.slots; });
    if (!live()) return;
    if (result?.feasible.length) compare(result.feasible);
    else {
      note.textContent = tr('이 순서로 완주할 수 없습니다. 앞 공연을 바꿔 보세요.', 'No complete tour. Change an earlier booking.');
      alternatives(root, result?.frontier || []);
      button(root, 'SeriesRetry', tr('전체 추천', 'Plan from scratch'), () => suggest(true));
    }
  }
  function compare(plans) {
    heading(title(desk.index));
    button(root, 'SeriesBack', tr('일정으로', 'Edit route'), board);
    add(root, 'p', tr('비용이 낮은 순서입니다. 아래로 갈수록 이동 시간이 짧아집니다.',
      'Lowest cost first. Travel time decreases down the list.'));
    for (const [n, plan] of plans.entries()) {
      const row = add(root, 'article');
      add(row, 'strong', cost(plan));
      add(row, 'p', path(plan));
      add(row, 'small', tr('장비 ', 'Kit ') + money(plan.fares) + tr(' / 악단 ', ' / Bands ') +
        money(plan.cost - plan.fares) + tr(' / 지연 여유 ', ' / Cushion ') + min(plan.margin));
      button(row, 'SeriesOrder' + n, tr('편집기에 넣기', 'Use this order'), () => { desk.set(stops(plan)); board(); });
      button(row, 'SeriesView' + n, tr('날짜별 보기', 'Day by day'), () => itinerary(concertRun(db, desk.index, plan), plans));
    }
  }

  function parseCode(input) {
    if (input.length > repairLimit) return null;
    return input.trim().startsWith('FIX1') ? readRepair(db, state.network, input)
      : input.length <= seriesLimit && readSeries(db, state.network, input);
  }

  async function listen(run) {
    heading(title(run.index));
    const note = add(root, 'p', tr('무대를 불러오는 중', 'Loading shows'));
    try {
      const { albumPanel } = await import('./tour-album-panel.js');
      if (signal.aborted || !note.isConnected) return;
      const others = [...state.best.values(), ...state.repaired.values(), ...state.runs.values()]
        .filter(r => r.shows.length && r.code !== run.code);
      albumPanel(root, ui, { ...helpers, title, label, day, parseCode }, run, others, () => itinerary(run));
    } catch {
      if (signal.aborted) return;
      heading(tr('녹음을 열 수 없습니다.', 'Recording unavailable.'));
      button(root, 'SeriesBack', tr('순회표로', 'Itinerary'), () => itinerary(run));
    }
  }

  async function reroute(run) {
    heading(title(run.index));
    const note = add(root, 'p', tr('운송편 확인 중', 'Checking kit transfers'));
    try {
      const { diversionPanel } = await import('./tour-diversion-panel.js');
      if (signal.aborted || !note.isConnected) return;
      diversionPanel(root, ui, db, { ...helpers, day, label, min, path, cost, alternatives },
        state.network, run, next => itinerary(next || run));
    } catch {
      if (signal.aborted) return;
      heading(tr('운송표를 열 수 없습니다.', 'Transport desk unavailable.'));
      button(root, 'SeriesBack', tr('순회표로', 'Itinerary'), () => itinerary(run));
    }
  }
  function itinerary(run, plans = null, guest = run.imported) {
    heading(title(run.index));
    button(root, 'SeriesHome', tr('일정으로', 'Edit route'), board);
    if (plans) button(root, 'SeriesCompare', tr('비교로', 'Compare'), () => compare(plans));
    const top = add(root, 'strong', run.shows.length + '/' + job.slots + ' / ' + grade(run));
    top.dataset.key = 'seriesProgress';
    add(root, 'p', path(run.plan) + ' / ' + cost(run.plan));
    if (run.shows.length) {
      button(root, 'SeriesListen', tr('녹음 듣기와 비교', 'Listen and compare'), () => listen(run));
    }
    if (run.repair) {
      const fix = run.repair;
      add(root, 'p', day(fix.day) + tr(' / 장비 운송 복구 / 변경 공연 ', ' / Kit rerouted / Changed shows ') + fix.changed, 'ok');
    } else if (outages(run).length) {
      button(root, 'SeriesFix', tr('장비 운송 차질 훈련', 'Kit disruption drill'), () => reroute(run));
    }
    if (!run.complete) {
      const old = state.runs.get(run.index);
      const replace = old && old !== run;
      if (replace) add(root, 'p', tr('시작하면 이 의뢰의 진행 중인 녹음이 교체됩니다.', 'Starting replaces your current recording for this contract.'), 'warn');
      button(root, 'SeriesPlay', (replace ? tr('교체 후 시작 ', 'Replace and play ') : tr('녹음 시작 ', 'Record ')) +
        name(run.day.index), () => {
        state.runs.set(run.index, run);
        perform(run);
      });
    } else {
      add(root, 'p', tr('전곡 녹음 완료 / 만점 공연 ', 'Album complete / Perfect shows ') + run.total.perfect, 'ok');
      if (!run.repair) button(root, 'SeriesRepeat', tr('같은 순서로 다시', 'Try this order'), () => itinerary(concertRun(db, run.index, run.plan)));
    }
    const best = (run.repair ? state.repaired : state.best).get(run.index);
    if (best) add(root, 'p', tr('내 최고 기록 ', 'Personal best ') + grade(best));
    if (guest) add(root, 'small', tr('불러온 기록은 개인 최고 기록에 등록되지 않습니다.', 'Imported results do not count as personal bests.'));
    const field = tools.area(root, 'seriesOut', tr('녹음 코드', 'Recording code'));
    field.readOnly = true;
    field.value = run.code;
    button(root, 'SeriesCopy', tr('코드 선택', 'Select code'), () => { field.focus(); field.select(); });
    add(root, 'small', tr('새로고침 전 이 코드를 보관하세요. 일반 원정 백업에는 포함되지 않습니다.',
      'Keep this code before reloading. The regular tour backup excludes recordings.'));
    for (const [n, row] of run.plan.rows.entries()) {
      const block = add(root, 'details');
      block.open = n === run.shows.length;
      const gig = run.shows[n];
      add(block, 'summary', day(n) + ' / ' + (row.team ? label(row.index) : tr('장비 반납', 'Return kit')) +
        (gig ? ' / ' + gig.stats.points + '/32' : ''));
      const end = row.team ? dates[row.index].curtain - loadIn : returnBy;
      add(block, 'strong', city(row.link.from) + ' → ' + city(row.link.to) + ' / ' + time(end) +
        tr('까지 / ', ' deadline / ') + money(row.link.cost));
      if (!row.link.legs.length) add(block, 'p', tr('같은 터미널에서 보관', 'Store at the same terminal'));
      for (const leg of row.link.legs) {
        add(block, 'p', time(leg.depart) + ' ' + city(leg.from) + ' → ' + time(leg.arrive) + ' ' + city(leg.to) + ' / ' + money(leg.fare));
      }
      if (row.team) {
        const date = dates[row.index];
        add(block, 'p', tr('출연진 왕복 ', 'Band return tickets ') + money(row.team.cost));
        timeline(block, ui, helpers, date, assess(db, date, row.team.ids), job.cushion);
      }
    }
  }

  function perform(run) {
    const { index, team } = run.day;
    const date = dates[index];
    const stage = cast(date, assess(db, date, team.ids));
    heading(day(run.shows.length) + ' / ' + name(index));
    show(root, { ...ui, button: tools.button }, stage, 'tour/' + date.venue + '/' + index,
      (_, taps, result) => {
        if (!run.record(taps)) return;
        if (run.complete) {
          state.runs.delete(run.index);
          const records = run.repair ? state.repaired : state.best;
          const prior = records.get(run.index);
          if (!run.imported && (!prior || compareSeries(run, prior) < 0)) records.set(run.index, run);
        }
        add(result, 'strong', grade(run));
        add(result, 'p', run.complete ? tr('전곡 녹음 완료', 'Album complete') : tr('다음 공연 준비 완료', 'Ready for next show'));
      }, () => itinerary(run, null, run.imported), null, tr('순회표로', 'Itinerary'));
  }

  function archive() {
    heading(tr('녹음 보관함', 'Recordings'));
    button(root, 'SeriesHome', tr('일정으로', 'Edit route'), board);
    add(root, 'small', tr('일반 순회 SET1 또는 운송 복구 FIX1', 'Regular tour SET1 or kit recovery FIX1'));
    const input = tools.area(root, 'seriesIn', tr('녹음 코드', 'Recording code'));
    const message = add(root, 'p', '', 'warn');
    button(root, 'SeriesRead', tr('녹음 확인', 'Inspect recording'), () => {
      const run = parseCode(input.value);
      if (!run) {
        message.textContent = tr('표와 박수 기록이 일치하지 않습니다.', 'Could not verify tickets and claps.');
        return;
      }
      run.imported = !!run.shows.length;
      enter(run.index);
      itinerary(run);
    });
    for (const [i, run] of state.repaired) {
      button(root, 'SeriesFixed' + i, tr('복구 / ', 'Recovered / ') + title(i) + ' / ' + grade(run),
        () => { enter(i); itinerary(run); });
    }
    for (const [i, run] of state.best) {
      button(root, 'SeriesBest' + i, title(i) + ' / ' + grade(run), () => { enter(i); itinerary(run); });
    }
  }
  enter(state.index);
  board();
}
