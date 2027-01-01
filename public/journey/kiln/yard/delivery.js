import { button, element } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { yard, neighbour, commands, probe, address, green } from './routes.js';
import { codec, blank, limit, directions, replay, play } from './guide.js';
import { courtyard } from './courtyard.js';

export function delivery(root, t, book, index, shelf, guests) {
  const map = yard(book.order, index);
  const solve = directions(map);
  const par = solve(map.initial).length;
  const archive = book.row ? shelf(book, 'yard', codec) : null;
  const key = book.order.key + '/' + index;
  if (!archive && !guests.has(key)) guests.set(key, blank());
  const record = archive ? archive.data[book.state.selected][index] : guests.get(key);
  element('strong', root, t(...map.street.title));
  element('p', root, t(...map.street.story));
  element('p', root, t('금색 테두리의 목적지에 짐칸을 올리세요. 화살표는 손잡이입니다. 좌우로 돌릴 때는 대각선 모서리도 비어 있어야 합니다.',
    'Land the cargo on each gold square. The arrow is the handle. To turn, also clear the outside corner.'));
  if (index) element('p', root, t('신호는 한 수마다 바뀝니다. 원은 진입 가능, 가위표는 진입 금지입니다. 이미 안에 있다면 나가거나 기다릴 수 있습니다.',
    'Signals advance every move. Enter on circles, stop at crosses. You may exit or wait if already inside.'));
  const targets = element('strong', root);
  const canvas = element('canvas', root);
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight Space');
  const paint = courtyard(canvas, map, book.order.glaze);
  const status = element('div', root, null, 'kc-status');
  status.setAttribute('role', 'status');
  const controls = element('div', root, null, 'kc-tools kc-yard-controls');
  const symbols = ['↑', '↓', '↶', '↷', 'Ⅱ'];
  const actions = commands.map((label, i) => {
    const key = button(controls, symbols[i], () => move(i));
    key.setAttribute('aria-label', t(...label));
    return key;
  });
  element('small', root, commands.slice(0, index ? 5 : 4)
    .map((label, i) => symbols[i] + ' ' + t(...label)).join(' / '));
  actions[4].hidden = !index;
  const tips = element('p', root);
  tips.setAttribute('role', 'status');
  const tools = element('div', root, null, 'kc-tools kc-yard-tools');
  const back = button(tools, t('무르기', 'Undo'), () => move('back'));
  const redo = button(tools, t('다시 하기', 'Redo'), () => move('redo'));
  const suggest = button(tools, t('골목 길잡이', 'Alley guide'), () => {
    const route = solve(current.state);
    if (!route || record.path.length + route.length > limit) {
      tips.textContent = t('남은 수가 부족합니다. 몇 수 되돌리세요.', 'Too few moves left. Undo a few steps.');
      back.focus();
      return;
    }
    const id = Number(route[0]);
    tips.textContent = t(...commands[id]) + t(' / 남은 최단 거리 ', ' / Fewest remaining moves ') + route.length;
    actions[id].classList.add('kc-guide');
    actions[id].focus({ preventScroll: true });
    const viewport = root.closest('dialog');
    if (viewport && viewport.clientHeight >= canvas.clientHeight + 180) {
      canvas.scrollIntoView({ block: 'start' });
    } else actions[id].scrollIntoView({ block: 'center' });
  });
  const reset = button(tools, t('골목 처음부터', 'Restart alley'), () => move('clear'));
  const trail = button(tools, t('이동 흔적', 'Show tracks'), () => {
    showTrail = !showTrail;
    draw();
  });
  const compare = button(tools, t('최고 기록 겹치기', 'Overlay best run'), () => {
    showBest = !showBest;
    draw();
  });
  const recordLine = element('small', root);
  const signals = element('div', root, null, 'kc-yard-signals');
  const barriers = element('div', root);
  const ending = element('p', root, null, 'kc-card kc-yard-end');
  const warning = element('small', root);
  element('small', root, t('지도에 초점을 두고 방향키로 조작합니다. 스페이스로 신호를 기다립니다.',
    'Focus the map to drive with arrow keys. Space waits at a signal.'));
  let current, showTrail = false, showBest = false;

  canvas.onkeydown = event => {
    const id = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(event.key);
    if (id < 0 || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat && !actions[id].disabled) move(id);
  };

  function move(action) {
    if (!play(map, record, action)) return;
    archive?.commit();
    draw();
  }

  function draw() {
    current = replay(map, record.path);
    const { state, done } = current;
    const { cart, dir, served, phase } = state;
    const steps = record.path.length;
    const ghost = record.best && showBest ? replay(map, record.best).frames[Math.min(record.best.length, steps)] : null;
    paint(state, ghost, showTrail ? current.frames : null);
    targets.textContent = map.stops.map((id, i) => (i < served ? '✓' : i === served ? '▶' : '') +
      (i + 1) + ' ' + address(id)).join(' → ');
    status.textContent = t('짐칸 ', 'Cargo ') + address(cart) + t(' / 손잡이 ', ' / Handle ') +
      address(neighbour(cart, dir)) + t(' / 배달 ', ' / Delivered ') + served + '/' + map.stops.length;
    canvas.setAttribute('aria-label', status.textContent + ' / ' + targets.textContent);
    recordLine.textContent = t('이동 ', 'Moves ') + steps + '/' + limit + t(' / 최단 ', ' / Par ') + par +
      t(' / 내 최고 ', ' / My best ') + (record.best.length || '-') +
      (ghost ? t(' / 최고 기록 짐칸 ', ' / Best run cargo ') + address(ghost.cart) : '');
    ending.hidden = !done;
    ending.textContent = done ? t(...map.street.ending) + (steps === par ? t(' 최단 기록!', ' Fastest possible!') : '') : '';
    tips.textContent = steps === limit && !done ? t('이동 한도입니다. 무르거나 처음부터 시작하세요.',
      'Move limit reached. Undo or restart.') : steps ? t('마지막 조작 ', 'Last move ') + t(...commands[Number(record.path.at(-1))]) : '';
    const reasons = {
      red: t('진입 금지', 'Red signal'), edge: t('지도 끝', 'Map edge'), wall: t('지붕에 닿음', 'Roof in the way'),
    };
    const unavailable = [];
    actions.forEach((item, i) => {
      const { next, reason, cell } = probe(map, state, i);
      item.disabled = !next || steps >= limit;
      item.classList.remove('kc-guide');
      const why = reasons[reason];
      item.title = t(...commands[i]) + (why ? ' / ' + why : '');
      if (why) unavailable.push(item.title + (cell == null ? '' : ' ' + address(cell)));
    });
    barriers.textContent = unavailable.join(', ');
    const schedule = [];
    map.tiles.forEach((tile, cell) => {
      if (!/^[0-3]$/.test(tile)) return;
      schedule.push(address(cell) + ' ' + [0, 1, 2, 3].map(n => green(tile, phase + n) ? '○' : '×').join(''));
    });
    signals.textContent = index ? t('현재부터 네 수 ', 'Next four signals including now ') + schedule.join(' / ') : '';
    trail.setAttribute('aria-pressed', String(showTrail));
    compare.setAttribute('aria-pressed', String(showBest));
    compare.disabled = !record.best;
    back.disabled = !steps;
    reset.disabled = !steps && !record.future;
    redo.disabled = !record.future;
    suggest.disabled = done || steps === limit;
    notice(warning, t, archive?.mode ?? 'temporary');
  }
  draw();
}
