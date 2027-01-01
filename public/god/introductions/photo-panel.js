import { livePanel } from './photo-live-panel.js';
import { splitPanel } from './photo-split-panel.js';
import { formatClock } from './city-calendar.js';
import { drift } from './photo-clock.js';
import { cameraDistrict, photoDesk, proofCode, compareProof } from './photo-inquiry.js';
import { contactPrint, contactLine } from './photo-strip.js';

const files = new Map();
let area = 0, length = 3, edition = 0, together = false;

function terms(tr, district, describe) {
  const titles = {
    day: tr('요일 구분', 'Day type'), tickets: tr('사용한 승차권', 'Tickets used'),
    walk: tr('총 도보 거리', 'Total walk'), wait: tr('총 대기 시간', 'Total wait'),
    finish: tr('마지막 인사 시각', 'Final goodbye'), activity: tr('활동', 'Activity'),
    ride: tr('이동 수단', 'Travel mode'), initials: tr('이름 초성', 'Name initials'),
    district: tr('거주 지역', 'District'), minutes: tr('이동 시간', 'Travel time'),
    start: tr('만난 시각', 'Meeting time'), witness: tr('이름표', 'Name tag'),
    slot: tr('휴식 순서', 'Break number'),
  };
  const activities = {
    park_leisure: tr('공원 산책', 'Park'), social_chat: tr('대화', 'Chat'),
    cafe_break: tr('카페', 'Cafe'), lunch_local: tr('점심', 'Lunch'),
  };
  const day = n => n ? tr('휴일', 'Rest day') : tr('평일', 'Weekday');
  function value(field, v) {
    switch (field) {
      case 'day': return day(v);
      case 'ride': return v ? tr('승차', 'Ride') : tr('도보', 'Walk');
      case 'activity': return activities[v];
      case 'minutes':
      case 'wait': return v + tr('분', ' min');
      case 'walk': return v + ' m';
      case 'finish':
      case 'start': return formatClock(v);
      case 'district': return district(v);
      case 'witness': return describe(v);
      case 'slot': return String(v + 1);
      default: return String(v);
    }
  }
  const label = c => (c.step < 0 ? '' : tr((c.step + 1) + '번째 ', 'Visit ' + (c.step + 1) + ' / ')) + titles[c.field];
  return { label, value, day };
}

