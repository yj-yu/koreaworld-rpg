import { add, button, group, pressed, nowLabel, holdLabel } from './elements.js';
import { diary } from './diary.js';
import { clock, duration, locate, speeds } from './journey.js';

const labels = {
  approach: ['정류장으로 걷기', 'Walk to the stop'],
  board: ['승차 준비', 'Get ready to board'],
  next: ['다음 버스 기다리기', 'Wait for the next bus'],
  hold: ['출발까지 대기', 'Wait for departure'],
  firstRide: ['교차로까지 이동', 'Ride to the crossing'],
  signal: ['빨간불 대기', 'Wait at the red light'],
  ride: ['하차 지점까지 이동', 'Ride to the stop'],
  change: ['갈아타러 걷기', 'Walk between stops'],
  platform: ['환승 승차 준비', 'Get ready to transfer'],
  wait: ['환승 버스 대기', 'Wait for the connection'],
  transfer: ['두 번째 버스', 'Ride the connecting bus'],
  walk: ['목적지까지 걷기', 'Walk to the destination'],
  early: ['약속 시간까지 대기', 'Wait for the appointment'],
  meeting: ['약속한 만남', 'Meeting as planned'],
  instead: ['달라진 약속', 'A change of plans']
};

function timeDifference(t, delta) {
  if (delta === 0) return t(['도착 시간이 같아요.', 'Both arrivals coincide.']);
  const direction = delta > 0 ?
    t(['기다린 쪽이 더 늦어요.', 'Waiting leads to a later arrival.']) :
    t(['기다린 쪽이 더 빨라요.', 'Waiting leads to an earlier arrival.']);
  return direction + ' ' + t(['차이', 'Difference']) + ' ' + duration(Math.abs(delta));
}

function reason(game, t) {
  const { now, hold } = game.result;
  const rider = game.scene.people[game.state.focus];
  if (rider.approach && hold.missed) {
    return t(['30초 안에 승차 준비가 끝나지 않아 어느 쪽이든 다음 차를 타요.',
      'Even with the extra 30 seconds, boarding takes too long. Both routes start on the next bus.']);
  }
  if (now.connection && now.connection.leave !== hold.connection.leave) {
    return t(['환승편이 달라졌어요. 출발 간격', 'The connection changes. Time between buses']) +
      ' ' + duration(rider.transfer.interval);
  }
  if (rider.approach && now.missed) {
    return t(['바로 출발하면 이 버스를 놓쳐요. 다음 차 출발', 'Leaving now means missing this bus. Next departure']) +
      ' ' + clock(game.scene, now.departure);
  }
  if (now.alight === hold.alight) {
    return t(['빨간불이 두 버스를 같은 시각에 보냅니다. 출발 차이가 여기서 사라져요.',
      'The same red light releases both buses together. The departure gap disappears here.']);
  }
  if (now.connection) {
    return t(['출발은 달라도 같은 환승편에 올라요.', 'Both departures make the same connection.']);
  }
  if (now.red < hold.red) {
    return t(['기다린 버스만 다음 빨간불에 걸려 차이가 더 벌어져요.',
      'Only the bus that waits catches the next red light, widening the gap.']);
  }
  if (now.red > hold.red) {
    return t(['먼저 출발한 버스가 신호를 더 오래 기다려 차이가 줄어요.',
      'The first bus waits longer at the light, narrowing the gap.']);
  }
  return t(['신호에 걸린 시간이 같아 30초 차이가 그대로 남아요.',
    'Both spend the same time at the light, so the 30-second gap remains.']);
}

function lane(parent, outcome, chosen, hold, scene, t) {
  const column = add(parent, 'section', 'outcome');
  column.classList.toggle('chosen', chosen);
  const heading = add(column, 'h4', '', t(hold ? holdLabel : nowLabel));
  add(heading, 'small', '', chosen ? t(['나의 선택', 'Your choice']) : t(['다른 선택', 'Alternative']));
  const milestones = add(column, 'div', 'milestones');
  const points = [
    [t(['버스 출발', 'Bus leaves']), outcome.departure],
    [t(['첫 하차', 'Get off']), outcome.alight]
  ];
  if (outcome.connection) points.push([t(['환승 출발', 'Connection']), outcome.connection.leave]);
  for (const [name, offset] of points) {
    const line = add(milestones, 'p');
    add(line, 'span', '', name);
    add(line, 'span', '', clock(scene, offset));
  }
  add(column, 'p', 'muted', t(['도착 예상', 'Arrival estimate']));
  add(column, 'strong', 'arrival', clock(scene, outcome.arrival));
  add(column, 'p', 'encounter', clock(scene, outcome.contact) + ' / ' +
    t(outcome.met ? labels.meeting : labels.instead));
  add(column, 'p', 'story', t(outcome.event));
}

