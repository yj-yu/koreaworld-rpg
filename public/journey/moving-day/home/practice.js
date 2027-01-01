import { candidate, faces, floor, footprint, shape, survey, trace } from './floor.js';
import { coordinate, directions, explain, markers, symbols } from './text.js';

// A separate teaching apartment keeps practice reversible without touching
// campaign storage, even if a draft or a finished tour is already open.
export const sample = {
  plan: floor(['W.#S', '..D.', '..#.', 'E.#.']),
  items: [
    { name: ['식탁', 'Table'], w: 2, h: 1 },
    { name: ['오븐', 'Oven'], w: 1, h: 1 },
    { name: ['의자', 'Chair'], w: 1, h: 1 }
  ],
  wishes: [['sun', 0], ['power', 1], ['wall', 2]]
};

const lessons = [
  {
    title: ['모서리 맞추기', 'Find the corner'], item: 0, target: 0, start: 0, direction: 0,
    body: ['창가 A1을 눌러 식탁 두 칸을 미리 보세요. 앞면이 아래를 향하면 배치를 눌러요.',
      'Choose window A1 to preview both table tiles. Place it with the front pointing down.']
  },
  {
    title: ['앞면 돌리기', 'Turn the front'], item: 1, target: 3, start: 3, direction: 0,
    body: ['콘센트 D1을 눌러 보세요. 오븐 앞면이 집 밖을 향해요. 한 번 회전해 아래를 향한 뒤 배치해요.',
      'Choose outlet D1. The oven faces outside. Turn it once to face down, then place it.']
  },
  {
    title: ['막히는 길 찾기', 'Find the obstruction'], item: 2, target: 5, start: 3, direction: 3,
    body: ['의자를 B2에 놓으려고 해 보세요. 현관에서 방문까지 가는 유일한 길이 막혀요. 경고를 확인하세요.',
      'Try the chair at B2. This cuts the only path from the entry to the door. Read the warning.']
  },
  {
    title: ['통로 남기기', 'Leave a path'], item: 2, target: 8, start: 3, direction: 3,
    body: ['의자를 A3에 놓고 앞면을 오른쪽으로 두세요. 점은 현관에서 의자 앞까지 가는 길이에요.',
      'Place the chair at A3 facing right. Dots show a walk from the entry to its front.']
  }
];

export function practice() {
  const history = [sample.items.map(() => null)];
  let anchor = null;
  let turn = 0;
  function lesson() {
    return lessons[history.length - 1];
  }
  function enter() {
    anchor = null;
    turn = lesson()?.start ?? 0;
  }
  function preview() {
    if (!lesson() || anchor === null) return null;
    return candidate(sample, history.at(-1), lesson().item, anchor, turn);
  }
  function ready() {
    const step = lesson();
    if (!step || anchor !== step.target || turn !== step.direction) return false;
    const option = preview();
    return step === lessons[2] ? option.error === 'blocked' : !!option.view;
  }
  return {
    get board() { return history.at(-1); },
    get lesson() { return lesson(); },
    get index() { return history.length - 1; },
    get total() { return lessons.length; },
    get anchor() { return anchor; },
    get turn() { return turn; },
    get complete() { return !lesson(); },
    get ready() { return ready(); },
    get warning() { return lesson() === lessons[2]; },
    preview,
    choose(tile) {
      if (!lesson() || !Number.isInteger(tile) || tile < 0 || tile >= sample.plan.cells.length) return;
      anchor = tile;
    },
    rotate() {
      if (!lesson() || lesson() === lessons[2]) return;
      turn = (turn + 1) % 4;
    },
    submit() {
      if (!ready()) return false;
      history.push(preview().board ?? history.at(-1));
      enter();
      return true;
    },
    back() {
      if (history.length === 1) return;
      history.pop();
      enter();
    },
    restart() {
      history.splice(1);
      enter();
    }
  };
}

