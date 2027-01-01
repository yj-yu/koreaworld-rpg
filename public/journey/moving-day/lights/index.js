import { scenes } from './designs.js';
import { arrows, names, rgb, tints } from './rays.js';
import { coordinate, illustration, toolName } from './draw.js';
import { lanternSession } from './session.js';

function add(parent, tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = 'md-lights-' + cls;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent, label, click, cls) {
  const el = add(parent, 'button', cls, label);
  el.type = 'button';
  el.addEventListener('click', click);
  return el;
}

function laboratory(parent, t) {
  const box = add(parent, 'details', 'help');
  add(box, 'summary', '', t(['빛 섞기 실험실', 'Practice mixing light']));
  add(box, 'p', '', t(['아래의 색을 눌러 겹쳐 보세요. 퍼즐은 바뀌지 않아요.',
    'Toggle the three colors below to combine them without changing the puzzle.']));
  const controls = add(box, 'div', 'mixer');
  let mixed = 0;
  const keys = [1, 2, 4].map(bit => {
    const key = button(controls, t(names[bit]), () => {
      mixed ^= bit;
      update();
    });
    key.style.setProperty('--tint', tints[bit]);
    return key;
  });
  const result = add(box, 'output', 'swatch');
  function update() {
    keys.forEach((key, i) => key.setAttribute('aria-pressed', String(!!(mixed & (1 << i)))));
    result.style.backgroundColor = tints[mixed];
    result.style.color = mixed ? '#101923' : '#f3f7fb';
    result.textContent = rgb[mixed] + ' / ' + t(names[mixed]);
  }
  update();
}