function ledger(parent, branch, scene, t, seek) {
  return branch.legs.map(leg => {
    const row = button(parent, 'leg', '', () => seek(leg.start));
    const start = clock(scene, leg.start);
    add(row, 'span', 'timestamp', start);
    add(row, 'span', 'event', t(labels[leg.kind]));
    add(row, 'span', 'place', t(leg.place));
    const cost = (leg.meters ? leg.meters + ' m / ' : '') + duration(leg.end - leg.start);
    add(row, 'span', 'cost', cost);
    return { row, leg };
  });
}

function timeline(parent, game, t) {
  const { scene, state, result } = game;
  const { marks, now, hold } = result;
  const max = marks.at(-1);
  const controls = add(parent, 'section', 'timeline');
  const heading = add(controls, 'div', 'bar');
  add(heading, 'h3', '', t(['같은 시각, 두 경로', 'Two routes at one instant']));
  const stamp = add(heading, 'output', 'clock');
  const slider = add(controls, 'input', 'scrub');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(max);
  slider.step = '1';
  slider.setAttribute('aria-label', t(['두 저녁의 시각 맞추기', 'Compare both evenings at a time']));
  slider.addEventListener('input', () => seek(slider.valueAsNumber));
  const jumps = add(controls, 'div', 'jumps');
  const back = button(jumps, '', t(['이전 장면', 'Previous']), () => {
    seek(marks.findLast(n => n < state.time));
  });
  button(jumps, '', t(['출발 순간', 'At start']), () => seek(0));
  const next = button(jumps, '', t(['다음 장면', 'Next']), () => {
    seek(marks.find(n => n > state.time));
  });
  const slices = add(controls, 'div', 'pair');
  const displays = [now, hold].map((branch, i) => {
    const column = add(slices, 'div', 'slice');
    add(column, 'h4', '', t(i ? holdLabel : nowLabel));
    const status = add(column, 'p');
    const place = add(column, 'small');
    const progress = add(column, 'progress');
    progress.setAttribute('aria-label', t(i ? holdLabel : nowLabel));
    progress.max = 1;
    return { branch, status, place, progress };
  });
  const events = add(controls, 'details', 'details');
  add(events, 'summary', '', t(['모든 이동 기록 보기', 'Inspect every leg']));
  add(events, 'p', 'muted', t(['항목을 누르면 그 시각으로 이동해요. 소요 시간은 분과 초로 표시해요.',
    'Select an entry to jump there. Durations show minutes and seconds.']));
  const lists = add(events, 'div', 'pair');
  const entries = [now, hold].flatMap((branch, i) => {
    const column = add(lists, 'div', 'ledger');
    add(column, 'h4', '', t(i ? holdLabel : nowLabel));
    return ledger(column, branch, scene, t, seek);
  });
  function seek(time) {
    game.seek(time);
    render();
  }
  function render() {
    const when = clock(scene, state.time);
    stamp.textContent = when;
    slider.value = String(state.time);
    slider.setAttribute('aria-valuetext', when);
    back.disabled = state.time === 0;
    next.disabled = state.time === max;
    for (const { branch, status, place, progress } of displays) {
      const leg = locate(branch, state.time);
      status.textContent = leg ? t(labels[leg.kind]) : t(['장면 종료', 'Scene ended']);
      place.textContent = leg ? t(leg.place) + ' / ' + t(['남은 시간', 'Time left']) + ' ' +
        duration(leg.remaining) : clock(scene, branch.ending);
      progress.value = leg ? leg.fraction : 1;
    }
    for (const { row, leg } of entries) {
      const active = leg.start <= state.time && state.time < leg.end;
      row.setAttribute('aria-current', active ? 'time' : 'false');
    }
  }
  render();
}

