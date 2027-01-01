import { gild } from './gild.js';
import { button, element } from '../../directory-controls.js';
import { repair } from './assembly.js';
import { vessel } from '../vessel.js';

const glyphs = ['○', '✿', '◆', '∿'];
const letter = id => 'ABCDEFGH'[id];
const tones = ['#215260', '#534c79', '#714437', '#266046', '#784166', '#345389', '#635624', '#634357'];

export function repairBench(root, t) {
  const games = new Map();
  let game, order, tip;
  const title = element('strong', root);
  element('p', root, t('복원 연습용 모형입니다. 조각의 첫 칸을 아래 도면에 맞춰 모든 무늬를 이으세요. 실제 작품과 주문 기록은 그대로 남습니다.',
    'Practice on a replica. Match every mark by placing the first square of each fragment on the plan. Your original and order record stay intact.'));
  const report = element('p', root, null, 'kc-status');
  report.setAttribute('role', 'status');
  const rack = element('div', root, null, 'kc-tools kc-rack');
  const picks = Array.from({ length: 8 }, (_, id) => button(rack, '', () => {
    game.choose(id);
    repaint();
  }));
  const sample = element('div', root, null, 'kc-sample');
  const cells = Array.from({ length: 16 }, () => element('span', sample));
  const tools = element('div', root, null, 'kc-tools kc-mend');
  const rotate = button(tools, '', () => { game.spin(); repaint(); });
  const lift = button(tools, t('떼기', 'Lift'), () => { game.remove(); repaint(); });
  const undo = button(tools, t('무르기', 'Undo'), () => { game.undo(); repaint(); });
  const redo = button(tools, t('다시 하기', 'Redo'), () => { game.redo(); repaint(); });
  const hint = button(tools, t('한 조각 힌트', 'Hint'), () => {
    const move = game.hint();
    if (move.type === 'place') {
      repaint(t('테두리가 빛나는 칸에 놓으세요.', 'Place on the outlined cell.'), move.anchor);
      tiles[move.anchor].key.focus();
    } else if (move.type === 'lift') {
      repaint(t('선택한 조각을 떼어 자리를 비우세요.', 'Lift the selected fragment to free a slot.'));
      lift.focus();
    }
  });
  const note = element('p', root);
  note.setAttribute('role', 'status');
  const board = element('div', root, null, 'kc-mosaic');
  const names = [t('빈 원', 'Circle'), t('꽃', 'Flower'), t('마름모', 'Diamond'), t('물결', 'Wave')];
  const label = i => t(Math.floor(i / 8 + 1) + '행 ' + (i % 8 + 1) + '열',
    'Row ' + Math.floor(i / 8 + 1) + ' column ' + (i % 8 + 1));
  const tiles = Array.from({ length: 24 }, (_, index) => {
    const key = button(board, '', () => {
      const result = game.place(index);
      if (result === 'ok') repaint();
      else note.textContent = info(index);
    });
    key.onpointerenter = key.onfocus = () => preview(index);
    key.onpointerleave = key.onblur = () => preview(null);
    key.onkeydown = event => {
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -8, ArrowDown: 8 }[event.key];
      if (!step) return;
      event.preventDefault();
      if (step === 1 && index % 8 === 7 || step === -1 && index % 8 === 0) return;
      tiles[index + step]?.key.focus();
    };
    return { key, symbol: element('span', key), tag: element('small', key) };
  });
  element('small', root, t('작은 글자는 조각 이름입니다. 느낌표는 잘못 맞춘 칸입니다. 조각을 다시 골라 옮기거나 떼세요.',
    'Letters identify fragments. An exclamation mark means a mismatch. Reselect a fragment to move or lift it.'));
  const finished = element('div', root, null, 'kc-restored');
  const verdict = element('strong', finished);
  const pot = element('canvas', finished);
  pot.setAttribute('role', 'img');
  const finish = gild(finished, t);
  const reset = button(root, t('다시 복원', 'Start over'), () => {
    confirm.hidden = !confirm.hidden;
    reset.setAttribute('aria-expanded', String(!confirm.hidden));
  });
  const confirm = button(root, t('배치를 비우고 다시 시작', 'Clear the board and restart'), () => {
    game.clear();
    repaint();
    picks[0].focus();
  });
  function info(index) {
    const check = game.inspect(index);
    if (check.reason === 'clash') return t('겹치는 조각 ', 'Overlaps ') + letter(check.id);
    if (check.reason === 'edge') return t('조각이 도면 밖으로 나갑니다.', 'Outside the plan.');
    return label(index) + t(' / 다른 무늬 ', ' / Mismatches ') + check.piece.wrong;
  }
  function preview(index) {
    const test = index == null ? null : game.inspect(index);
    tiles.forEach(({ key }, i) => {
      const hit = !!(test?.piece?.mask & (1 << i));
      key.classList.toggle('kc-outline', hit || i === tip);
      key.classList.toggle('kc-conflict', hit && test.reason === 'clash');
    });
  }
  function repaint(message = '', anchor = null) {
    tip = anchor;
    const { mounts, count, wrong, complete } = game.board;
    title.textContent = t(...order.form.title) + ' / ' + t('무늬 복원실', 'Inlay repair');
    report.textContent = count + '/' + mounts.length + t('조각 / 어긋남 ', ' pieces / Mismatches ') + wrong +
      t(' / 힌트 ', ' / Hints ') + game.hints;
    confirm.hidden = true;
    reset.setAttribute('aria-expanded', 'false');
    reset.disabled = !count && !game.undoable && !game.hints;
    picks.forEach((key, id) => {
      key.hidden = id >= mounts.length;
      key.textContent = letter(id) + (mounts[id] ? ' ✓' : '');
      key.setAttribute('aria-pressed', String(id === game.selected));
    });
    const shape = game.puzzle.fragments[game.selected][game.rotation];
    const cols = Math.max(...shape.map(p => p.x)) + 1;
    const rows = Math.max(...shape.map(p => p.y)) + 1;
    sample.style.gridTemplateColumns = 'repeat(' + cols + ', 32px)';
    cells.forEach((cell, i) => {
      cell.hidden = i >= cols * rows;
      cell.textContent = '';
      cell.className = '';
      cell.style.background = '';
    });
    shape.forEach(({ x, y, mark }, n) => {
      const cell = cells[y * cols + x];
      cell.textContent = glyphs[mark];
      cell.className = n ? '' : 'kc-outline';
      cell.style.background = tones[game.selected];
    });
    sample.setAttribute('role', 'img');
    sample.setAttribute('aria-label', letter(game.selected) + ' / ' + shape.map(({ x, y, mark }) =>
      label(y * 8 + x) + ' ' + names[mark]).join(', '));
    rotate.textContent = t('회전 ', 'Rotate ') + game.rotation * 90 + '°';
    lift.disabled = !mounts[game.selected];
    undo.disabled = !game.undoable;
    redo.disabled = !game.redoable;
    hint.disabled = complete;
    note.textContent = message || t('윤곽선이 있는 칸이 기준입니다.', 'The outlined square is the anchor.');
    tiles.forEach(({ key, symbol, tag }, index) => {
      const piece = mounts.find(item => item && (item.mask & (1 << index)));
      const target = game.puzzle.chart[index];
      const mark = piece?.cells.find(cell => cell.index === index).mark;
      const miss = !!piece && mark !== target;
      symbol.textContent = glyphs[target];
      tag.textContent = piece ? letter(piece.id) + (miss ? '!' : '') : '-';
      key.style.background = piece ? tones[piece.id] : '';
      key.classList.toggle('kc-miss', miss);
      key.setAttribute('aria-label', label(index) + ' / ' + names[target] +
        (piece ? ' / ' + letter(piece.id) + ' ' + names[mark] : '') + ' / ' + info(index));
    });
    preview(null);
    finished.hidden = !complete;
    if (complete) {
      verdict.textContent = game.hints ? t('무늬를 모두 이었습니다.', 'All fragments joined.') :
        t('힌트 없이 복원 성공!', 'Restored without hints!');
      vessel(pot, order, order.form.shape, [0, 0, 0], order.glaze, 0);
      pot.setAttribute('aria-label', t(...order.form.title));
      finish(order, mounts);
    }
  }
  return item => {
    order = item;
    if (!games.has(item.key)) games.set(item.key, repair(item));
    game = games.get(item.key);
    repaint();
  };
}
