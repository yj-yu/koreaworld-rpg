import { trainingBay } from './catalogue.js';
import { command, initial, packKey, room, size } from './engine.js';
import { button, element, itinerary, truck } from './view.js';

// The practice board never touches the active move, journal or score.
// One deliberate overload lets the learner see how a rejected drop works.
export const lesson = [
  { piece: 'A', action: 'turn',
    text: ['행거를 회전해서 두 칸에 걸쳐 눕혀 보세요.', 'Rotate the garment rack to lie across two lanes.'] },
  { piece: 'A', action: 'drop-0',
    text: ['1번 칸부터 놓으세요. 숫자는 왼쪽 끝이에요.', 'Place it from lane 1. The number sets the left edge.'] },
  { piece: 'B', action: 'drop-2',
    text: ['무게 중심이 왼쪽으로 쏠렸어요. 책을 3번 칸에 놓아 균형을 잡으세요.',
      'The marker leans left. Add the books in lane 3 to balance it.'] },
  { piece: 'E', action: 'drop-0',
    text: ['초록 띠가 균형 범위예요. 이번에는 전등을 1번 칸에 놓아 보세요.',
      'The green band is the balance target. Try a lamp in lane 1.'] },
  { piece: 'C', action: 'drop-0', overload: true,
    text: ['전등의 한도는 0이에요. 그 위에 원단을 올리면 어떻게 될까요? 1번을 누르세요.',
      'The lamp has a lid limit of 0. Try putting cloth on it in lane 1.'] },
  { action: 'undo',
    text: ['무게 7이 한도 0을 넘어 원단은 실리지 않았어요. 전등을 꺼내세요.',
      'Weight 7 exceeds limit 0. The cloth stayed out. Undo the lamp.'] },
  { piece: 'C', action: 'drop-0',
    text: ['이번에는 1번 칸에 원단부터 놓으세요.', 'Now place the cloth first in lane 1.'] },
  { piece: 'D', action: 'drop-1',
    text: ['칠판을 2번부터 놓으세요. 무게가 양쪽으로 나뉘어요.',
      'Place the board from lane 2. Its weight splits across both supports.'] },
  { piece: 'E', action: 'drop-0',
    text: ['원단 위에는 무게 10까지 올릴 수 있어요. 전등을 1번에 놓으세요.',
      'The cloth supports up to 10. Put the lamp in lane 1.'] },
  { piece: 'F', action: 'drop-1',
    text: ['액자를 2번부터 놓아 맨 위를 채우세요.', 'Fill the roof row with the framed art from lane 2.'] },
  { action: 'go',
    text: ['행거 위 무게는 19, 한도는 20이에요. 균형도 맞으니 출발하세요.',
      'The rack supports 19 of 20. The truck is balanced. Depart now.'] },
  { action: 'box-E',
    text: ['먼저 배달할 원단 위에 전등이 있어요. E를 눌러 임시 자리에 두세요.',
      'The lamp blocks an early delivery. Tap E to stage it.'] },
  { action: 'box-C',
    text: ['첫 번째 방이 열렸어요. C를 눌러 원단을 배달하세요.',
      'The first room is open. Tap C to deliver the cloth.'] },
  { action: 'box-F',
    text: ['같은 방으로 가는 F도 내려 주세요.', 'Deliver F to the same room.'] },
  { action: 'box-E',
    text: ['두 번째 방이 열렸어요. 임시 자리의 E를 배달하세요.',
      'The second room is open. Deliver E from the staging bay.'] },
  { action: 'box-D',
    text: ['D를 내려서 아래 두 짐을 꺼낼 길을 만드세요.', 'Deliver D to uncover both items below.'] },
  { action: 'box-A',
    text: ['마지막 방이에요. A를 내려 주세요.', 'Last room. Deliver A.'] },
  { action: 'box-B',
    text: ['마지막 책 상자 B를 누르세요.', 'Tap the last box of books, B.'] }
];

export function startLesson() {
  return { state: initial(trainingBay()), index: 0, turned: false, previous: null };
}

