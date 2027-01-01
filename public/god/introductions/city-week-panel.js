import { formatClock } from './city-calendar.js';
import { matchWeek, weekChallenge, combinedRecords, rankWeek, compareDays } from './city-week.js';
import { drawMeetings } from './atlas.js';

const state = { index: 0, record: 0, active: null, open: false };
let pairs;
const goals = new Map();

export function weekMode() {
  return state.open;
}
export function closeWeek() {
  state.open = false;
  state.active = null;
}
export function weekToggle(ui, root) {
  const { tr, action } = ui;
  action(root, 'weekToggle', state.open ? tr('하루 약속으로', 'Single day') :
    tr('두 날의 약속', 'Two-day challenge'), () => {
    state.open = !state.open;
    state.active = null;
  });
}
export function budgetBar(ui, root, day, index) {
  const { tr, action, add } = ui;
  if (state.active?.day !== day || state.active.index !== index) return;
  add(root, 'small', tr('두 날의 약속 / 추천 승차권 상한 ', 'Two-day challenge / Suggested ticket limit ') +
    state.active.limit);
  action(root, 'toWeek', tr('두 날 비교로 돌아가기', 'Return to comparison'), () => {
    state.open = true;
    state.active = null;
  });
  action(root, 'releaseBudget', tr('일반 힌트로 전환', 'Use regular hints'), closeWeek);
  return state.active.limit;
}

function comparePanel(ui, rows, describe, names) {
  const { main, add, tr, signal } = ui;
  const [a, b] = rows.map(r => r.state);
  const info = compareDays(a, b);
  const { times, tracks, delta } = info;
  const minutes = n => n + tr('분', ' min');
  const signed = n => (n > 0 ? '+' : '') + n;
  const summary = add(main, 'article');
  add(summary, 'strong', tr('휴일 기록에서 평일 기록을 뺀 값', 'Day off minus weekday'));
  add(summary, 'div', tr('완료 시각 ', 'Finish ') + minutes(signed(delta.finish)) +
    tr(' / 소요 시간 ', ' / Elapsed ') + minutes(signed(delta.elapsed)));
  add(summary, 'div', tr('걷기 ', 'Walk ') + signed(delta.walk) + ' m / ' +
    tr('대기 ', 'Waiting ') + minutes(signed(delta.wait)) + tr(' / 승차권 ', ' / Tickets ') + signed(delta.tickets));
  drawMeetings(summary, a.log.map(m => m.window.place), tr, signal, null, false,
    a.log.slice(1), b.log.map(m => m.window.place));
  add(summary, 'small', tr('실선은 평일, 점선은 휴일입니다. 같은 길은 겹쳐 보입니다.',
    'Solid for weekdays, dashed for days off. Shared legs overlap.'));
  const card = add(main, 'article');
  const clock = add(card, 'output');
  clock.dataset.key = 'weekClock';
  const slider = add(card, 'input');
  slider.type = 'range';
  slider.dataset.key = 'weekSlider';
  slider.min = times[0];
  slider.max = times.at(-1);
  slider.step = 1;
  slider.style.cssText = 'display:block;width:100%;min-height:40px';
  slider.setAttribute('aria-label', tr('시각 비교', 'Compare at time'));
  const words = {
    walk: tr('걷기', 'Walking'), wait: tr('대기', 'Waiting'), ride: tr('대중교통', 'Transit'),
    meet: tr('대화', 'Talking'), before: tr('시작 전', 'Before first meeting'), finished: tr('완료', 'Finished'),
  };
  const colors = { walk: '#87ebc9', wait: '#adb7cc', ride: '#ffca78', meet: '#d9a4f4' };
  const start = times[0];
  const percent = m => (100 * m / (times.at(-1) - start)) + '%';
  const indicators = tracks.map((track, i) => {
    add(card, 'strong', names[i] + ' / ' + formatClock(track.start) + ' → ' + formatClock(track.finish));
    const strip = add(card, 'div');
    strip.style.cssText = 'position:relative;background:#0f2226;height:16px;margin:6px 0';
    strip.setAttribute('aria-hidden', 'true');
    for (const part of track.pieces) {
      const band = add(strip, 'span');
      band.style.cssText = 'position:absolute;inset-block:0;left:' + percent(part.from - start) +
        ';width:' + percent(part.to - part.from) + ';background:' + colors[part.kind];
    }
    const needle = add(strip, 'span');
    needle.style.cssText = 'position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;box-shadow:0 0 3px #000';
    const text = add(card, 'div');
    add(card, 'small', Object.entries(track.totals).map(([k, n]) => words[k] + ' ' + minutes(n)).join(' / '));
    return { needle, text };
  });
  const controls = add(card, 'section');
  function seekButton(parent, key, label, destination) {
    const btn = add(parent, 'button', label);
    btn.type = 'button';
    btn.dataset.key = key;
    btn.onclick = () => seek(destination());
    return btn;
  }
  const prev = seekButton(controls, 'weekPrev', tr('이전 변화', 'Previous event'),
    () => times.findLast(t => t < +slider.value));
  const next = seekButton(controls, 'weekNext', tr('다음 변화', 'Next event'),
    () => times.find(t => t > +slider.value));
  function seek(t) {
    const positions = info.at(t);
    if (!positions) return;
    slider.value = t;
    clock.textContent = formatClock(t);
    slider.setAttribute('aria-valuetext', formatClock(t));
    prev.disabled = t === times[0];
    next.disabled = t === times.at(-1);
    positions.forEach((pos, i) => {
      indicators[i].needle.style.left = percent(t - start);
      indicators[i].text.textContent = words[pos.kind] +
        (pos.contact != null ? ' / ' + describe(pos.contact) : '') +
        (pos.remaining ? tr(' / 남은 시간 ', ' / Remaining ') + minutes(pos.remaining) : '');
    });
  }
  slider.oninput = () => seek(+slider.value);
  seek(start);
  add(card, 'p', tr('두 날 모두 만난 시민', 'Contacts on both days'));
  info.common.forEach((visit, j) => {
    const row = add(card, 'section');
    add(row, 'small', describe(visit.contact));
    visit.times.forEach((t, i) => seekButton(row, 'common' + j + '-' + i, names[i] + ' ' + formatClock(t), () => t));
  });
}

