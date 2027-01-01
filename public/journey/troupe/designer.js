import { element, select, button, checkbox } from '../directory-controls.js';
import { blueprint } from './blueprint.js';
import { fixture, location, hues, fixtures, symbols, size } from './optics.js';
import { paintPlot, describe } from './beams.js';

const issues = {
  lamps: ['등불을 1개에서 6개까지 놓으세요.', 'Place one to six lanterns.'],
  windows: ['창을 1개에서 8개까지 놓으세요.', 'Place one to eight windows.'],
  knobs: ['회전 장치가 필요합니다. 방향 조합이 4,096개를 넘으면 일부를 고정하세요.',
    'Add a rotating optic. If combinations exceed 4,096, lock some optics.'],
  solved: ['시작부터 모든 창이 맞습니다. 장치 방향을 바꿔 보세요.',
    'All targets are lit at the start. Turn an optic before sharing.'],
  impossible: ['가능한 방향을 모두 검사했지만 해답이 없습니다.', 'No solution in any orientation.'],
};

export function designDesk(root, t, source, test) {
  const panel = element('details', root, null, 'st-design');
  const plan = blueprint();
  element('summary', panel, t('조명판 제작소', 'Design a lighting puzzle'));
  element('small', panel, t('장치를 고른 뒤 판을 눌러 놓으세요. 같은 칸에 새 장치를 놓으면 교체됩니다.',
    'Choose a fixture and tap the plot. Stamping an occupied cell replaces it.'));
  const top = element('div', panel, null, 'st-tools');
  button(top, t('현재 과제 복제', 'Copy current puzzle'), () => {
    plan.replace(source());
    render();
  });
  button(top, t('새 판', 'Blank plot'), () => { plan.replace(''); render(); });
  const tools = element('div', panel, null, 'st-deck');
  const type = select(tools, Object.keys(fixtures).map(name => [name, t(...fixtures[name])]));
  type.value = 'lamp';
  type.setAttribute('aria-label', t('놓을 장치', 'Fixture to place'));
  const hue = select(tools, hues.slice(1).map((pair, i) => [i + 1, t(...pair) + ' ' + symbols[i + 1]]));
  hue.setAttribute('aria-label', t('빛깔', 'Light colour'));
  const facing = select(tools, [
    [0, t('위', 'North')], [1, t('오른쪽', 'East')], [2, t('아래', 'South')], [3, t('왼쪽', 'West')],
  ]);
  facing.setAttribute('aria-label', t('등불 방향', 'Lantern direction'));
  const flipped = checkbox(tools, t('반대 방향', 'Flip'));
  const locked = checkbox(tools, t('고정', 'Lock'));
  const move = checkbox(panel, t('두 칸을 눌러 장치 교환', 'Swap fixtures with two taps'));
  const frame = element('div', panel, null, 'st-beams');
  const canvas = element('canvas', frame);
  canvas.width = canvas.height = 1050;
  canvas.setAttribute('aria-hidden', 'true');
  const overlay = element('div', frame, null, 'st-beam-keys');
  const keys = Array.from({ length: size }, (_, at) => button(overlay, '', () => choose(at)));
  const line = element('output', panel);
  const actions = element('div', panel, null, 'st-tools');
  const undo = button(actions, t('편집 취소', 'Undo edit'), () => { plan.undo(); render(); });
  const redo = button(actions, t('편집 복원', 'Redo edit'), () => { plan.redo(); render(); });
  const out = element('textarea', panel);
  out.setAttribute('aria-label', t('공유할 조명판', 'Puzzle to share'));
  out.readOnly = true;
  out.onfocus = () => out.select();
  button(actions, t('해답 검사', 'Check solutions'), () => {
    const result = plan.evaluate();
    if (result.problem) {
      line.textContent = t(...issues[result.problem]);
      return;
    }
    checked = result.board;
    out.value = result.code;
    out.hidden = start.hidden = false;
    line.textContent = t('해답 수 ', 'Solutions ') + checked.wins.length +
      t(' / 최단 조작 ', ' / Minimum turns ') + checked.par;
  });
  const start = button(panel, t('내 조명판 풀기', 'Play my puzzle'), () => {
    if (!checked) return;
    panel.open = false;
    test(checked);
  });
  let first = null, checked;
  function configure() {
    const name = type.value;
    const filter = name === 'gel';
    hue.hidden = !['window', 'lamp', 'gel'].includes(name);
    facing.hidden = name !== 'lamp';
    const flip = ['shutter', 'splitter', 'mirror', 'prism'].includes(name);
    flipped.parentElement.hidden = !flip;
    locked.parentElement.hidden = !(filter || flip);
    for (const option of hue.options) {
      option.disabled = filter && !locked.checked && ![1, 2, 4, 7].includes(Number(option.value));
    }
    if (hue.selectedOptions[0]?.disabled) hue.value = '1';
    tools.hidden = move.checked;
    first = null;
  }
  function choose(at) {
    if (move.checked && first === null) {
      first = at;
      line.textContent = location(at) + t(' / 교환할 칸을 고르세요.', ' / Pick the other cell.');
      return;
    }
    if (move.checked) plan.swap(first, at);
    else plan.place(at, {
      type: type.value, angle: type.value === 'lamp' ? Number(facing.value) : Number(flipped.checked),
      locked: locked.checked, mask: Number(hue.value),
    });
    render();
    line.textContent = keys[at].title;
  }
  function render() {
    checked = null;
    first = null;
    undo.disabled = !plan.canUndo;
    redo.disabled = !plan.canRedo;
    out.hidden = start.hidden = true;
    out.value = '';
    line.textContent = '';
    const board = plan.tokens.map((token, at) => fixture(token) || { at, type: 'empty', count: 1 });
    let state = '';
    for (const item of board) {
      if (item.count > 1) {
        item.index = state.length;
        state += item.angle;
      }
      const name = describe(t, item, state);
      keys[item.at].setAttribute('aria-label', name);
      keys[item.at].title = name;
    }
    paintPlot(canvas, { board }, state, { rays: [] }, 0, plan.selected);
  }
  type.onchange = locked.onchange = move.onchange = configure;
  configure();
  render();
}