export function step(current, action) {
  const guide = lesson[current.index];
  if (!guide || guide.action !== action) return current;
  const next = { ...current, index: current.index + 1, turned: false };
  if (action === 'turn') return { ...next, turned: true };
  if (action === 'undo') return { ...next, state: current.previous, previous: null };
  let key = action;
  if (action.startsWith('drop-')) {
    key = packKey({ id: guide.piece, x: Number(action.slice(5)), turned: current.turned });
  }
  if (action.startsWith('box-')) key = 'u' + action.slice(4);
  const result = command(current.state, key);
  if (guide.overload && result.error === 'crush') return next;
  if (!result.state) return current;
  return { ...next, state: result.state, previous: current.state };
}

function setupControls(current, guide, t) {
  const row = element('div', 'mt-row');
  const { state } = current;
  const active = state.move.pieces.find(b => b.id === guide.piece);
  if (active) {
    const shape = size(active, current.turned);
    const details = element('div', 'mt-detail');
    details.append(element('strong', '', active.id + ' ' + t(active.name) + ' ' + shape.w + '×' + shape.h));
    details.append(element('span', '', t(['무게', 'Weight']) + ' ' + active.weight
      + ' / ' + t(['한도', 'Lid limit']) + ' ' + active.limit));
    row.append(details);
  } else if (state.phase === 'unload') {
    row.append(element('strong', '', t(state.move.rooms[room(state) - 1])));
    for (const box of state.staged) {
      row.append(button('box-' + box.id, t(['임시 자리', 'Staging bay']) + ' / ' + box.id + ' ' + t(box.name)));
    }
  }
  if (guide.action === 'turn') row.append(button('turn', '↻ ' + t(['회전', 'Turn'])));
  if (guide.action === 'undo') row.append(button('undo', t(['되돌리기', 'Undo'])));
  if (guide.action === 'go') row.append(button('go', t(['출발하기', 'Depart'])));
  return row;
}

export function practice(root, t, resume) {
  let current = startLesson();
  const panel = element('section', 'md-truck mt-tiny');
  const header = element('div', 'mt-row');
  header.append(element('h3', '', t(['미니 트럭 연습', 'Mini truck practice'])),
    button('lesson-exit', t(['본 게임으로', 'Back to game'])));
  const status = element('p', 'mt-live');
  status.setAttribute('role', 'status');
  const scene = element('div', 'mt-lesson');
  panel.append(header, element('p', 'mt-note', t(['연습은 저장 기록이나 점수에 영향을 주지 않아요.',
    'Practice leaves your save and score unchanged.'])), status, scene);
  root.replaceChildren(panel);

  function render() {
    const { state, index, turned } = current;
    const guide = lesson[index];
    if (!guide) {
      status.textContent = t(['연습 완료! 이제 원래 짐칸으로 돌아가세요.', 'Practice complete! Return to your truck.']);
      scene.replaceChildren();
      const back = panel.querySelector('[data-action="lesson-exit"]');
      back.dataset.guide = 'true';
      back.focus({ preventScroll: true });
      return;
    }
    status.textContent = (index + 1) + '/' + lesson.length + '  ' + t(guide.text);
    const selected = state.move.pieces.find(b => b.id === guide.piece);
    scene.replaceChildren(itinerary(state, t), setupControls(current, guide, t),
      truck(state, selected, turned, null, t));
    for (const btn of scene.querySelectorAll('button')) {
      btn.disabled = btn.dataset.action !== guide.action;
      if (!btn.disabled) {
        btn.dataset.guide = 'true';
        btn.classList.add('mt-glow');
        btn.focus({ preventScroll: true });
      }
    }
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!btn || !panel.contains(btn) || btn.disabled) return;
    if (btn.dataset.action === 'lesson-exit') {
      cleanup();
      resume();
      return;
    }
    current = step(current, btn.dataset.action);
    render();
  }
  function cleanup() {
    panel.removeEventListener('click', click);
  }
  panel.addEventListener('click', click);
  render();
  return cleanup;
}
