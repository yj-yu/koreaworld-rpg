import { dates } from './tour-dates.js';
import { booking, cast, compareShow, readGig, ticketLimit } from './tour-booking.js';
import { compare, duties, priorities, setup, pack, bounds } from './tour-coach.js';
import { details, memberName, duty, timeline } from './tour-strip.js';
import { show } from './band-show.js';
import { transferControls } from './transfer-controls.js';

const seasons = new Map();
export function tourPanel(root, ui, db, helpers, leave) {
  const { tr, add } = ui;
  const { button, select, city, money, time } = helpers;
  const version = db.sample + '/' + db.hash;
  if (!seasons.has(version)) seasons.set(version, { index: 0, games: new Map(), rescues: [], drills: new Map() });
  const saved = seasons.get(version);
  const { area } = transferControls(add, 'GIG1');
  const label = key => ({
    cost: tr('요금', 'Fares'), minutes: tr('합산 외출 시간', 'Total time away'),
    margin: tr('지연 여유', 'Delay tolerance'), rides: tr('탑승 횟수', 'Rides'),
  })[key];
  const minutes = n => n + tr('분', ' min');
  const duration = n => Math.floor(n / 60) + 'h ' + n % 60 + 'm';
  const name = i => tr(...dates[i].title);
  const stats = s => money(s.cost) + ' / ' + duration(s.minutes) + ' / +' + minutes(s.margin) + ' / ' + s.rides + tr('회', ' rides');
  const grade = v => v.stats.points + '/32' + tr(' / 연속 ', ' / Streak ') + v.stats.streak + tr(' / 관객 ', ' / Audience ') + v.stats.listeners;
  let game, job, who = 0, role = -1, page = 0, suggestion = null;

  async function standby() {
    heading(tr('결행 대비 예매', 'Cancellation planning'));
    const note = add(root, 'p', tr('대체편 조회 중', 'Looking up alternate services'));
    try {
      const { coverPanel } = await import('./tour-cover-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      coverPanel(root, ui, db, { ...helpers, heading }, game, refresh, saved.drills, saved.index);
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('대체편을 조회할 수 없습니다.', 'Could not load alternate services.'));
      button(root, 'CoverBack', tr('배차표로', 'Booking desk'), refresh);
    }
  }
  async function disruptions() {
    const snapshot = game.current.complete ? { index: saved.index, picks: game.picks } : null;
    heading(tr('운행 차질 대응실', 'Disruption desk'));
    const note = add(root, 'p', tr('연습 일정 여는 중', 'Opening drills'));
    try {
      const { emergency } = await import('./tour-emergency.js');
      if (ui.signal.aborted || !note.isConnected) return;
      emergency(root, ui, db, { ...helpers, heading, label, stats }, snapshot, refresh, saved.rescues);
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('대응실을 열 수 없습니다.', 'Disruption desk unavailable.'));
      button(root, 'RescueExit', tr('배차표로', 'Booking desk'), refresh);
    }
  }
  async function audience() {
    heading(tr('하루 공연 여권', 'One-day festival pass'));
    const note = add(root, 'p', tr('공연 시간표 확인 중', 'Checking festival times'));
    try {
      const { fanPanel } = await import('./fan-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      fanPanel(root, ui, db, { ...helpers, heading }, refresh);
    } catch {
      if (ui.signal.aborted) return;
      heading(tr('관람 일정을 열 수 없습니다.', 'Festival unavailable.'));
      button(root, 'FanBack', tr('배차표로', 'Booking desk'), refresh);
    }
  }
  async function seriesMode() {
    heading(tr('순회 녹음', 'Recording tour'));
    const note = add(root, 'p', tr('녹음 장비 준비 중', 'Setting up the recorder'));
    try {
      const { circuitPanel } = await import('./tour-circuit-panel.js');
      if (ui.signal.aborted || !note.isConnected) return;
      circuitPanel(root, ui, db, { ...helpers, heading, name }, refresh);
    } catch {
      if (ui.signal.aborted || !note.isConnected) return;
      note.textContent = tr('순회 일정을 열 수 없습니다.', 'Tour planning unavailable.');
      button(root, 'SeriesReturn', tr('배차표로', 'Booking desk'), refresh);
    }
  }
  async function transfer() {
    heading(tr('원정 백업', 'Tour backup'));
    const note = add(root, 'p', tr('준비 중', 'Loading'));
    try {
      const { tourTransfer } = await import('./tour-transfer.js');
      if (ui.signal.aborted || !note.isConnected) return;
      tourTransfer(root, ui, db, { ...helpers, heading, name }, saved, () => open(saved.index));
    } catch {
      if (ui.signal.aborted || !note.isConnected) return;
      note.textContent = tr('백업을 열 수 없습니다.', 'Backup unavailable.');
      button(root, 'TourReturn', tr('배차표로', 'Booking desk'), refresh);
    }
  }
  function open(index) {
    saved.index = index;
    if (!saved.games.has(index)) saved.games.set(index, booking(db, index));
    game = saved.games.get(index);
    job = game.job;
    who = 0;
    role = -1;
    refresh();
  }
  function heading(title) {
    root.replaceChildren();
    const h = add(root, 'h2', title);
    h.tabIndex = -1;
    h.style.scrollMarginTop = '88px';
    h.focus({ preventScroll: true });
    h.scrollIntoView({ block: 'nearest' });
  }
  function focusArea(area) {
    area.tabIndex = -1;
    area.style.scrollMarginTop = '90px';
    area.focus({ preventScroll: true });
    area.scrollIntoView({ block: 'start' });
  }
  function refresh(target) {
    page = 0;
    suggestion = null;
    board(target);
  }
  function board(target) {
    heading(tr('막차 원정 악단', 'Last coach concert tour'));
    const top = add(root, 'nav');
    button(top, 'TourExit', tr('센터로', 'Back to desk'), leave);
    select(top, 'TourDate', tr('공연 의뢰', 'Booking'), dates.map((j, i) =>
      [i, (saved.games.get(i)?.best ? '✓ ' : '') + (i + 1) + '. ' + name(i)]), saved.index, id => open(Number(id)));
    button(top, 'TourCover', tr('결행 대비 예매', 'Cancellation planning'), standby);
    button(top, 'TourRescue', tr('운행 차질 대응실', 'Disruption desk'), disruptions);
    button(top, 'TourFan', tr('하루 공연 여권', 'One-day festival pass'), audience);
    button(top, 'TourSeries', tr('순회 녹음', 'Recording tour'), seriesMode);
    button(top, 'TourSave', tr('원정 백업', 'Tour backup'), transfer);
    button(top, 'TourArchive', tr('공연 기록', 'Show records'), archive);
    const summary = add(root, 'article');
    add(summary, 'strong', city(job.venue) + ' / ' + time(job.curtain) + ' ~ ' + time(job.curtain + job.duration));
    add(summary, 'p', tr('한 명은 설치, 다른 한 명은 철수를 맡고 모두 당일 귀가하세요. 각자 왕복표를 고른 뒤 무대에 오르세요.',
      'Assign setup and packing to different players. Pick return trips for everyone and get home the same day.'));
    const help = add(summary, 'details');
    add(help, 'summary', db.sample + tr(' 표본 시간표와 게임 규칙', ' timetable sample and game rules'));
    add(help, 'p', tr('TAGO 표본의 긴 소요 시간과 등급별 운임을 씁니다. 가상 터미널 공연이며 실제 예매에 쓸 수 없습니다.',
      'Uses the longer TAGO travel time and fares by class. Fictional terminal shows. Not for booking real travel.'));
    add(help, 'p', tr('편도 환승 1회, 환승 최소 12분. 20분 전까지 도착하고 공연 후 15분 뒤 출발합니다. 설치 담당은 45분 더 일찍 도착하고 철수 담당은 35분 더 늦게 출발합니다.',
      'One transfer each way, at least 12 minutes. Arrive 20 minutes early and leave 15 minutes after. Setup arrives 45 minutes earlier. Packing leaves 35 minutes later.'));
    add(help, 'p', tr('한 구간만 늦는 경우를 가정합니다. 모든 구간에 15분 이상 여유가 있으면 연습 보너스로 관객이 늘어납니다.',
      'Assume one delayed ride. A cushion of 15 minutes on every ride earns a rehearsal audience bonus.'));
    const current = game.current;
    const total = add(summary, 'p', current.members.length + '/' + job.crew.length + tr('명 / ', ' players / ') +
      money(current.cost) + ' / ' + money(job.budget), current.cost > job.budget ? 'warn' : 'ok');
    total.dataset.key = 'tourTotal';
    total.setAttribute('role', 'status');
    if (current.cost > job.budget) add(summary, 'small', tr('초과 ', 'Over by ') + money(current.cost - job.budget), 'warn');
    if (current.roles !== 3) add(summary, 'small', tr('남은 역할 ', 'Unfilled ') +
      [setup, pack].filter(r => !(current.roles & r)).map(r => duty(r, tr)).join(', '), 'warn');
    const nav = add(summary, 'nav');
    button(nav, 'TourUndo', tr('되돌리기', 'Undo'), () => { game.undo(); refresh(); }, !game.canUndo);
    button(nav, 'TourRedo', tr('다시 실행', 'Redo'), () => { game.redo(); refresh(); }, !game.canRedo);
    button(nav, 'TourClear', tr('모두 해제', 'Clear all'), () => { game.clear(); refresh(); }, !current.members.length);
    const stage = button(nav, 'TourPlay', tr('공연 시작', 'Take the stage'), () => perform(null),
      !current.complete || current.margin < game.delay);
    if (!stage.disabled) stage.className = 'go';
    if (current.margin < game.delay) add(summary, 'small', tr('지연 여유가 부족합니다.', 'Delay cushion too small.'), 'warn');
    const filters = add(root, 'nav');
    select(filters, 'TourPriority', tr('정렬 기준', 'Priority'), priorities.map(k => [k, label(k)]),
      game.priority, key => { game.prefer(key); refresh(); });
    select(filters, 'TourDelay', tr('필요한 지연 여유', 'Required delay cushion'), [0, 5, 10, 15, 20, 30, 45, 60].map(n =>
      [n, tr('한 구간 지연 ', 'One delay ') + minutes(n)]), game.delay, v => { game.protect(Number(v)); refresh(); });
    const tools = add(root, 'nav');
    button(tools, 'TourFill', tr('선택 유지하고 추천', 'Plan around picks'), () => suggest(false));
    button(tools, 'TourPlan', tr('전체 조합 비교', 'Compare full teams'), () => suggest(true));
    if (suggestion) proposals();
    timeline(root, ui, helpers, job, current, game.delay);
    picker(current);
    if (target === 'picker') focusArea(root.lastElementChild);
  }
  function suggest(reset) {
    suggestion = { ...game.plans(reset), reset, index: 0 };
    board();
  }
  function proposals() {
    const { within, cheapest, safest, reset, index } = suggestion;
    const box = add(root, 'article');
    add(box, 'strong', reset ? tr('전체 재배치', 'All seats open') : tr('선택한 표 고정', 'Selected tickets held'));
    if (!within.length) {
      const msg = !Number.isFinite(cheapest) ? tr('남은 역할을 채울 수 없습니다. 표를 해제해 보세요.', 'No way to fill both duties. Release a pick.') :
        cheapest > job.budget ? tr('최소 부족액 ', 'Budget shortfall ') + money(cheapest - job.budget) :
          tr('가능한 최대 지연 여유 ', 'Best possible cushion ') + minutes(safest);
      add(box, 'p', msg, 'warn').dataset.key = 'tourProblem';
      focusArea(box);
      return;
    }
    const chosen = within[index];
    add(box, 'p', (index + 1) + '/' + within.length + ' / ' + label(game.priority));
    add(box, 'p', stats(chosen), 'ok').dataset.key = 'tourQuote';
    const nav = add(box, 'nav');
    for (const d of [-1, 1]) button(nav, d < 0 ? 'TourPrev' : 'TourNext', d < 0 ? tr('이전', 'Previous') : tr('다음', 'Next'),
      () => { suggestion.index += d; board(); }, !within[index + d]);
    button(nav, 'TourApply', tr('이 조합 적용', 'Use this team'), () => {
      game.install(chosen.members.map(p => p.ids));
      refresh();
    });
    button(nav, 'TourClose', tr('비교 닫기', 'Close comparison'), refresh);
    for (const pass of chosen.members) details(box, ui, helpers, job, pass, game.delay);
    focusArea(box);
  }
  function picker(current) {
    const pick = add(root, 'article');
    add(pick, 'strong', tr('개인별 왕복표', 'Individual return trips'));
    const nav = add(pick, 'nav');
    select(nav, 'TourMember', tr('연주자', 'Musician'), job.crew.map((c, i) =>
      [i, (game.picks[i] ? '✓ ' : '') + memberName(job, i, tr) + ' / ' + city(c.home)]),
    who, v => { who = Number(v); role = -1; refresh('picker'); });
    select(nav, 'TourRole', tr('역할', 'Duty'), [[-1, tr('모든 역할', 'All duties')], ...duties.map(r => [r, duty(r, tr)])],
      role, v => { role = Number(v); refresh('picker'); });
    const existing = current.members.find(p => p.i === who);
    const busy = current.roles & ~(existing?.role || 0);
    if (existing) button(nav, 'TourRelease', tr('이 표 해제', 'Release ticket'), () => { game.change(who, null); refresh(); });
    const list = game.lists[who].filter(p => (role === -1 || role === p.role) && !(busy & p.role) && p.margin >= game.delay)
      .sort((a, b) => compare(a, b, game.priority));
    const limits = bounds(job, who, role);
    add(pick, 'p', city(job.crew[who].home) + ' / ' + time(limits.open) + ' ~ ' + time(limits.close));
    add(pick, 'small', tr('요금, 시간, 여유, 탑승 횟수가 다른 표보다 모두 같거나 불리한 조합은 생략합니다. 표를 펼치면 환승과 귀가 시각이 보입니다.',
      'Shows trade-offs in cost, time, slack and rides. Expand a ticket for transfer and return times.'));
    if (!list.length) add(pick, 'p', tr('다른 역할을 고르거나 지연 조건을 낮춰 주세요.', 'Try another duty or a smaller delay.'), 'warn');
    const pager = add(pick, 'nav');
    button(pager, 'TourEarlier', tr('앞쪽', 'Previous page'), () => { page--; board('picker'); }, !page);
    add(pager, 'small', (page + 1) + '/' + Math.max(1, Math.ceil(list.length / 4)));
    button(pager, 'TourLater', tr('뒤쪽', 'Next page'), () => { page++; board('picker'); }, (page + 1) * 4 >= list.length);
    for (const [k, pass] of list.slice(page * 4, page * 4 + 4).entries()) {
      const row = add(pick, 'article');
      details(row, ui, helpers, job, pass, game.delay);
      add(row, 'small', time(pass.go.start) + ' ~ ' + time(pass.ret.end) + ' / +' + minutes(pass.margin));
      button(row, 'TourPick' + k, existing ? tr('표 교체', 'Replace') : tr('선택', 'Pick'), () => {
        game.change(who, pass);
        who = Math.max(0, game.picks.indexOf(null));
        role = -1;
        refresh();
      });
    }
  }
  function send(parent, record) {
    const out = area(parent, 'tourOut', tr('공연 코드', 'Tour code'));
    out.readOnly = true;
    out.value = record.code;
    button(parent, 'TourCopy', tr('코드 전체 선택', 'Select code'), () => { out.focus(); out.select(); });
    add(parent, 'small', tr('표와 박수 기록을 담은 코드입니다. 새로 고치기 전에 복사해 두세요.',
      'Contains the tickets and clap times. Keep a copy before reloading.'));
  }
  function archive() {
    heading(tr('원정 공연 기록', 'Tour records'));
    button(root, 'TourBack', tr('배차표로', 'Booking desk'), refresh);
    const input = area(root, 'tourIn', tr('입력할 공연 코드', 'Tour code to open'));
    const message = add(root, 'p', '', 'warn');
    button(root, 'TourImport', tr('기록 확인', 'Inspect'), () => {
      const result = input.value.length <= ticketLimit && readGig(db, input.value);
      if (result) inspect(result);
      else message.textContent = tr('같은 시간표로 재현할 수 없는 코드입니다.', 'Could not reproduce this run on this timetable.');
    });
    add(root, 'small', tr('최고 기록은 박자 점수, 연속 박수, 관객 수, 요금 순으로 비교합니다.',
      'Bests compare timing, streak, audience, then fare.'));
    for (const [i, visit] of saved.games) {
      if (!visit.last) continue;
      const row = add(root, 'article');
      add(row, 'strong', name(i));
      button(row, 'TourBest' + i, tr('최고 ', 'Best ') + grade(visit.best), () => inspect(visit.best));
      if (visit.last.code !== visit.best.code) button(row, 'TourLast' + i, tr('최근 ', 'Latest ') + grade(visit.last), () => inspect(visit.last));
    }
  }
  function inspect(result) {
    const date = dates[result.index];
    heading(name(result.index));
    button(root, 'TourRecords', tr('기록 목록', 'All records'), archive);
    add(root, 'p', grade(result));
    timeline(root, ui, helpers, date, result.group, 0);
    add(root, 'small', tr('도전하면 이 일정의 표로 교체합니다. 배차표에서 되돌릴 수 있습니다.',
      'Challenging uses these tickets. Undo on the booking desk to recover previous picks.'));
    button(root, 'TourChallenge', tr('같은 조건으로 도전', 'Challenge this run'), () => {
      open(result.index);
      game.protect(0);
      game.install(result.ids);
      perform(result);
    });
    send(root, result);
  }
  function perform(rival) {
    heading(name(saved.index));
    const group = game.current;
    const state = cast(job, group);
    add(root, 'p', stats(group));
    if (state.practiced) add(root, 'p', tr('연습 보너스', 'Rehearsal bonus'), 'ok');
    show(root, { ...ui, button: transferControls(add, '').button }, state, 'tour/' + job.venue + '/' + saved.index,
      (_, taps, result) => {
        const record = game.finish(taps);
        if (!record) return;
        add(result, 'strong', grade(record));
        if (rival) {
          const cmp = compareShow(record, rival);
          add(result, 'p', !cmp ? tr('무승부', 'Draw') : cmp < 0 ? tr('승리', 'Win') : tr('상대 승리', 'Rival wins'));
        }
        send(result, record);
      }, refresh, rival, tr('배차표로', 'Booking desk'));
  }
  open(saved.index);
}