function estimates(parent, game, t) {
  const { scene, state } = game;
  const rider = scene.people[state.focus];
  const experiment = add(parent, 'section', 'experiment');
  add(experiment, 'h3', '', t(['걷는 속도가 다르다면', 'What if the walking pace changed?']));
  const speed = group(experiment, 'paces', t(['걷기 속도', 'Walking pace']));
  const labels = [
    ['15% 느리게', '15% slower'], ['기준 속도', 'Original pace'], ['15% 빠르게', '15% faster']
  ];
  add(experiment, 'p', 'muted', t(['세 사람의 모든 도보 구간에 같은 비율을 적용해요. 저장되는 선택은 그대로예요.',
    'Applies to all walks for all three people. It leaves your decision unchanged.']));
  const assumptions = add(experiment, 'details', 'details');
  add(assumptions, 'summary', '', t(['추정에 쓴 조건', 'How these estimates work']));
  const speedText = (rider.speed * state.pace / 10000).toFixed(2) + ' m/s';
  const { signal } = scene;
  add(assumptions, 'p', '', t(rider.label) + ' / ' + speedText + ' / ' +
    t(['첫 버스 간격', 'Bus interval']) + ' ' + duration(scene.interval));
  add(assumptions, 'p', '', t(scene.crossing) + ' / ' +
    t(['신호 주기', 'Signal cycle']) + ' ' + duration(signal.period) + ' / ' +
    t(['초록불', 'Green']) + ' ' + duration(signal.green));
  add(assumptions, 'p', '', t(['도보 시간은 초 단위로 올려요. 첫 승차 준비 3초, 환승 준비 5초를 더해요. 준비를 마친 순간에 떠나는 버스도 탈 수 있어요.',
    'Walks round up to whole seconds. Allow 3 seconds to board from the street and 5 to transfer. Arriving ready exactly at departure counts.']));
  add(assumptions, 'p', '', t(['교차로 하나만 반영했어요. 다음 버스는 원래 시간표대로 오고 혼잡과 날씨에 따른 변화는 생략했어요. +1은 자정을 넘긴 다음 날이에요.',
    'One traffic light is modeled. Later buses keep their schedules. Crowding and weather delays are omitted. +1 marks the next day.']));
  return { speed, labels };
}

export function results(page, game, t, repaint, finish) {
  if (game.diary.open) return diary(page, game, t, repaint, labels);
  const { scene, state, result } = game;
  const rider = scene.people[state.focus];
  const overview = add(page, 'section', 'overview');
  const intro = add(overview, 'div', 'bar');
  const title = add(intro, 'h3', '', t(['세 사람의 도착 예상', 'Three estimated arrivals']));
  title.tabIndex = -1;
  if (state.pace !== 100) {
    add(overview, 'p', 'warning', t(['걷기 속도 변경 중', 'Adjusted walking pace']) + ' ' + state.pace + '%');
  }
  const replay = button(intro, 'replay', t(['다시 선택', 'Choose again']), () => {
    game.replay();
    repaint('person');
  });
  replay.title = t(['대화로 돌아가서 다른 선택 해 보기', 'Return to the conversation to try another choice']);
  button(intro, 'diary-open', t(['세 사람의 동시 일기', 'One clock, three diaries']), () => {
    game.updateDiary({ ...game.diary, open: true });
    repaint('results');
  });
  const headings = add(overview, 'div', 'headings');
  add(headings, 'span', '', t(['시점 선택', 'Follow']));
  add(headings, 'span', '', t(nowLabel));
  add(headings, 'span', '', t(holdLabel));
  const people = group(overview, 'travelers', t(['다른 사람의 저녁 보기', 'See another evening']));
  scene.people.forEach((person, i) => {
    const outcomes = game.sync.pairs[i];
    const key = button(people, 'traveler', '', () => {
      if (game.focus(i)) repaint('traveler');
    });
    pressed(key, i === state.focus);
    const a = clock(scene, outcomes.now.arrival);
    const b = clock(scene, outcomes.hold.arrival);
    key.setAttribute('aria-label', [t(person.label), t(nowLabel), a, t(holdLabel), b].join(', '));
    add(key, 'span', '', t(person.label));
    add(key, 'span', '', a);
    add(key, 'span', '', b);
  });
  const focus = add(page, 'section', 'compare');
  add(focus, 'h3', '', t(rider.label) + ' / ' + t(rider.destination));
  add(focus, 'p', 'muted', t(['만날 수 있는 시간', 'Meeting window']) + ' ' +
    clock(scene, rider.open) + ' ~ ' + clock(scene, rider.close));
  const branches = add(focus, 'div', 'pair');
  lane(branches, result.now, !state.hold, false, scene, t);
  lane(branches, result.hold, state.hold, true, scene, t);
  const cause = add(focus, 'p', 'cause');
  add(cause, 'strong', '', timeDifference(t, result.hold.arrival - result.now.arrival));
  add(cause, 'span', '', reason(game, t));
  const nav = add(focus, 'div', 'actions');
  button(nav, 'another', t(['다음 사람', 'Next person']), () => {
    game.focus((state.focus + 1) % 3);
    repaint('traveler');
  });
  button(nav, 'finish', t(['이 시점으로 기록', 'Save this view']), finish);
  timeline(page, game, t);
  const { speed, labels: paceNames } = estimates(page, game, t);
  speeds.forEach((value, i) => {
    const choice = button(speed, 'pace', t(paceNames[i]), () => {
      if (game.speed(value)) repaint('pace');
    });
    pressed(choice, state.pace === value);
  });
  return title;
}