export function photoPanel(ui, graph, district, describe) {
  const { main, add, tr, action, select } = ui;
  const { label, value, day } = terms(tr, district, describe);
  const districts = [...new Set(graph.people.map(p => p.district))];
  const key = n => [length, edition, n].join('/');
  const solved = n => files.get(key(n))?.desk.view().solved;
  const count = districts.filter((_, i) => solved(i)).length;
  add(main, 'h2', tr('시간을 잃은 사진관', 'The stopped clock studio'));
  const modes = add(main, 'nav');
  action(modes, 'lensSolo', tr('혼자 현상', 'Solo'), () => { together = false; })
    .setAttribute('aria-pressed', String(!together));
  action(modes, 'lensPair', tr('두 사람의 암실', 'Two photographers'), () => { together = true; })
    .setAttribute('aria-pressed', String(together === true));
  action(modes, 'lensLive', tr('실시간 암실', 'Live darkroom'), () => { together = 'live'; })
    .setAttribute('aria-pressed', String(together === 'live'));
  if (together === 'live') return livePanel(ui, graph, district, describe, terms(tr, district, describe));
  if (together) return splitPanel(ui, graph, district, describe, terms(tr, district, describe));
  add(main, 'p', tr('서울의 하루를 담은 필름에서 시계만 남았어요. 영수증을 현상해 한 경로만 남기고 카메라의 시차를 찾으세요.',
    'Only the clock survived on a roll of film. Develop receipts until one route remains, then find the camera offset.'));
  const nav = add(main, 'nav');
  select(nav, 'lensLength', tr('약속 수', 'Meetings'), [3, 4, 5].map(n =>
    n + tr('번의 약속', ' meetings')), length - 3, n => { length = n + 3; });
  select(nav, 'lensEdition', tr('필름', 'Roll'), [1, 2, 3].map(n =>
    tr('필름 ', 'Roll ') + n), edition, n => { edition = n; });
  select(nav, 'lensArea', tr('출발 지역', 'Starting district'), districts.map((d, n) =>
    (solved(n) ? '✓ ' : '') + district(d)), area, n => { area = n; });
  add(main, 'small', tr('이번 필름 복원 ', 'Restored on this roll ') + count + ' / ' + districts.length +
    tr(' / 새로고침 전까지', ' / Until reload'));
  if (!files.has(key(area))) {
    const puzzle = cameraDistrict(graph, districts[area], length, edition);
    if (!puzzle) return add(main, 'p', tr('다른 지역을 골라 주세요.', 'Choose another district.'));
    files.set(key(area), { puzzle, desk: photoDesk(puzzle), index: 0, plate: 0, input: '' });
  }
  const file = files.get(key(area));
  const { desk, puzzle } = file;
  const { frame, printed, cards, rows } = puzzle;
  const state = desk.view();
  const { remaining, cost, history, available, errors } = state;
  const selected = remaining[file.index];
  const row = rows[selected];
  const cardText = (i, route) => label(cards[i]) + ' / ' + value(cards[i].field, cards[i].values[route]);
  const status = add(main, 'strong', tr('후보 ', 'Routes ') + remaining.length + ' / ' + rows.length +
    tr('  현상비 ', '  Film spent ') + cost, 'ok');
  status.dataset.key = 'lensStatus';
  status.setAttribute('role', 'status');
  const scene = add(main, 'article');
  add(scene, 'strong', tr((frame + 1) + '번째 약속 사진', 'Photo of meeting ' + (frame + 1)));
  contactPrint(ui, scene, printed, row, frame).dataset.key = 'lensClocks';
  if (remaining.length > 1) {
    select(scene, 'lensRoute', tr('후보 둘러보기', 'Browse routes'), remaining.map(i =>
      '#' + (i + 1) + ' / ' + day(rows[i].day) + ' / ' + formatClock(rows[i].log[frame].begin)), file.index,
    n => { file.index = n; });
    add(scene, 'small', tr('오른쪽은 현재 후보의 약속 시각입니다. 시차는 15분 단위로 최대 한 시간입니다.',
      'The right clock shows the selected route. Drift is at most an hour, in 15-minute steps.'));
  } else {
    add(scene, 'p', day(row.day) + ' / ' + formatClock(row.log[frame].begin) + ' → ' + formatClock(printed));
  }
  const details = add(scene, 'details');
  add(details, 'summary', tr('이 경로의 일정표', 'Itinerary for this route'));
  contactLine(ui, details, row, frame, describe);
  if (available.length) {
    const lab = add(main, 'article');
    add(lab, 'strong', tr('어떤 영수증을 현상할까요?', 'Which receipt should we develop?'));
    add(lab, 'small', tr('비용당 가장 많은 후보를 확실히 지우는 순서입니다. 비용은 이 사건에서만 집계됩니다.',
      'Sorted by guaranteed eliminations per film unit. Costs only count within this case.'));
    select(lab, 'lensCard', tr('영수증', 'Receipt'), available.map(({ index, worst }) =>
      label(cards[index]) + tr(' / 비용 ', ' / Cost ') + cards[index].cost +
      tr(' / 최대 ', ' / At most ') + worst + tr('개 남음', ' left')), file.plate, n => { file.plate = n; });
    const i = available[file.plate].index;
    add(lab, 'p', tr('이 후보라면 ', 'On this route ') + cardText(i, selected));
    const group = new Map();
    for (const n of remaining) {
      const v = cards[i].values[n];
      group.set(v, (group.get(v) ?? 0) + 1);
    }
    const split = add(lab, 'details');
    add(split, 'summary', tr('가능한 결과 ', 'Possible readings ') + group.size);
    for (const [v, size] of group) add(split, 'small', value(cards[i].field, v) + ' / ' + size);
    action(lab, 'lensOpen', tr('현상하기', 'Develop receipt'), () => {
      if (!desk.receipt(i)) return;
      file.index = Math.max(0, desk.view().remaining.indexOf(selected));
      file.plate = 0;
    }).className = 'go';
  }
  for (const { index, before, after } of history) {
    add(main, 'p', cardText(index, selected) + ' (' + before + ' → ' + after + ')');
  }
  const shift = n => (n > 0 ? '+' : '') + n + tr('분', ' min');
  if (remaining.length !== 1) return;
  if (!state.solved) {
    add(main, 'p', tr('사진 시각에서 약속 시각을 빼세요. 카메라가 빠르면 양수입니다.',
      'Subtract the meeting time from the photo time. A fast camera gives a positive offset.'));
    const buttons = add(main, 'nav');
    drift.forEach((n, i) => action(buttons, 'lensOffset' + i, shift(n), () => desk.adjust(n), errors.includes(n)));
    if (errors.length) add(main, 'p', tr('시차를 다시 확인해 주세요.', 'Check the offset again.'), 'warn');
    return;
  }
  const finish = add(main, 'article');
  add(finish, 'strong', tr('복원 완료 ', 'Restored ') + shift(printed - row.log[frame].begin), 'ok')
    .dataset.key = 'lensDone';
  add(finish, 'p', tr('내 비용 ', 'Your cost ') + cost + tr(' / 최소 비용 ', ' / Minimum ') + state.proof.cost +
    tr(' / 시차 실수 ', ' / Offset errors ') + errors.length);
  const audit = add(finish, 'details');
  add(audit, 'summary', tr('최소 비용으로 입증하기', 'Lowest-cost proof for this answer'));
  for (const index of state.proof.cards) add(audit, 'p', cardText(index, selected) + ' (+' + cards[index].cost + ')');
  const share = add(finish, 'details');
  share.dataset.key = 'lensShare';
  add(share, 'summary', tr('같은 사건의 풀이 비교', 'Compare proofs of this case'));
  const field = (key, title) => {
    add(share, 'p', title);
    const box = add(share, 'textarea');
    box.dataset.key = key;
    box.rows = 2;
    box.maxLength = 280;
    box.spellcheck = false;
    box.style.width = '100%';
    box.setAttribute('aria-label', title);
    return box;
  };
  const out = field('lensOutput', tr('내 풀이 코드', 'Your proof code'));
  out.readOnly = true;
  out.value = proofCode(puzzle, desk);
  out.onfocus = () => out.select();
  const input = field('lensInput', tr('친구의 풀이 코드', 'Friend’s proof code'));
  input.value = file.input;
  input.oninput = () => { file.input = input.value; };
  action(share, 'lensCompare', tr('비교하기', 'Compare'), () => {
    file.comparison = compareProof(puzzle, desk, file.input.trim());
  });
  const other = file.comparison;
  if (other !== undefined) {
    share.open = true;
    if (!other) add(share, 'p', tr('같은 사건의 코드를 확인해 주세요.', 'Check that the case matches.'), 'warn');
    else {
      add(share, 'strong', tr('친구 비용 ', 'Friend’s cost ') + other.other.cost +
        tr(' / 공통 영수증 ', ' / Shared receipts ') + other.shared.length).dataset.key = 'lensCompared';
      for (const i of other.theirs) add(share, 'p', tr('친구만 ', 'Friend only ') + cardText(i, selected));
      for (const i of other.mine) add(share, 'p', tr('나만 ', 'You only ') + cardText(i, selected));
    }
  }
  if (count < districts.length) action(finish, 'lensNext', tr('다음 지역', 'Next district'), () => {
    do { area = (area + 1) % districts.length; } while (solved(area));
  });
}
