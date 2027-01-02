import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { vessel } from '../vessel.js';
import { commission } from '../blueprint.js';
import { commissions } from '../commissions.js';
import { limit } from '../album.js';
import { records, change } from './record.js';
import { puzzle, rules } from './hinges.js';
import { artwork, display, transfer } from './screen.js';

export function workshop(root, t, storage, cabinet, visit) {
  const archives = new WeakMap();
  let trip, record, game, block, span, master, source, model, finish;
  const tabs = element('div', root, null, 'kc-tools kc-bindings');
  const modes = rules.map((label, i) => button(tabs, t(...label), () => open(i)));
  element('p', root, t('왼쪽부터 1에서 5까지 모두 위를 향하게 하세요. 묶은 폭을 반 바퀴 돌리면 순서와 방향이 함께 바뀝니다. 구간 번호는 현재 자리입니다.',
    'Arrange 1 to 5 upright from left to right. A half turn reverses a group and turns each leaf upside down. Select by current position.'));
  const canvas = element('canvas', root);
  canvas.setAttribute('role', 'img');
  const sequence = element('p', root, null, 'kc-status');
  sequence.setAttribute('role', 'status');
  const meter = element('small', root);
  const tools = element('div', root, null, 'kc-tools');
  const picker = select(tools, [['0', t('돌릴 구간', 'Span to turn')]]);
  picker.setAttribute('aria-label', t('돌릴 구간', 'Span to turn'));
  picker.onchange = () => {
    span = Number(picker.value);
    draw();
  };
  const flip = button(tools, t('묶어 돌리기', 'Turn span'), () => play(span));
  const hint = button(tools, t('구간 추천', 'Suggest span'), () => {
    span = game.play(block.moves).hint;
    draw();
    flip.focus();
  });
  const history = element('div', root, null, 'kc-tools');
  const undo = button(history, t('무르기', 'Undo'), () => play('undo'));
  const redo = button(history, t('다시 진행', 'Redo'), () => play('redo'));
  const restart = button(history, t('처음부터', 'Restart'), () => play('restart'));
  const warning = element('small', root);
  const hall = element('div', root, null, 'kc-screen-prize');
  const angle = element('input', hall);
  angle.type = 'range';
  angle.min = '0';
  angle.max = '48';
  angle.value = '26';
  angle.setAttribute('aria-label', t('병풍 접는 각도', 'Screen fold angle'));
  const degrees = element('span', hall);
  angle.oninput = exhibition;
  const exportLink = element('a', hall, t('병풍 그림 저장', 'Save screen image'));
  exportLink.download = 'moonware-screen.png';
  element('p', hall, t('판화에서 세 줄을 골라 그릇에 새깁니다. 같은 무늬가 반복되면 이음매에 표식을 하나 넣습니다.',
    'Transfer three rows of the print onto pottery. A seam mark breaks repeating patterns.'));
  const preview = element('canvas', hall);
  preview.setAttribute('role', 'img');
  const pieces = element('div', hall, null, 'kc-tools');
  const profile = select(pieces, [['0', '']]);
  profile.setAttribute('aria-label', t('판화 그릇 모양', 'Printed pottery shape'));
  profile.onchange = paint;
  const crop = select(pieces, [
    ['-2', t('윗부분 채집', 'Sample upper rows')],
    ['0', t('중심 채집', 'Sample middle rows')],
    ['2', t('아랫부분 채집', 'Sample lower rows')],
  ]);
  crop.setAttribute('aria-label', t('무늬를 읽을 위치', 'Pattern sample position'));
  crop.value = '0';
  crop.onchange = paint;
  const code = element('textarea', hall, null, 'kc-code');
  code.rows = 2;
  code.readOnly = true;
  code.setAttribute('aria-label', t('병풍 도안 번호', 'Screen design code'));
  code.onfocus = () => code.select();
  const keep = button(hall, '', () => {
    const shelf = cabinet();
    if (!shelf.find(code.value)) shelf.add(model);
    const session = shelf.session(code.value);
    paint();
    if (session) visit(session);
  });
  const capacity = element('small', hall);
  const saveMode = element('small', hall);

  function exhibition() {
    const value = Number(angle.value);
    degrees.textContent = value + '°';
    display(canvas, master, finish.row, null, value * Math.PI / 180, true);
    exportLink.href = canvas.toDataURL('image/png');
  }
  function paint() {
    const slot = Number(profile.value);
    model = transfer(trip, slot, Number(crop.value));
    const order = commission(model);
    code.value = order.key;
    vessel(preview, order, model.shape, [0, 0, 0], model.paint, 0);
    preview.setAttribute('aria-label', t(...source[slot].form.title) + ' / ' + t(...trip.edition.name));
    const shelf = cabinet();
    const found = shelf.find(order.key);
    keep.disabled = shelf.mode === 'stale' || !found && shelf.items.length >= limit;
    keep.textContent = found ? t('이어서 빚기', 'Resume piece') : t('작품장에 저장하고 빚기', 'Save and shape');
    capacity.textContent = !found && shelf.items.length >= limit
      ? t('작품장이 가득 찼습니다. 번호를 보관하거나 도안 교환에서 한 칸을 비워 주세요.',
        'Shelf full. Keep the code or free a slot in Design exchange.')
      : t('작품장 ', 'Shelf ') + shelf.items.length + '/' + limit;
    notice(saveMode, t, shelf.mode);
  }
  function draw() {
    const state = game.play(block.moves);
    const done = !state.distance;
    picker.value = String(span);
    sequence.textContent = state.row.map(n => Math.abs(n) + (n > 0 ? '↑' : '↓')).join('  ');
    canvas.setAttribute('aria-label', t(...trip.edition.name) + ' / ' + sequence.textContent);
    meter.textContent = t('이동 ', 'Moves ') + block.moves.length + '/64 / ' +
      t('최단 ', 'Par ') + game.opening.distance + t(' / 남은 수 ', ' / Remaining ') + state.distance;
    modes.forEach((key, i) => {
      const best = record.data.paths[i].best;
      key.textContent = t(...rules[i]) + (best ? ' ✓ ' + best.length : '');
      key.setAttribute('aria-pressed', String(i === record.data.mode));
    });
    hall.hidden = !done;
    tools.hidden = done;
    flip.disabled = hint.disabled = block.moves.length === 64;
    undo.disabled = !block.moves.length;
    redo.disabled = !block.later.length;
    restart.disabled = undo.disabled && redo.disabled;
    if (done) {
      finish = state;
      exhibition();
      paint();
    } else display(canvas, master, state.row, game.spans[span], .24, false);
    notice(warning, t, record.commit());
  }
  function play(action) {
    if (change(game, block, action)) draw();
  }
  function open(mode) {
    record.data.mode = mode;
    game = puzzle(trip, mode);
    block = record.data.paths[mode];
    span = 0;
    picker.replaceChildren();
    game.spans.forEach(([a, b], i) => {
      element('option', picker, a === b ? '#' + (a + 1) : '#' + (a + 1) + ' → #' + (b + 1)).value = i;
    });
    draw();
  }
  return current => {
    trip = current;
    master = artwork(trip);
    source = commissions(trip.home);
    profile.replaceChildren();
    source.forEach((order, i) => element('option', profile, t(...order.form.title)).value = i);
    if (!archives.has(trip)) archives.set(trip, records(trip, storage));
    record = archives.get(trip);
    open(record.data.mode);
  };
}