export function mount({ root, level, english, data, save, finish, exit }) {
  const t = pair => pair[english ? 1 : 0];
  const scene = scenes[level];
  const { plan } = scene;
  const game = lanternSession(plan, level, data, save);
  const page = add(root, 'section');
  page.className = 'md-lights';
  let filter = 7, focus = null, hint = null, done = false;
  const heading = add(page, 'div', 'header');
  add(heading, 'h2', '', t(scene.title));
  button(heading, t(['목록으로', 'Back']), exit);
  add(page, 'p', 'request', t(scene.request));
  const columns = add(page, 'div', 'columns');
  const left = add(columns, 'div', 'workspace');
  const right = add(columns, 'div', 'sidebar');
  const info = add(left, 'div', 'header');
  const progress = add(info, 'strong');
  const count = add(info, 'span');
  const board = add(left, 'div', 'board');
  board.style.aspectRatio = plan.width + ' / ' + plan.height;
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t(['빛 조절판', 'Light controls']));
  const paint = illustration(board, plan);
  const hits = plan.controls.map(tile => {
    const hit = button(board, '', () => turn(tile), 'hit');
    hit.style.left = 100 * (tile % plan.width) / plan.width + '%';
    hit.style.top = 100 * Math.floor(tile / plan.width) / plan.height + '%';
    hit.style.width = 100 / plan.width + '%';
    hit.style.height = 100 / plan.height + '%';
    return hit;
  });
  board.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (dir < 0) return;
    const start = plan.controls[hits.indexOf(event.target)];
    if (start === undefined) return;
    event.preventDefault();
    const x = start % plan.width, y = Math.floor(start / plan.width);
    let distance = Infinity, closest;
    plan.controls.forEach((tile, i) => {
      const dx = tile % plan.width - x;
      const dy = Math.floor(tile / plan.width) - y;
      const along = [-dy, dx, dy, -dx][dir];
      const off = Math.abs(dir % 2 ? dy : dx);
      if (along > 0 && along + 2 * off < distance) {
        closest = hits[i];
        distance = along + 2 * off;
      }
    });
    closest?.focus();
  });
  const status = add(left, 'p', 'status');
  status.setAttribute('role', 'status');
  const controls = add(left, 'div', 'tools');
  const undo = button(controls, t(['무르기', 'Undo']), () => review('undo'));
  const redo = button(controls, t(['다시 실행', 'Redo']), () => review('redo'));
  const reset = button(controls, t(['처음부터', 'Restart']), () => review('reset'));
  const assist = add(left, 'div', 'assist');
  const hintButton = button(assist, t(['힌트', 'Hint']), () => {
    hint = game.hint();
    render();
  }, 'hint');
  const apply = button(assist, t(['한 번 조절', 'Apply one turn']), () => {
    if (hint) turn(hint.tile);
  }, 'apply');
  const end = add(left, 'div', 'end');
  add(end, 'p', '', t(scene.reveal));
  const score = add(end, 'strong');
  const finishButton = button(end, t(['등불 켜기', 'Light the lanterns']), () => {
    if (done || !game.result) return;
    done = true;
    finishButton.disabled = true;
    finish(game.result);
  }, 'finish');

  add(right, 'h3', '', t(['오늘의 빛 수업', 'Today’s lesson']));
  add(right, 'p', 'lesson', t(scene.lesson));
  add(right, 'h3', '', t(['목표 / 현재', 'Target / Current']));
  const targets = add(right, 'ol', 'targets');
  const rows = plan.targets.map(({ tile, mask }, i) => {
    const row = add(targets, 'li');
    const mark = add(row, 'b', '', i + 1);
    const target = add(row, 'span', '', coordinate(plan, tile) + ' ' + t(names[mask]) + ' ' + rgb[mask]);
    target.style.color = mask ? tints[mask] : '#b6c6d8';
    const actual = add(row, 'span');
    return { row, mark, actual };
  });
  add(right, 'h3', '', t(['빛 한 색만 따라가기', 'Trace a single color']));
  const filters = add(right, 'div', 'filters');
  const modes = [7, 1, 2, 4];
  const keys = modes.map(bit => {
    const key = button(filters, bit === 7 ? t(['전체', 'All']) : rgb[bit], () => {
      filter = bit;
      render();
    });
    key.style.setProperty('--tint', tints[bit]);
    if (bit !== 7) key.setAttribute('aria-label', t(names[bit]));
    return key;
  });
  const sources = plan.lamps.map(({ tile, dir, mask }) =>
    coordinate(plan, tile) + ' ' + t(names[mask]) + ' ' + arrows[dir]);
  add(right, 'p', 'sources', t(['조명', 'Sources']) + ' / ' + sources.join(', '));
  add(right, 'p', 'note', t(['색을 골라도 실제 빛과 판정은 그대로예요.',
    'Tracing changes the view only. The puzzle still uses all colors.']));
  laboratory(right, t);

  const help = add(page, 'details', 'help');
  add(help, 'summary', '', t(['도구와 점수 설명', 'Tools and scoring']));
  for (const line of [
    ['화살표에서 나온 빛을 각 등의 테두리 색과 정확히 맞추세요. Z 창문에는 빛이 닿으면 안 돼요. 등과 벽은 빛을 막아요.',
      'Match the light from the arrows to each lantern rim exactly. Keep Z windows dark. Lanterns and walls block rays.'],
    ['흰 선은 거울, 노란 점선은 반거울이에요. 반거울은 직진과 반사를 동시에 해요.',
      'Solid white lines are mirrors. Dotted gold lines are half mirrors that both transmit and reflect.'],
    ['삼각 프리즘은 빛을 나눠요. 초록은 직진하고 빨강과 파랑은 양옆으로 꺾여요. 원형 필터는 표시된 한 색만 보내요.',
      'A triangular prism sends green forward and red and blue to opposite sides. A round filter passes only the marked color.'],
    ['빨강은 R, 초록은 G, 파랑은 B예요. 두 색 이상이 같은 등에 닿으면 섞여요. 같은 빛을 여러 번 받아도 색은 같아요.',
      'R means red, G green and B blue. Different colors landing on the same lantern combine. Repeated colors do not change it.'],
    ['방향키로 도구를 고르고 Enter로 조절할 수 있어요. 최소 조작으로 완성하면 100점, 추가 조작마다 3점씩 줄어 최저 60점이에요. 무르기는 조작 횟수도 되돌려요.',
      'Choose a control with the arrow keys and press Enter to change it. The shortest solution earns 100. Extra turns cost 3 each down to 60. Undo also rolls back turns.']
  ]) add(help, 'p', '', t(line));

  function turn(tile) {
    if (done || !game.turn(tile)) return;
    focus = tile;
    hint = null;
    render();
    if (game.view.complete) finishButton.focus();
  }
  function review(action) {
    focus = null;
    hint = null;
    game[action]();
    render();
  }
  function render() {
    const { view, board: layout } = game;
    paint(layout, view, hint?.tile ?? focus, filter);
    progress.textContent = t(['일치', 'Matched']) + ' ' + view.matches.filter(Boolean).length + '/' + rows.length;
    count.textContent = t(['조절', 'Turns']) + ' ' + game.moves;
    hits.forEach((hit, i) => {
      const tile = plan.controls[i];
      const label = coordinate(plan, tile) + ' / ' + toolName(layout[tile], t) +
        ' / ' + t(names[view.light[tile]]);
      hit.setAttribute('aria-label', label);
      hit.title = label;
      hit.disabled = view.complete || game.full;
    });
    rows.forEach(({ row, mark, actual }, i) => {
      const match = view.matches[i];
      mark.textContent = match ? '✓' : i + 1;
      row.classList.toggle('matched', match);
      const incoming = view.light[plan.targets[i].tile];
      actual.textContent = t(names[incoming]) + ' ' + rgb[incoming];
      actual.style.color = incoming ? tints[incoming] : '#b6c6d8';
    });
    keys.forEach((key, i) => key.setAttribute('aria-pressed', String(filter === modes[i])));
    hintButton.disabled = view.complete || game.full;
    apply.disabled = !hint;
    undo.disabled = reset.disabled = game.moves === 0;
    redo.disabled = !game.canRedo;
    if (view.complete) status.textContent = t(['모든 색이 맞았어요!', 'All colors match!']);
    else if (game.full) status.textContent = t(['조절 기록이 가득 찼어요. 무르기나 처음부터를 눌러요.',
      'History full. Undo a turn or restart.']);
    else if (hint) {
      status.textContent = coordinate(plan, hint.tile) + ' → ' + toolName(hint.next, t) + ' / ' +
        t(['남은 최소 조절', 'Minimum turns left']) + ' ' + hint.turns;
    } else if (focus !== null) {
      status.textContent = coordinate(plan, focus) + ' / ' + toolName(layout[focus], t) + ' / ' +
        t(['들어온 빛', 'Incoming']) + ' ' + t(names[view.light[focus]]);
    } else {
      status.textContent = t(['네모난 도구를 눌러 빛을 바꿔요. 둥근 등의 테두리가 목표 색이에요.',
        'Tap a square tool to change the light. Match each round lantern’s rim.']);
    }
    end.hidden = !view.complete;
    score.textContent = view.complete ? t(['등불 점수', 'Lantern score']) + ' ' + game.result.score + '/100' : '';
  }
  render();
  return () => {
    done = true;
    page.remove();
  };
}
