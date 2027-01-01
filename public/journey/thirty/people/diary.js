import { add, button, group, pressed, nowLabel, holdLabel } from './elements.js';
import { clock, duration } from './journey.js';
import { adjacent, category, findMoment, instant, matches, prompts } from './sync.js';

const colors = { foot: '#f4cc87', bus: '#8bb8f4', wait: '#c1a5f7', visit: '#82e1bc' };
const tasks = [
  ['동승', 'Together'], ['환승', 'Connection'], ['만남', 'Encounter']
];
const modes = ['now', 'hold'];

function svg(parent, tag, attrs, text) {
  const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
  if (text != null) item.textContent = text;
  parent.append(item);
  return item;
}

function strips(parent, sync) {
  const art = svg(parent, 'svg', { 'aria-hidden': 'true', viewBox: '0 0 388 154', focusable: 'false' });
  const x = n => 39 + n * 336 / sync.end;
  const dots = [];
  for (let who = 0; who < 3; who++) {
    for (const [branch, mode] of modes.entries()) {
      const trip = sync.pairs[who][mode];
      const y = 15 + 48 * who + 19 * branch;
      const name = String(who + 1) + (mode === 'now' ? 'A' : 'B');
      svg(art, 'text', { x: 7, y: y + 4, 'font-size': 13, fill: '#e4effb' }, name);
      svg(art, 'rect', { x: x(0), y: y - 5, width: 336, height: 10, rx: 3, fill: '#2e4359' });
      const track = svg(art, 'g', { opacity: mode === 'now' ? 1 : .78 });
      for (const leg of trip.legs) {
        svg(track, 'rect', {
          x: x(leg.start), y: y - 6, width: Math.max(.5, x(leg.end) - x(leg.start)),
          height: 12, rx: 1, fill: colors[category(leg.kind)]
        });
      }
      const arrival = x(trip.arrival);
      svg(art, 'path', { d: 'M' + (arrival - 1.6) + ' ' + (y - 7) + 'h3.2v14h-3.2Z', fill: '#0a1727' });
      dots.push({ trip, dot: svg(art, 'circle', { cy: y, r: 4, stroke: '#162434', 'stroke-width': 1.5, fill: 'white' }) });
    }
  }
  const head = svg(art, 'line', { y1: 1, y2: 150, stroke: '#fff', 'stroke-width': 1.6 });
  return second => {
    head.setAttribute('x1', x(second));
    head.setAttribute('x2', x(second));
    for (const { dot, trip } of dots) {
      dot.setAttribute('cx', x(Math.min(trip.ending, second)));
      dot.setAttribute('opacity', second >= trip.ending ? .4 : 1);
    }
  };
}

function readout(traveler, scene, t, labels) {
  const { leg, meters, ending } = traveler;
  if (!leg) return t(['장면 종료', 'Scene ended']) + ' ' + clock(scene, ending);
  const remaining = meters ? meters + ' m' : duration(leg.remaining);
  const place = t(leg.place);
  const moving = ['firstRide', 'ride', 'transfer', 'approach', 'walk'].includes(leg.kind);
  return t(labels[leg.kind]) + ' / ' + (moving ? '→ ' : '') + place + ' / ' + remaining;
}