export function openPractice({ root, t, palette, node, button, leave }) {
  const { plan, items } = sample;
  const game = practice();
  const page = node(root, 'section');
  page.className = 'md-home';
  const head = node(page, 'div', 'header');
  const heading = node(head, 'h2', '', t(['가구 배치 연습', 'Practice placement']));
  heading.tabIndex = -1;
  function close() {
    page.remove();
    leave();
  }
  button(head, t(['연습 나가기', 'Leave practice']), close, 'practice-back');
  node(page, 'p', 'intro', t(['연습용 집이에요. 진행 중인 배치와 점수에는 영향이 없어요.',
    'This is a practice room. Your current layout and score are safe.']));
  const title = node(page, 'h3');
  title.setAttribute('aria-live', 'polite');
  const lesson = node(page, 'p', 'story');
  const cols = node(page, 'div', 'columns');
  cols.classList.add('practice-columns');
  const room = node(cols, 'div', 'workspace');
  const status = node(room, 'div', 'summary');
  const name = node(status, 'strong');
  const angle = node(status, 'span');
  const grid = node(room, 'div', 'board');
  grid.style.setProperty('--cols', plan.width);
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', t(['연습용 평면도', 'Practice plan']));
  let focus = 0;
  const cells = Array.from(plan.cells, (kind, tile) => {
    const el = button(grid, '', () => select(tile), 'tile');
    el.dataset.kind = kind;
    el.dataset.practice = coordinate(plan, tile);
    const label = node(el, 'span', 'practice-cell', coordinate(plan, tile));
    const icon = node(el, 'span', 'icon');
    return { el, icon, label };
  });
  const message = node(room, 'p', 'message');
  message.setAttribute('role', 'status');
  const keys = node(room, 'div', 'main');
  const spin = button(keys, t(['↻ 회전', '↻ Turn']), rotate, 'practice-turn');
  const apply = button(keys, '', submit, 'practice-place');
  const previous = button(keys, t(['이전', 'Previous']), () => {
    game.back();
    startStep();
  });
  const panel = node(cols, 'div', 'panel');
  node(panel, 'h3', '', t(['연습 순서', 'Lesson steps']));
  const steps = node(panel, 'ol', 'practice-steps');
  const labels = lessons.map(item => node(steps, 'li', '', t(item.title)));
  node(panel, 'p', 'intro', t(['방향키로 이동하고 Enter로 선택해요. R은 회전, Esc는 연습 종료예요.',
    'Move with arrows and use Enter to select. R turns. Escape leaves practice.']));
  const back = button(panel, t(['배치로 돌아가기', 'Return to layout']), close);
  button(panel, t(['연습 다시 하기', 'Replay lesson']), () => {
    game.restart();
    startStep();
  });
  page.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (game.complete) return;
    if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      rotate();
      return;
    }
    if (!grid.contains(event.target)) return;
    const dir = ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(event.key);
    if (dir >= 0) {
      event.preventDefault();
      const next = plan.neighbors[focus][dir];
      if (next >= 0) {
        select(next);
        cells[next].el.focus();
      }
    } else if (event.key === 'Enter' && game.ready) {
      event.preventDefault();
      if (!event.repeat) submit();
    }
  });

  function select(tile) {
    focus = tile;
    game.choose(tile);
    paint();
  }
  function rotate() {
    game.rotate();
    paint();
  }
  function submit() {
    if (game.submit()) startStep();
  }
  function startStep() {
    focus = game.lesson?.target ?? 0;
    paint();
    if (game.complete) back.focus();
    else cells[focus].el.focus();
  }
  function paint() {
    const step = game.lesson;
    const option = game.preview();
    const view = option?.view ?? survey(sample, game.board);
    const preview = game.anchor === null ? [] :
      footprint(plan, items[step.item], game.anchor, game.turn).tiles;
    const path = trace(view.previous, game.complete ? 6 : view.parts[step.item]?.stop);
    cells.forEach(({ el, icon, label }, i) => {
      const index = view.owner[i];
      const part = view.parts[index];
      const selected = preview.includes(i);
      const target = i === step?.target;
      const kind = plan.cells[i];
      const text = [coordinate(plan, i), t(markers[kind])];
      if (target) text.push(t(['목표 칸', 'Target tile']));
      if (part) text.push(t(items[index].name), t(directions[part.turn]));
      if (path.includes(i)) text.push(t(['통로', 'Path']));
      el.setAttribute('aria-label', text.join(', '));
      el.tabIndex = focus === i ? 0 : -1;
      el.disabled = game.complete;
      el.classList.toggle('occupied', !!part);
      el.classList.toggle('preview', selected);
      el.classList.toggle('invalid', selected && !!option?.error);
      el.classList.toggle('route', path.includes(i));
      el.classList.toggle('practice-target', target);
      el.style.setProperty('--tone', palette[index] ?? 'transparent');
      label.hidden = !!part;
      icon.textContent = part ? String(index + 1) + faces[part.turn] : symbols[kind] ?? '';
    });
    spin.disabled = game.complete || game.warning;
    apply.disabled = !game.ready;
    previous.disabled = game.index === 0;
    apply.textContent = game.warning ? t(['경고 확인', 'Understood']) : t(['배치', 'Place']);
    labels.forEach((label, i) => {
      label.setAttribute('aria-current', i === game.index ? 'step' : 'false');
      label.classList.toggle('passed', i < game.index);
    });
    message.classList.toggle('error', !!option?.error);
    if (game.complete) {
      name.textContent = t(['연습 완료', 'Practice complete']);
      angle.textContent = '✓';
      title.textContent = t(['이제 실제 집을 꾸며 보세요.', 'Ready to furnish your home.']);
      lesson.textContent = t(['창가에는 식탁, 콘센트에는 오븐, 벽에는 의자를 붙였어요. 모든 가구와 문에 갈 수 있어요.',
        'The table is by the window, the oven by the outlet and the chair against a wall. All fronts and doors are reachable.']);
      message.textContent = t(['점이 현관에서 방문으로 이어져요.', 'Dots connect the entry to the door.']);
      return;
    }
    const item = items[step.item];
    name.textContent = (step.item + 1) + ' ' + t(item.name) + ' ' + shape(item, game.turn).join('×');
    angle.textContent = faces[game.turn] + ' ' + t(directions[game.turn]);
    title.textContent = (game.index + 1) + '/' + game.total + ' ' + t(step.title);
    lesson.textContent = t(step.body);
    if (option?.error) message.textContent = explain(sample, option, t);
    else if (game.ready) message.textContent = t(['잘 맞아요! 배치로 확정하세요.', 'It fits! Confirm with Place.']);
    else message.textContent = t(['목표 칸과 앞면', 'Target tile and front']) + ' / ' +
      coordinate(plan, step.target) + ' ' + faces[step.direction] + ' ' + t(directions[step.direction]);
  }
  paint();
  heading.focus();
  return () => page.remove();
}
