import { notice } from '../journal/archive.js';
import { lights, lightRound } from '../journal/lights.js';
import { button, element } from '../../directory-controls.js';
import { vessel } from '../vessel.js';
import { names, expose, switchAt } from './light.js';
import { floor, marks } from './floor.js';

const instructions = [
  ['거울 하나를 누르면 반사 방향이 바뀝니다.', 'Press a mirror to turn it.'],
  ['누른 번호와 다음 번호가 함께 돌아갑니다. 마지막 번호는 혼자 돕니다.',
    'A switch turns its mirror and the next number. The last one turns alone.'],
  ['누른 번호에서 두 칸과 다섯 칸 뒤의 거울도 돕니다. 끝에서 다시 1번으로 이어집니다.',
    'The mirrors two and five numbers ahead also turn. Count past the end from 1.'],
];

export function gallery(root, t, name, shelf) {
  const rooms = element('div', root, null, 'kc-tools kc-orders kc-halls');
  const tabs = names.map((pair, i) => button(rooms, t(...pair), () => enter(book, i)));
  const heading = element('strong', root);
  element('small', root, t('같은 글자의 조명과 작품을 이으세요. 다른 빛이 섞이면 안 됩니다.',
    'Match each lamp to its letter. Keep other light off that piece.'));
  const brief = element('p', root, null, 'kc-brief');
  const board = element('div', root, null, 'kc-floor');
  const canvas = element('canvas', board);
  canvas.width = canvas.height = 640;
  canvas.setAttribute('role', 'img');
  const controls = element('div', root, null, 'kc-tools kc-lights');
  const undo = button(controls, t('뒤로', 'Undo'), () => {
    if (!round.done.length) return;
    const id = round.done.pop();
    round.later.push(id);
    round.mask = switchAt(round.room, round.mask, id);
    draw();
  });
  const redo = button(controls, t('다시', 'Redo'), () => {
    if (!round.later.length) return;
    turn(round.later.pop(), true);
  });
  const hint = button(controls, t('힌트', 'Hint'), () => draw(true));
  const reset = button(controls, t('초기 배치', 'Restart'), () => {
    round.mask = round.start;
    round.done = [];
    round.later = [];
    draw();
  });
  const count = element('div', root, null, 'kc-status');
  const status = element('div', root, null, 'kc-status kc-opened');
  status.setAttribute('role', 'status');
  const visit = element('div', root, null, 'kc-tour');
  const tour = element('div', visit, null, 'kc-tools kc-orders');
  const exhibits = marks.map((letter, i) => button(tour, letter, () => display(i)));
  const picture = element('canvas', visit);
  picture.setAttribute('role', 'img');
  const caption = element('p', visit, null, 'kc-brief');
  const details = element('details', root);
  element('summary', details, t('빛의 경로와 거울 위치', 'Beam paths and mirror positions'));
  const paths = element('div', details);
  const saved = element('small', root, null, 'kc-save-state');
  let archive;
  let book, round, mirrors;

  function display(id) {
    const piece = book.orders[id];
    const owned = book.state.pages[id].best;
    const title = t(...piece.form.title);
    exhibits.forEach((el, i) => el.setAttribute('aria-pressed', String(i === id)));
    picture.setAttribute('aria-label', title);
    vessel(picture, piece, piece.form.shape, [0, 0, 0], piece.glaze, Math.PI * id / 4);
    caption.textContent = title + (owned ? t(' / 내 작품', ' / Mine') : t(' / 대여', ' / Loan')) +
      ' / ' + t(...piece.form.reply);
  }

  function enter(current, mode) {
    book = current;
    archive = shelf(book, 'gallery', lights);
    const session = archive.data;
    session.mode = mode ?? session.mode;
    round = session.slots[session.mode] ??= lightRound(book, session.mode);
    const { room } = round;
    heading.textContent = name(book.row);
    brief.textContent = t(...instructions[room.mode]);
    board.replaceChildren(canvas);
    mirrors = room.glass.map(([x, y], i) => {
      const key = button(board, '', () => turn(i, false));
      key.style.left = (x + 1) * 12.5 + '%';
      key.style.top = (y + 1) * 12.5 + '%';
      return key;
    });
    draw();
  }

  function turn(i, repeat) {
    const mask = switchAt(round.room, round.mask, i);
    if (mask === null || !round.room.cost[round.mask]) return;
    if (!repeat) round.later.length = 0;
    round.done.push(i);
    round.mask = mask;
    draw();
    if (!round.room.cost[mask]) exhibits[0].focus();
  }

  function draw(help = false) {
    const { room, mask, done } = round;
    const result = expose(room, mask);
    const guide = room.guide[mask];
    const numbers = group => group.map(i => i + 1).join(', ');
    if (result.complete && done.length < round.best) {
      round.best = done.length;
      round.record = done.slice();
    }
    notice(saved, t, archive.commit());
    tabs.forEach((key, i) => {
      const best = archive.data.slots[i]?.best;
      key.textContent = t(...names[i]) + (Number.isFinite(best) ? ' ✓ ' + best : '');
      key.setAttribute('aria-pressed', String(room.mode === i));
    });
    floor(canvas, book, room, result);
    paths.replaceChildren();
    const describe = ([x, y]) => '(' + (x + 1) + ', ' + (y + 1) + ')';
    const labels = result.beams.map(({ hit, path }, i) => {
      const dest = hit < 0 ? t('벽', 'wall') : marks[hit];
      const route = marks[i] + ' → ' + dest;
      element('p', paths, route + ' / ' + path.map(describe).join(' → '));
      return route + (result.lit[i] ? ' ✓' : '');
    });
    canvas.setAttribute('aria-label', labels.join(', '));
    mirrors.forEach((key, i) => {
      const [x, y] = room.glass[i];
      const down = !!(mask & (1 << i));
      key.textContent = i + 1;
      key.classList.toggle('kc-falling', down);
      key.setAttribute('aria-label', t('거울 ', 'Mirror ') + (i + 1) + ' ' + describe([x, y]) +
        (down ? t(' 우하향', ' falling') : t(' 우상향', ' rising')) +
        t(' / 함께 회전 ', ' / Turns ') + numbers(room.groups[i]));
      key.disabled = result.complete;
      key.classList.toggle('kc-guide', help && guide === i);
      key.classList.toggle('kc-linked', help && guide >= 0 && room.groups[guide].includes(i));
    });
    undo.disabled = reset.disabled = !done.length;
    redo.disabled = !round.later.length;
    hint.disabled = result.complete;
    count.textContent = labels.join('   ') + ' / ' + t('조작 ', 'Moves ') + done.length +
      t(' / 최단 ', ' / Par ') + round.par + t(' / 남은 수 ', ' / Left ') + room.cost[mask];
    status.textContent = result.complete ? (done.length === round.par ? '★★★ ' : '✓ ') +
      t('개막했습니다. 전시 작품을 골라 보세요.', 'Show open. Select a piece to inspect.') :
      help ? t('누를 거울 ', 'Press ') + (guide + 1) + t(' / 회전 ', ' / Turns ') + numbers(room.groups[guide]) : '';
    visit.hidden = !result.complete;
    if (result.complete) display(0);
  }
  return enter;
}
