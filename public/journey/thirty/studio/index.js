import { clock, duration } from '../people/journey.js';
import { production } from './session.js';
import { modes, reasons } from './planner.js';
import { tones, chart } from './chart.js';
import { styles } from './style.js';

function add(parent, tag, kind, text) {
  const el = document.createElement(tag);
  if (kind) el.className = 'ts-studio-' + kind;
  if (text != null) el.textContent = text;
  parent.append(el);
  return el;
}

function button(parent, kind, label, action) {
  const key = add(parent, 'button', kind, label);
  key.type = 'button';
  key.addEventListener('click', action);
  return key;
}

function pressed(el, yes) {
  el.setAttribute('aria-pressed', String(yes));
}

function summary(parent, label, value) {
  const row = add(parent, 'div', 'summary');
  add(row, 'span', '', label);
  const field = add(row, 'strong', '', value);
  return field;
}

export function mount({ root, level, hold, en, data, save, finish, exit }) {
  const game = production(level, hold, data, save);
  const t = pair => pair[en ? 1 : 0];
  const { station } = game;
  const { scene, show, riders } = station;
  const time = offset => clock(scene, offset);
  const period = ([a, b]) => time(a) + ' ~ ' + time(b);
  const page = add(root, 'section');
  page.className = 'ts-studio';
  page.lang = en ? 'en' : 'ko';
  let guided = null, closed = false;
  add(page, 'style', '', styles);
  const head = add(page, 'div', 'summary');
  add(head, 'h3', '', t(['동네 라디오 생방송', 'Neighborhood radio']));
  add(head, 'strong', '', time(hold ? 30 : 0) + ' / ' +
    (hold ? t(['30초 기다리기', 'Wait 30 seconds']) : t(['바로 출발', 'Leave now'])));
  add(page, 'p', 'intro', t(['가상 편성실입니다. 세 승객이 약속 상대와 만났을 때 한 팀씩 전화로 연결하세요. 방송 채널은 하나예요.',
    'A fictional studio. Connect each traveler and their host by phone when they meet. You have one live channel.']));
  if (game.readOnly) add(page, 'p', 'issue', t(['이 초안은 읽기 전용이에요.', 'This draft is read-only.']));
  const tabs = add(page, 'div', 'tabs');
  const guests = riders.map(({ person }, i) => {
    const key = button(tabs, 'guest', '', () => change(() => game.focus(i)));
    key.style.setProperty('--tone', tones[i]);
    add(key, 'b', '', (i + 1) + ' ' + t(person.label));
    return { key, detail: add(key, 'small') };
  });
  const columns = add(page, 'div', 'columns');
  const editor = add(columns, 'section', 'editor');
  const host = add(editor, 'h4');
  const quote = add(editor, 'blockquote');
  const arrival = summary(editor, t(['승객 도착 예상', 'Estimated arrival']));
  const original = summary(editor, t(['원래 만남', 'Original meeting']));
  const picker = add(editor, 'div', 'modes');
  const modesList = modes.map((name, i) =>
    button(picker, 'mode', t(name), () => change(() => game.mode(i))));
  const effect = add(editor, 'p', 'effect');
  const location = add(editor, 'p', 'location');
  const windowText = summary(editor, t(['시작 가능', 'Start window']));
  const length = summary(editor, t(['방송 길이', 'On air']));
  const times = add(editor, 'div', 'stepper');
  const earlier = button(times, 'earlier', '-30 s', () => shift(-1));
  const start = add(times, 'strong');
  const later = button(times, 'later', '+30 s', () => shift(1));
  const range = add(editor, 'input', 'range');
  range.type = 'range';
  range.step = '1';
  range.min = '0';
  range.setAttribute('aria-label', t(['통화 시작 시각', 'Call start time']));
  range.addEventListener('input', () => change(() => game.time(range.valueAsNumber)));
  const impact = add(editor, 'p', 'impact');
  const notice = add(editor, 'p', 'notice');
  notice.setAttribute('role', 'status');
  const tools = add(editor, 'div', 'tools');
  const hint = button(tools, 'hint', t(['조율 힌트', 'Suggest']), () => {
    guided = game.hint();
    render();
  });
  const book = button(tools, 'apply', t(['일정에 넣기', 'Book slot']), () => {
    change(() => game.book());
    if (game.result) complete.focus();
  });
  const monitor = add(columns, 'section', 'monitor');
  add(monitor, 'h4', '', t(['편성 미리 보기', 'Proposed running order']));
  const drawing = add(monitor, 'div', 'chart');
  add(monitor, 'small', '', t(['삼각형은 도착, 가는 선은 시작 가능 시간, 흰 테두리는 제안이에요. 붉은 세로줄은 고정 방송입니다.',
    'Triangles mark arrivals. Thin lines mark start windows. White borders show your proposal. The red band is fixed airtime.']));
  add(monitor, 'p', 'bulletin', t(show.feature) + ' / ' + period(show.blackout));
  add(monitor, 'p', 'muted', t(['팀 사이 준비 시간', 'Guest changeover']) + ' ' + duration(show.changeover) + ' / ' +
    t(['이동 장비 한 팀만', 'Field kit for one team only']));
  const issues = add(monitor, 'div', 'issues');
  const pinned = add(monitor, 'p', 'pinned');
  const confirmed = add(monitor, 'div', 'confirmed');
  const count = add(confirmed, 'h4');
  const schedule = add(confirmed, 'ol');
  const cost = add(confirmed, 'strong');
  const actions = add(monitor, 'div', 'actions');
  const undo = button(actions, 'undo', t(['무르기', 'Undo']), () => change(() => game.undo()));
  const redo = button(actions, 'redo', t(['다시 실행', 'Redo']), () => change(() => game.redo()));
  const clear = button(actions, 'clear', t(['비우기', 'Clear']), () => change(() => game.reset()));
  const complete = button(monitor, 'finish', t(['편성 확정', 'Confirm schedule']), () => {
    if (closed || !game.result) return;
    closed = true;
    finish(game.result);
  });
  const help = add(page, 'details', 'help');
  add(help, 'summary', '', t(['조율과 시간 계산법', 'How to schedule and count time']));
  for (const pair of [
    ['사람을 고르고 약속 방식과 시각을 정하세요. 일정에 넣기를 누르기 전까지는 미리 보기예요. 다른 팀과 겹쳐도 일단 넣고 다시 조정할 수 있어요.',
      'Choose a person, arrangement and time. Changes are previews until booked. You can temporarily overlap teams, then revise them.'],
    ['원래 약속에는 처음 만날 곳을 써요. 다시 약속은 상대가 내준 다음 시간이에요. 이동 녹음은 승객이 가까운 곳으로 더 걸어가 짧게 통화해요.',
      'Original keeps the planned place. Reschedule uses the host’s next window. For a field recording, walk further to a nearby spot and make a shorter call.'],
    ['통화는 만남 가능 시간 안에 시작하면 돼요. 서로 다른 두 팀 사이에 준비 시간을 남겨요. 고정 방송은 준비 시간에 나가도 됩니다.',
      'The call must start inside its window. Separate two teams by the changeover time. A bulletin can play during changeover.'],
    ['승객이 도착하고 원래 약속 시간이 열린 뒤부터 방송 시작까지가 추가 대기예요. 이동 녹음을 위한 걸음도 이 시간 안에 포함돼요.',
      'Extra waiting starts once the passenger has arrived and the original window has opened. It includes any walk to a field location.'],
    ['원래 만남 마감보다 늦게 시작하면 초과한 만큼 상대방 일정도 밀려요. 기록은 세 팀의 추가 대기와 상대 지연을 초로 더한 값이에요. +1은 다음 날이에요.',
      'Starting after the original closing time delays the host by that difference. Your record sums extra waiting and host delays for all three teams in seconds. +1 marks the next day.'],
    ['힌트는 세 팀을 다시 조율했을 때 총 지연이 가장 짧아지는 배치 중 하나를 제안해요. 실제 방송이나 대중교통 정보가 아닌 가상 시뮬레이션이에요.',
      'A hint suggests one booking in a shortest-delay schedule after rearranging all three teams. The radio and travel schedules are fictional.']
  ]) add(help, 'p', '', t(pair));
  button(page, 'exit', t(['목록으로', 'Back to stories']), () => {
    if (closed) return;
    closed = true;
    exit();
  });

  function change(work) {
    if (closed) return;
    guided = null;
    work();
    render();
  }
  function shift(amount) {
    change(() => game.time(game.choices.indexOf(game.item) + amount));
  }
  function render() {
    const { rider, item, who, choices, current, preview, remaining } = game;
    guests.forEach(({ key, detail }, i) => {
      pressed(key, i === who);
      const entry = current.items[i];
      detail.textContent = entry ? time(entry.start) : t(['미정', 'Not booked']);
    });
    host.textContent = t(rider.host.host);
    quote.textContent = t(rider.host.quote);
    quote.style.borderColor = tones[who];
    arrival.textContent = time(rider.trip.arrival);
    original.textContent = period([rider.person.open, rider.person.close]);
    modesList.forEach((key, i) => pressed(key, i === item.mode));
    if (item.mode === 0) effect.textContent = t(['원래 장소에서 두 사람이 이야기를 나눠요.',
      'Meet for the full conversation at the original destination.']);
    if (item.mode === 1) effect.textContent = t(rider.host.effect);
    if (item.mode === 2) effect.textContent = t(['이동 장비를 가져가 1분만 녹음해요. 더 걷는 거리',
      'Reserve the portable kit for a one-minute call. Extra walk']) + ' ' + rider.host.meters + ' m / ' + duration(item.extraWalk);
    location.textContent = t(item.mode === 2 ? rider.host.place : rider.person.destination) + ' / ' +
      t(['현장 도착', 'On site']) + ' ' + time(item.ready);
    windowText.textContent = period(rider.windows[item.mode]);
    length.textContent = duration(item.end - item.start);
    const index = choices.indexOf(item);
    earlier.disabled = index === 0;
    later.disabled = index === choices.length - 1;
    start.textContent = time(item.start);
    range.max = String(choices.length - 1);
    range.value = String(index);
    range.disabled = choices.length <= 1;
    range.setAttribute('aria-valuetext', start.textContent);
    impact.textContent = t(['추가 대기', 'Extra wait']) + ' ' + duration(item.wait) + ' / ' +
      t(['상대 지연', 'Host delay']) + ' ' + duration(item.delay);
    if (game.full) notice.textContent = t(['기록이 가득 찼어요. 무르기를 눌러요.', 'History full. Use Undo.']);
    else if (guided) notice.textContent = t(['추천 시간이에요. 전체 조율 후 최단 지연',
      'Suggested slot. Minimum delay after all changes']) + ' ' + duration(guided.seconds);
    else if (item.issue) notice.textContent = t(reasons[item.issue]);
    else if (game.canBook) notice.textContent = t(['미리 보는 중이에요. 일정에 넣어 확정하세요.',
      'Preview only. Book this slot to keep it.']);
    else notice.textContent = t(['이미 편성한 시간이에요.', 'This slot is booked.']);
    book.disabled = !game.canBook;
    hint.disabled = game.full || (current.complete && current.seconds === game.optimal);
    chart(drawing, game);
    issues.replaceChildren();
    for (const { ids, reason } of preview.issues) {
      const people = ids.map(i => t(riders[i].person.label)).join(' + ');
      add(issues, 'p', '', people + ' / ' + t(reasons[reason]));
    }
    pinned.textContent = remaining ?
      t(['이 시각을 고정한 최소 지연', 'Best delay keeping this slot']) + ' ' + duration(remaining.seconds) :
      t(['이 시각을 고정하면 세 팀을 모두 연결할 수 없어요.', 'This slot prevents a full schedule.']);
    count.textContent = t(['확정한 팀', 'Booked']) + ' ' + current.placed + '/3 / ' +
      t(['조율 횟수', 'Moves']) + ' ' + game.moves;
    schedule.replaceChildren();
    const booked = current.items.filter(Boolean).sort((a, b) => a.start - b.start);
    for (const slot of booked) {
      const row = add(schedule, 'li', '', t(riders[slot.who].person.label) + ' / ' +
        period([slot.start, slot.end]) + ' / ' + t(modes[slot.mode]));
      row.style.color = tones[slot.who];
    }
    if (current.issues.length) cost.textContent = t(['확정한 편성의 충돌을 조정하세요.', 'Resolve the booked conflicts.']);
    else cost.textContent = t(['현재 지연 합계', 'Booked delay']) + ' ' + duration(current.seconds) +
      (current.complete && current.seconds === game.optimal ? ' / ' + t(['최단 지연', 'Minimum delay']) : '');
    undo.disabled = clear.disabled = !game.moves;
    redo.disabled = !game.canRedo;
    complete.hidden = !game.result;
  }
  render();
  return () => {
    closed = true;
    page.remove();
  };
}
