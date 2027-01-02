import { table } from './table.js';
import { button, element, select } from '../../directory-controls.js';
import { alphabet, arrows, choices, limit, walks } from './floor.js';
import { manifest, pars } from './manifest.js';
import { stages } from './levels.js';
import { paint, hit } from './paint.js';
import { coach } from './coach.js';
import { dispatch } from './dispatch.js';

export function depot(root, t, storage, signal) {
  const game = manifest(storage);
  const ledger = element('strong', root);
  const picker = select(root, stages.map((item, i) => [String(i), t(...item.title)]));
  picker.setAttribute('aria-label', t('출고 창고 선택', 'Choose a warehouse'));
  picker.onchange = () => open(picker.selectedIndex);
  element('p', root, t('도자기 상자를 같은 글자의 점선 출고대에 놓으세요. 당기거나 두 상자를 함께 밀 수 없습니다.',
    'Push each pottery crate to the dashed dock with its letter. You cannot pull or push two crates at once.'));
  const rules = element('details', root);
  element('summary', rules, t('걷기와 밀기 조작법', 'Walking and pushing'));
  element('p', rules, t('점이 있는 바닥을 누르면 걸어갑니다. 상자를 누르고 화살표 칸을 고르면 뒤로 돌아가 한 칸 밉니다. 상자를 다시 누르면 선택이 풀립니다.',
    'Tap a dotted tile to walk. Tap a crate and then an arrow tile to walk behind it and push once. Tap again to deselect.'));
  element('p', rules, t('판에 초점을 두고 방향키로 한 걸음씩 이동하세요. 밀기 횟수가 같으면 덜 걸은 기록을 남깁니다. 경로는 1,500걸음까지 저장됩니다.',
    'Focus the board and use the arrow keys to step. Fewer steps break ties on pushes. Routes hold up to 1,500 steps.'));
  const score = element('div', root, null, 'kc-depot-score');
  const count = element('strong', score);
  const best = element('small', score);
  const canvas = element('canvas', root);
  canvas.tabIndex = 0;
  canvas.className = 'kc-depot-map';
  canvas.setAttribute('aria-label', t('창고 평면도, 방향키로 걷기', 'Warehouse floor, arrow keys to walk'));
  const message = element('output', root, null, 'kc-depot-message');
  const next = button(root, t('다음 창고로', 'Next warehouse'), () => open(game.next()));
  next.className = 'kc-depot-next';
  const pad = element('div', root, null, 'kc-tools kc-depot-pad');
  const names = [
    t('위로 한 걸음', 'Step up'), t('오른쪽 한 걸음', 'Step right'),
    t('아래로 한 걸음', 'Step down'), t('왼쪽 한 걸음', 'Step left'),
  ];
  const keys = arrows.map((arrow, i) => {
    const key = button(pad, arrow, () => act(alphabet[i]));
    key.setAttribute('aria-label', names[i]);
    return key;
  });
  const tools = element('div', root, null, 'kc-tools');
  const undo = button(tools, t('한 수 무르기', 'Undo move'), () => play('undo'));
  const redo = button(tools, t('다시 두기', 'Redo move'), () => play('redo'));
  button(tools, t('창고 초기화', 'Reset floor'), () => open(game.index, ''));
  const pushList = element('details', root, null, 'kc-depot-options');
  element('summary', pushList, t('지금 밀 수 있는 상자', 'Available pushes'));
  const options = element('div', pushList, null, 'kc-tools');
  const description = element('p', pushList);
  const directions = coach(root, t, game, signal, showHint, act);
  const share = dispatch(root, t, game, open);
  table(root, t, game, signal);
  const save = element('small', root);
  let selected = -1, hand, reachable, legal;
  const targets = new Map();
  function showHint(choice) {
    hand = choice;
    if (choice) selected = choice.box;
    if (legal && !signal.aborted) draw();
  }
  function draw() {
    targets.clear();
    for (const candidate of legal) {
      if (candidate.box !== selected) continue;
      const end = candidate.state.boxes[selected];
      targets.set(end, arrows[candidate.direction]);
    }
    paint(canvas, game.board, game.state, {
      selected, reachable, targets,
      hint: hand?.state.boxes[hand.box],
    });
  }
  function open(index, path) {
    if (game.open(index, path)) {
      refresh();
      canvas.focus({ preventScroll: true });
      canvas.scrollIntoView({ block: 'nearest' });
    }
  }
  function act(path) { play('apply', path); }
  function play(command, value) {
    if (game.play(command, value)) refresh();
    else message.textContent = game.state.moves + (value?.length || 1) > limit ?
      t('경로가 가득 찼습니다. 이전 이동을 무르세요.', 'Route full. Undo earlier moves.') :
      t('그 방향은 막혔습니다.', 'That way is blocked.');
  }
  canvas.onkeydown = event => {
    const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (!game.complete && !event.repeat) act(alphabet[i]);
  };
  canvas.onclick = event => {
    if (game.complete) return;
    const cell = hit(canvas, game.board, event);
    const box = game.state.boxes.indexOf(cell);
    if (box >= 0) {
      selected = selected === box ? -1 : box;
      draw();
      message.textContent = selected < 0 ? '' : 'ABC'[box] + (targets.size ?
        t(' / 밀 방향의 화살표를 누르세요.', ' / Tap a push arrow.') :
        t(' / 지금은 밀 수 없습니다.', ' / Cannot push right now.'));
    } else if (targets.has(cell)) {
      act(legal.find(row => row.box === selected && row.state.boxes[selected] === cell).path);
    } else if (cell !== game.state.porter && reachable.has(cell)) {
      play('walk', cell);
    } else {
      message.textContent = t('점이 있는 바닥이나 상자를 누르세요.', 'Tap a dotted tile or a crate.');
    }
  };
  function renderOptions() {
    options.replaceChildren();
    const address = cell => String.fromCharCode(65 + cell % game.board.width) +
      (1 + Math.floor(cell / game.board.width));
    description.textContent = game.state.boxes.map((cell, i) =>
      'ABC'[i] + ' ' + address(cell) + ' → ' + address(game.board.docks[i])).join(' / ');
    for (const row of legal) {
      button(options, 'ABC'[row.box] + ' ' + arrows[row.direction] + ' ' +
        address(row.state.boxes[row.box]), () => act(row.path));
    }
    if (!legal.length) element('small', options, game.complete ? '✓' : t('밀 수 없음', 'No available pushes'));
  }
  function refresh() {
    const { state, records, index } = game;
    selected = -1;
    reachable = walks(game.board, state);
    legal = choices(game.board, state, reachable);
    const wins = records.filter(Boolean).length;
    ledger.textContent = t('출고 완료 ', 'Shipped ') + wins + ' / ' + stages.length +
      t('  최소 밀기 달성 ', '  At par ') + records.filter(record => record?.perfect).length;
    records.forEach((record, i) => {
      picker.options[i].text = (record?.perfect ? '★ ' : record ? '✓ ' : '') +
        (i + 1) + '. ' + t(...stages[i].title);
    });
    picker.selectedIndex = index;
    const metrics = row => t('밀기 ', 'Pushes ') + row.pushes + t(' / 걸음 ', ' / Steps ') + row.moves;
    count.textContent = metrics(state) + t(' / 최소 ', ' / Par ') + pars[index];
    best.textContent = game.best ? t('최고 기록 ', 'Best ') + metrics(game.best) :
      t('첫 출고에 도전하세요.', 'Try your first shipment.');
    message.textContent = !game.complete ? '' : state.pushes === pars[index] ?
      t('★ 최소 밀기로 출고했습니다!', '★ Shipped at par!') :
      t('출고 완료! 줄일 수 있는 밀기 횟수 ', 'Shipped! Pushes to save ') + (state.pushes - pars[index]);
    next.hidden = !game.complete;
    for (const key of keys) key.disabled = game.complete;
    undo.disabled = !game.canUndo;
    redo.disabled = !game.canRedo;
    renderOptions();
    directions();
    share();
    save.textContent = game.stored ? t('이 기기에 창고별로 자동 저장', 'Autosaved per warehouse on this device') :
      t('임시 플레이 중입니다. 출고 코드를 보관하세요.', 'Session only. Keep your route code.');
  }
  return refresh;
}
