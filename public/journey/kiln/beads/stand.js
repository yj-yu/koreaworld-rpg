import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { vessel } from '../vessel.js';
import { heights } from '../blueprint.js';
import { arrows } from './course.js';
import { budget } from './duet.js';
import { pairs } from './pairs.js';
import { tray, square } from './tray.js';
import { readCode, review } from './pattern.js';

export function stand(root, t, storage, model, apply) {
  const books = new WeakMap();
  let log, source, round, paint, selection, result, frame;
  element('p', root, t(
    '두 판을 함께 기울여 각 구슬을 홈에 넣으세요. 홈에 든 구슬은 움직이지 않아요. 함께 굴리면 힘 1, 한쪽을 한 번 잡고 굴리면 힘 3을 씁니다.',
    'Tilt both trays to land each bead in its well. Landed beads stay put. A tilt costs 1 energy, or 3 if you hold one bead for that tilt.'));
  const options = element('div', root, null, 'kc-tools');
  const pick = select(options, [['', t('구간 조합', 'Leg pair')]]);
  const coupling = select(options, [['0', t('같은 방향', 'Parallel')], ['1', t('거울 방향', 'Mirrored')]]);
  const tips = element('small', root);
  pick.onchange = coupling.onchange = () => start();
  const boards = element('div', root, null, 'kc-duet-boards');
  const names = ['A', 'B'];
  const labels = [];
  const canvases = names.map(name => {
    const panel = element('div', boards);
    labels.push(element('strong', panel, name));
    const canvas = element('canvas', panel);
    canvas.setAttribute('role', 'img');
    return canvas;
  });
  const actions = element('div', root, null, 'kc-tools kc-duet-drive');
  const hold = select(actions, [['0', t('함께', 'Both')], ['1', t('A 고정', 'Hold A')], ['2', t('B 고정', 'Hold B')]]);
  hold.onchange = () => update();
  const keys = arrows.map((arrow, dir) => button(actions, arrow, () => play(Number(hold.value) * 4 + dir)));
  boards.tabIndex = 0;
  boards.onkeydown = event => {
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    if (!event.repeat) keys[dir].click();
  };
  const meter = element('output', root);
  const history = element('div', root, null, 'kc-tools kc-duet-history');
  const undo = button(history, t('무르기', 'Undo'), () => play('undo'));
  const redo = button(history, t('다시 진행', 'Redo'), () => play('redo'));
  const restart = button(history, t('처음부터', 'Restart'), () => play('again'));
  const guide = button(history, t('길 안내', 'Guide'), () => {
    const hint = round.game.hint(round.entry.moves);
    if (!hint) return;
    hold.value = String(hint.undo ? 0 : Math.floor(hint.key / 4));
    update();
    const key = hint.undo ? undo : keys[hint.key % 4];
    key.classList.add('kc-next-tilt');
    note.textContent = hint.undo ? t('먼저 무를 횟수 ', 'Undo first ') + hint.undo :
      hold.selectedOptions[0].textContent + ' ' + arrows[hint.key % 4] + t(' / 필요한 힘 ', ' / Energy needed ') + hint.left;
  });
  const best = button(history, t('최고 기록 열기', 'Load best'), () => play('best'));
  const note = element('output', root);
  const save = element('small', root);
  const gift = element('div', root, null, 'kc-duet-art');
  const preview = element('canvas', gift);
  preview.setAttribute('role', 'img');
  preview.setAttribute('aria-label', t('두 구슬의 자국을 겹친 그릇', 'Bowl with two overlapping bead trails'));
  button(gift, t('두 길을 도안에 새기기', 'Apply both trails to design'), () => {
    if (result) apply({ ...model(), bands: result.bands });
  });
  const recent = select(root, [['', t('최근 두 판 도전', 'Recent paired challenges')]]);
  recent.onchange = () => {
    if (!recent.value) return;
    const item = log.list[Number(recent.value)];
    open(review(readCode(item.id)).game, item);
  };
  element('small', root, t('이 장소에서 마지막으로 움직인 여덟 조합이 저장됩니다.',
    'Keep the last eight pairs played at this venue.'));
  function open(game, entry) {
    source = game;
    pick.replaceChildren();
    for (let a = 0; a < source.legs.length; a++) {
      for (let b = a + 1; b < source.legs.length; b++) {
        element('option', pick, 'A ' + (a + 1) + ' / B ' + (b + 1)).value = [a, b].join(',');
      }
    }
    if (entry) pick.value = [entry.first, entry.second].join(',');
    coupling.value = entry?.mirror ? '1' : '0';
    start();
  }
  function start() {
    selection = pick.value.split(',').map(Number);
    round = log.pair(source, ...selection, coupling.value === '1');
    tips.textContent = round.game.mirror ? t('B판만 왼쪽과 오른쪽이 뒤바뀝니다.', 'Only tray B reverses left and right.') : '';
    paint = canvases.map(canvas => tray(canvas, source));
    hold.value = '0';
    update();
  }
  function play(key) {
    if (!round.play(key)) return;
    hold.value = '0';
    update(Number.isInteger(key) || key === 'redo');
  }
  function update(animate = false) {
    cancelAnimationFrame(frame);
    const { moves, redo: future, best: record } = round.entry;
    const { frames, cells, spent, done } = round.game.trace(moves);
    const paths = selection.map((phase, i) => {
      const leg = source.legs[phase];
      const text = names[i] + ' ' + square(cells[i]) + (cells[i] === leg.target ? ' ✓' : ' → ' + square(leg.target));
      labels[i].textContent = text;
      canvases[i].setAttribute('aria-label', text);
      return frames.map(f => ({ cell: f.cells[i], phase }));
    });
    const start = performance.now();
    const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 270 : 0;
    function draw(now) {
      const fraction = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      paint.forEach((fn, i) => fn(paths[i], fraction));
      if (fraction < 1 && boards.isConnected) frame = requestAnimationFrame(draw);
    }
    draw(start);
    meter.textContent = (done ? '✓ ' : '') + t('사용한 힘 ', 'Energy spent ') + spent + '/' + budget +
      t(' / 최소 ', ' / Minimum ') + round.game.par +
      (record ? t(' / 내 기록 ', ' / Best ') + round.game.trace(record).spent : '');
    const possible = Array.from({ length: 12 }, (_, k) => round.game.trace(moves.concat(k)));
    Array.from(hold.options).forEach((option, i) => {
      option.disabled = !possible.slice(i * 4, i * 4 + 4).some(Boolean);
    });
    hold.disabled = done || !possible.some(Boolean);
    keys.forEach((key, i) => {
      key.classList.remove('kc-next-tilt');
      const next = possible[4 * Number(hold.value) + i];
      key.disabled = !next;
      key.setAttribute('aria-label', arrows[i] + (next ? ' A ' + square(next.cells[0]) + ' B ' + square(next.cells[1]) : ''));
    });
    undo.classList.remove('kc-next-tilt');
    undo.disabled = !moves.length;
    redo.disabled = !future.length;
    restart.disabled = !moves.length && !future.length;
    guide.disabled = done;
    best.disabled = !record || (done && !future.length && record.join() === moves.join());
    note.textContent = !done && round.game.hint(moves)?.undo ?
      t('이 길은 막혔습니다. 길 안내로 돌아갈 곳을 찾으세요.', 'No finish from here. Use Guide to find where to turn back.') : '';
    notice(save, t, round.status);
    recent.replaceChildren();
    element('option', recent, t('최근 두 판 도전', 'Recent paired challenges')).value = '';
    log.list.forEach((item, i) => {
      const title = '#' + (i + 1) + ' A ' + (item.first + 1) + ' / B ' + (item.second + 1) +
        (item.mirror ? ' ⇄' : ' ⇉') + ' / ' + item.moves.length + (item.best ? ' ✓' : '');
      element('option', recent, title).value = i;
    });
    recent.hidden = !log.list.length;
    gift.hidden = !done;
    result = round.game.print(moves);
    if (result) {
      const draft = model();
      vessel(preview, { form: { height: heights[draft.size] }, motif: result }, draft.shape, [0, 0, 0], draft.paint, 0);
    }
  }
  return (book, game) => {
    if (!books.has(book)) books.set(book, pairs(book, storage));
    log = books.get(book);
    open(game);
  };
}