export function diary(parent, game, t, repaint, labels) {
  const { scene, sync } = game;
  const header = add(parent, 'div', 'bar');
  const heading = add(header, 'h3', '', t(['세 사람의 동시 일기', 'One clock, three diaries']));
  heading.tabIndex = -1;
  function close() {
    game.updateDiary({ ...game.diary, open: false });
    repaint('results');
  }
  button(header, 'diary-close', t(['비교로 돌아가기', 'Back to comparison']), close);
  add(parent, 'p', 'muted', t(['A는 바로 출발, B는 30초 대기예요. 세 사람의 시각을 함께 움직여 장면 세 개를 기록해 보세요.',
    'A leaves now. B waits 30 seconds. Move one clock for all three people and collect three moments.']));
  const columns = add(parent, 'div', 'synchronized');
  const player = add(columns, 'div', 'player');
  const status = add(player, 'div', 'bar');
  const time = add(status, 'output', 'clock');
  add(status, 'span', 'muted', t(['걷는 속도', 'Walking pace']) + ' ' + sync.pace + '%');
  const move = strips(player, sync);
  const legend = add(player, 'div', 'legend');
  for (const [key, value] of [
    ['foot', ['걷기', 'Walk']], ['bus', ['승차', 'Ride']],
    ['wait', ['대기', 'Wait']], ['visit', ['뒷이야기', 'Final scene']]
  ]) {
    const item = add(legend, 'span', '', '▰ ' + t(value));
    item.style.color = colors[key];
  }
  const slider = add(player, 'input', 'scrub');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(sync.end);
  slider.step = '1';
  slider.setAttribute('aria-label', t(['여섯 경로를 같은 시각으로 맞추기', 'Move all six routes to the same time']));
  slider.addEventListener('input', () => update({ time: slider.valueAsNumber }));
  const controls = add(player, 'div', 'jumps');
  const previous = button(controls, 'diary-prev', t(['이전 변화', 'Previous']), () => {
    update({ time: adjacent(sync, game.diary.time, -1) });
  });
  button(controls, 'diary-first', t(['첫 순간', 'Start']), () => update({ time: 0 }));
  const next = button(controls, 'diary-next', t(['다음 변화', 'Next']), () => {
    update({ time: adjacent(sync, game.diary.time, 1) });
  });

  const count = add(player, 'h4');
  const tabs = group(player, 'jumps', t(['일기 주제', 'Diary prompts']));
  const keys = tasks.map((name, goal) => button(tabs, 'diary-goal', t(name), () => {
    update({ goal, time: game.diary.pins[goal] ?? game.diary.time });
  }));
  const request = add(player, 'p', 'prompt');
  const hints = add(player, 'div', 'actions');
  button(hints, 'diary-find', t(['해당 순간 찾기', 'Find a moment']), () => {
    const { goal, time } = game.diary;
    update({ time: findMoment(sync, goal, time) });
  });
  const mark = button(hints, 'diary-pin', t(['장면 기록', 'Pin moment']), () => {
    const { goal, pins, time } = game.diary;
    const copy = pins.slice();
    copy[goal] = time;
    const missing = copy.indexOf(null);
    update({ pins: copy, goal: missing < 0 ? goal : missing });
  });
  const message = add(player, 'p', 'diary-msg');
  message.setAttribute('role', 'status');
  const right = add(columns, 'div', 'moments');
  const head = add(right, 'div', 'pair');
  add(head, 'h4', '', 'A / ' + t(nowLabel));
  add(head, 'h4', '', 'B / ' + t(holdLabel));
  const rows = scene.people.map((rider, who) => {
    const title = add(right, 'h4', 'who', (who + 1) + ' ' + t(rider.label));
    const details = add(right, 'div', 'pair');
    const boxes = modes.map(() => add(details, 'p', 'moment'));
    return { title, boxes };
  });
  add(right, 'p', 'muted', t(['화살표는 가는 방향이에요. 숫자는 구간에 남은 거리 또는 시간이에요. 검은 눈금은 도착 시각이에요.',
    'Arrows mark destinations. Numbers show distance or time left on this leg. A dark tick marks arrival.']));
  const pinList = add(parent, 'div', 'diary-notes');
  const notes = tasks.map((name, goal) => {
    const line = button(pinList, 'diary-note', '', () => {
      update({ goal, time: game.diary.pins[goal] });
      slider.focus();
    });
    return { line, name };
  });
  add(parent, 'p', 'muted', t(['속도별로 다른 일기가 기록돼요. 이 이야기 초안을 마칠 때까지만 장면이 남아요.',
    'Each walking pace has its own diary. Pins stay with this draft until you finish the story.']));

  function update(change) {
    if (!game.updateDiary({ ...game.diary, ...change })) return;
    paint();
  }
  function paint() {
    const current = game.diary;
    const second = current.time;
    const snapshot = instant(sync, second);
    const found = matches(snapshot, current.goal);
    const amount = current.pins.filter(n => n !== null).length;
    const exact = clock(scene, second);
    time.textContent = exact;
    slider.value = String(second);
    slider.setAttribute('aria-valuetext', exact);
    previous.disabled = second === 0;
    next.disabled = second === sync.end;
    move(second);
    count.textContent = t(['기록한 장면', 'Moments pinned']) + ' ' + amount + '/3';
    keys.forEach((key, i) => {
      pressed(key, current.goal === i);
      key.textContent = (current.pins[i] !== null ? '✓ ' : '') + t(tasks[i]);
    });
    request.textContent = t(prompts[current.goal]);
    mark.disabled = !found || current.pins[current.goal] === second;
    mark.textContent = current.pins[current.goal] === null ?
      t(['장면 기록', 'Pin moment']) : t(['기록 바꾸기', 'Replace pin']);
    if (amount === 3) {
      message.textContent = t(['세 장면을 모았어요. 아래 기록을 눌러 그때로 돌아가요.',
        'All three moments found. Select a pin below to revisit it.']);
    } else if (found) {
      message.textContent = t(['이 순간을 기록할 수 있어요.', 'You can pin this moment.']);
    } else {
      message.textContent = t(['시각을 옮겨 일치하는 장면을 찾아요.', 'Move the clock to find a match.']);
    }
    rows.forEach(({ boxes }, i) => {
      modes.forEach((mode, branch) => {
        const box = boxes[branch];
        const state = snapshot.rows[i][mode];
        const isMatch = snapshot.matches[current.goal][mode].includes(i);
        box.classList.toggle('match', isMatch);
        box.style.borderLeftColor = state.leg ? colors[category(state.leg.kind)] : '#485d76';
        box.textContent = (isMatch ? '✓ ' : '') + readout(state, scene, t, labels);
      });
    });
    notes.forEach(({ line, name }, goal) => {
      const pinned = current.pins[goal];
      line.hidden = pinned === null;
      if (pinned === null) return;
      const entry = instant(sync, pinned).matches[goal];
      const people = modes.map((mode, i) => entry[mode].length ?
        (i ? 'B ' : 'A ') + entry[mode].map(n => t(scene.people[n].label)).join(', ') : '');
      line.textContent = [t(name), clock(scene, pinned), ...people].filter(Boolean).join(' / ');
    });
  }
  paint();
  return heading;
}