export function weekPanel(ui, graph, catalogues, describe, resume) {
  const { main, tr, select, action, add } = ui;
  const names = [tr('평일', 'Weekday'), tr('휴일', 'Day off')];
  const libraries = [catalogues.get(0), catalogues.get(1)];
  pairs ??= matchWeek(libraries[0].rows, libraries[1].rows);
  if (!pairs.length) {
    add(main, 'p', tr('두 날 모두 만날 수 있는 조합이 없습니다.', 'No matching pairs across both days.'));
    return;
  }
  const pair = pairs[state.index];
  const runs = p => p.indices.map((index, d) => libraries[d].books.get(index));
  const challenge = p => {
    if (!goals.has(p)) goals.set(p, weekChallenge(graph, p));
    return goals.get(p);
  };
  const finished = pairs.map(p => {
    const books = runs(p);
    return books.every(Boolean) && combinedRecords(books, challenge(p).budget).length > 0;
  });
  const pick = add(main, 'nav');
  select(pick, 'weekPair', tr('두 날의 의뢰', 'Two-day pair'), pairs.map((p, i) =>
    (finished[i] ? '✓ ' : '') + (i + 1) + '. ' + describe(p.start) + ' → ' + describe(p.target)),
    state.index, n => { state.index = n; state.record = 0; });
  add(pick, 'strong', finished.filter(Boolean).length + ' / ' + pairs.length);
  const { budget, best, options } = challenge(pair);
  const books = runs(pair);
  const saved = combinedRecords(books, budget);
  add(main, 'p', tr('두 날의 승차권을 합쳐 ', 'Use at most ') + budget +
    tr('장 안에서 같은 두 사람을 연결하세요. 두 날 중 더 늦게 끝나는 시각을 앞당겨 보세요.',
      ' tickets across both days. Connect the same pair and improve the later finish.'));
  add(main, 'small', tr('동점이면 완료 시각 합계, 승차권 수, 걸은 거리 순으로 비교합니다.',
    'Ties favour earlier combined finishes, fewer tickets, then less walking.'));
  const card = add(main, 'article');
  pair.missions.forEach((mission, d) => {
    const records = books[d]?.weekRecords() ?? [];
    add(card, 'strong', names[d] + ' / ' + mission.length + tr('다리', ' steps'));
    add(card, 'small', records.length ? records.map(r => formatClock(r.time) + ' / ' +
      r.used + tr('장', ' tickets')).join(', ') : tr('완주 전', 'Unfinished'));
    action(card, 'weekStart' + d, names[d] + tr(' 이어가기', ' / Play'), () => {
      const index = pair.indices[d];
      state.active = { day: d, index, limit: best.split[d] };
      state.open = false;
      resume(d, index);
    });
  });
  const help = add(card, 'details');
  add(help, 'summary', tr('가능한 승차권 배분과 최단 기록', 'Feasible ticket splits and earliest results'));
  for (const option of options) {
    add(help, 'small', names[0] + ' ' + option.split[0] + ' / ' + names[1] + ' ' + option.split[1] +
      ' → ' + formatClock(option.result.last));
  }
  if (!saved.length) {
    if (books.every(b => b?.weekRecords().length)) {
      add(card, 'p', tr('두 기록의 승차권 합계가 한도를 넘었습니다. 추천 배분으로 한쪽을 다시 시도하세요.',
        'Your records exceed the budget. Retry one day using a suggested split.'), 'warn');
    }
    return;
  }
  state.record = Math.min(state.record, saved.length - 1);
  const result = saved[state.record];
  const ideal = rankWeek(result.result, best.result) === 0;
  add(card, 'strong', ideal ? tr('최적 기록 달성', 'Optimal result') :
    tr('두 날의 약속 완료', 'Both days complete'), 'ok').dataset.key = 'weekDone';
  select(card, 'weekRun', tr('완주 조합', 'Completed combinations'), saved.map(entry =>
    entry.runs.map(r => formatClock(r.time) + ' / ' + r.used + tr('장', ' tickets')).join(' + ')),
    state.record, n => { state.record = n; });
  comparePanel(ui, result.runs, describe, names);
}
