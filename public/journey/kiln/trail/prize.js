import { postcard } from './postcard.js';
import { element, button } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { recipe, commission } from '../blueprint.js';
import { limit } from '../album.js';
import { vessel } from '../vessel.js';
import { loom } from './loom.js';
import { souvenir } from './stitches.js';

export function prizes(root, t, name, cabinet, visit) {
  const notebooks = new WeakMap();
  let book, game, route, seals, current;
  const stages = element('div', root, null, 'kc-tools kc-souvenirs');
  const tabs = [0, 1, 2].map(i => button(stages, '', () => {
    book.active = i;
    open();
  }));
  const caption = element('strong', root);
  element('p', root, t(
    '왼쪽 가운데에서 출발해 화살표를 따라 오른쪽 가운데로 돌아오세요. 꽃은 위, 마름모는 직진, 물결은 아래입니다. 빈칸에서는 실이 끊어집니다.',
    'Start at middle left. Follow the arrows back to middle right. Flowers go up, diamonds straight, waves down. Gaps break the thread.'), 'kc-brief');
  const pattern = element('canvas', root);
  pattern.setAttribute('role', 'img');
  const turns = element('div', root, null, 'kc-spools');
  const controls = [];
  for (const row of [2, 1, 0]) {
    const group = element('div', turns, null, 'kc-tools');
    const level = [t('아래', 'Lower'), t('가운데', 'Middle'), t('위', 'Upper')][row];
    for (const direction of [1, 0]) {
      const id = row * 2 + direction;
      const move = direction ? '←' : '→';
      controls[id] = button(group, level + ' ' + move, () => advance(id));
      controls[id].setAttribute('aria-label', level + (direction ? t(' 왼쪽으로', ' left') : t(' 오른쪽으로', ' right')));
    }
  }
  const actions = element('div', root, null, 'kc-tools kc-thread-tools');
  const undo = button(actions, t('무르기', 'Undo'), () => {
    current.future = current.line.slice(-1) + current.future;
    current.line = current.line.slice(0, -1);
    draw();
  });
  const redo = button(actions, t('다시 진행', 'Redo'), () => {
    current.line += current.future[0];
    current.future = current.future.slice(1);
    draw();
  });
  const hint = button(actions, t('다음 한 수', 'Hint'), () => {
    const choice = game.inspect(current.line).hint;
    controls[choice].classList.add('kc-guide');
    controls[choice].focus();
    tip.textContent = t('추천 ', 'Try ') + controls[choice].textContent;
  });
  const reset = button(actions, t('처음부터', 'Restart'), () => {
    current.line = current.future = '';
    draw();
  });
  const tip = element('p', root, null, 'kc-status');
  tip.setAttribute('role', 'status');
  const record = element('small', root);
  const result = element('div', root, null, 'kc-souvenir-result');
  const preview = element('canvas', result);
  preview.setAttribute('role', 'img');
  const shapes = element('div', result, null, 'kc-tools');
  const pieces = [0, 1, 2].map(i => button(shapes, '', () => {
    current.profile = i;
    draw();
  }));
  const code = element('textarea', result, null, 'kc-code');
  code.readOnly = true;
  code.rows = 2;
  code.setAttribute('aria-label', t('기념 도안 번호', 'Souvenir design code'));
  code.onfocus = () => code.select();
  const save = element('div', result, null, 'kc-tools kc-keepsake');
  button(save, t('번호 선택', 'Select code'), () => { code.focus(); code.select(); });
  const claim = button(save, '', () => {
    const { model } = game.inspect(current.line, current.profile);
    const key = recipe(model);
    if (!cabinet.find(key)) cabinet.add(model);
    const session = cabinet.session(key);
    draw();
    if (session) visit(session);
  });
  const capacity = element('small', result);
  const warning = element('small', result);
  const print = postcard(result, t, preview);

  function advance(id) {
    const line = current.line + id;
    if (!game.inspect(line)) return;
    current.line = line;
    current.future = '';
    draw();
  }

  function draw() {
    const frame = game.inspect(current.line, current.profile);
    const { remaining, thread, model } = frame;
    const done = thread.stop === 'joined';
    const full = current.line.length >= 96;
    loom(pattern, frame, t);
    for (const key of controls) {
      key.classList.remove('kc-guide');
      key.disabled = done || full;
    }
    undo.disabled = !current.line;
    redo.disabled = !current.future;
    hint.disabled = done || full;
    reset.disabled = !current.line && !current.future;
    tip.textContent = done ? t('무늬가 이어졌습니다. 기념 그릇을 골라 주세요.', 'Loop joined. Pick a souvenir shape.') :
      full ? t('무르거나 다시 시작하세요.', 'Undo or restart.') :
      thread.stop === 'miss' ? t('마지막 칸에서 가운데로 돌아오세요.', 'Return to the middle at the seam.') :
      t('끊어진 칸 ', 'Break at column ') + (thread.col + 1) +
        (thread.stop === 'edge' ? t(' / 가장자리', ' / Edge') : t(' / 빈칸', ' / Gap'));
    record.textContent = t('이동 ', 'Moves ') + current.line.length + t(' / 최단 ', ' / Par ') + game.par +
      t(' / 남은 수 ', ' / Remaining ') + remaining;
    result.hidden = !done;
    if (!done) return;
    const order = commission(model);
    vessel(preview, order, model.shape, [0, 0, 0], model.paint, 0);
    preview.setAttribute('aria-label', t(...game.sources[current.profile].form.title) + ' / ' + caption.textContent);
    pieces.forEach((key, i) => {
      key.textContent = t(...game.sources[i].form.title);
      key.setAttribute('aria-pressed', String(i === current.profile));
    });
    code.value = order.key;
    print([route.home, ...game.stops], name, order.key);
    const found = cabinet.find(order.key);
    claim.textContent = found ? t('이어서 빚기', 'Resume piece') : t('작품장에 저장하고 빚기', 'Save and shape');
    claim.disabled = cabinet.mode === 'stale' || !found && cabinet.items.length >= limit;
    capacity.textContent = !found && cabinet.items.length >= limit ?
      t('작품장이 가득 찼습니다. 번호를 보관하거나 도안 교환에서 한 칸을 비워 주세요.',
        'Shelf full. Keep the code or free a slot in Design exchange.') :
      t('작품장 ', 'Shelf ') + cabinet.items.length + '/' + limit;
    notice(warning, t, cabinet.mode);
  }

  function open() {
    const i = book.active;
    current = book.games[i] ??= { line: '', future: '', profile: i, puzzle: souvenir(route, i) };
    game = current.puzzle;
    tabs.forEach((key, j) => {
      key.disabled = j >= seals;
      key.textContent = (j + 1) + (key.disabled ? t(' / 잠김', ' / Locked') : t(' / 도장', ' / Seal'));
      key.setAttribute('aria-pressed', String(i === j));
    });
    caption.textContent = game.stops.map(name).join(' → ');
    draw();
  }

  return (journey, unlocked) => {
    if (!unlocked) return;
    route = journey;
    seals = unlocked;
    if (!notebooks.has(route)) notebooks.set(route, { active: unlocked - 1, games: [] });
    book = notebooks.get(route);
    open();
  };
}
