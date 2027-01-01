import { button, element, select, checkbox } from '../directory-controls.js';
import { installations } from './installations.js';
import { knot } from './fly-loft.js';
import { limit } from './counterweight.js';
import { rehang, pegName, rodName, ornaments, positions } from './balance.js';
import { suspension, rests } from './swing.js';
import { diagram, locate } from './charms.js';

function ties(parent, t, load, exportRun) {
  const panel = element('details', parent, null, 'st-ties');
  element('summary', panel, t('매듭 기록과 이어하기', 'Share or load the knots'));
  const out = element('textarea', panel);
  out.readOnly = true;
  out.onfocus = () => out.select();
  out.setAttribute('aria-label', t('내 매듭 기록', 'My knots'));
  const entry = element('textarea', panel);
  entry.maxLength = 201;
  entry.setAttribute('aria-label', t('받은 매듭 기록', 'Received knots'));
  const feedback = element('output', panel);
  const prompt = element('div', panel, null, 'st-record');
  prompt.hidden = true;
  element('span', prompt, t('해당 장식의 진행을 바꿉니다. 최고 기록은 남습니다.',
    'Replace progress on that mobile? Your best record stays.'));
  button(prompt, t('열기', 'Open'), () => {
    const ok = load(entry.value.trim());
    prompt.hidden = true;
    feedback.textContent = ok ? t('매듭을 복원했습니다.', 'Knots restored.') :
      t('장치 또는 이동 순서가 잘못되었습니다.', 'Invalid mobile or moves.');
  });
  button(prompt, t('취소', 'Cancel'), () => { prompt.hidden = true; });
  button(panel, t('진행 불러오기', 'Load progress'), () => { prompt.hidden = false; });
  entry.oninput = () => { prompt.hidden = true; feedback.textContent = ''; };
  return () => {
    out.value = exportRun();
    feedback.textContent = '';
    prompt.hidden = true;
  };
}

export function workshop(parent, t, signal, shelf, mount) {
  const root = element('div', parent, null, 'st-mobile');
  const choose = select(root, installations.map((row, i) => [i, t(...row.title)]));
  choose.setAttribute('aria-label', t('균형 장식 고르기', 'Choose a mobile'));
  const story = element('p', root);
  const rules = element('details', root);
  element('summary', rules, t('줄과 막대의 균형', 'Balancing a mobile'));
  element('p', rules, t('무게에 중심에서 떨어진 칸 수를 곱하세요. 왼쪽과 오른쪽의 합이 같아야 수평입니다. 아래 막대는 달린 물건 전부의 무게로 계산합니다.',
    'Multiply each weight by its distance from the centre. Match both totals. Lower bars pull with the combined weight of their ornaments.'));
  element('p', rules, t('장식을 고른 뒤 빈 고리를 누르세요. 두 장식 모두 옮길 수 있으면 교환합니다. 막대를 고르고 확대하면 작은 고리를 더 쉽게 잡을 수 있습니다.',
    'Pick an ornament and a free peg. Occupied pegs allow a swap if both pieces can move. Select a bar and zoom for smaller pieces.'));
  const tally = element('output', root);
  const bars = element('div', root, null, 'st-tools st-rods');
  const zoom = checkbox(root, t('선택한 막대 확대', 'Isolate selected branch'));
  const board = element('canvas', root);
  board.width = 1600;
  board.height = 960;
  board.setAttribute('role', 'img');
  const math = element('div', root, null, 'st-totals');
  const pick = element('div', root, null, 'st-tools st-pick');
  const selectedLine = element('span', root, null, 'st-audience');
  const pins = element('div', root, null, 'st-pins');
  const tips = element('output', root);
  tips.setAttribute('aria-live', 'polite');
  const tools = element('div', root, null, 'st-tools st-rig-tools');
  const undo = button(tools, t('한 수 전', 'Undo turn'), () => jump(game.report.cursor - 1));
  const redo = button(tools, t('한 수 뒤', 'Redo turn'), () => jump(game.report.cursor + 1));
  button(tools, t('처음부터', 'Reset'), () => jump(0));
  const hint = button(tools, t('고리 힌트', 'Peg hint'), () => {
    const step = game.hint();
    if (!step) {
      tell(t('몇 수 되돌려 주세요.', 'Undo some turns.'));
      return;
    }
    selectSlot(step.id);
    tell(name(game.rig.slots[step.id]) + ' → ' + pegName(step.to));
    buttons.get(step.to).focus({ preventScroll: true });
  });
  const display = button(root, t('완성작을 자유 연출에 걸기', 'Hang the finished mobile in Direct'), () => {
    const code = game.report.complete ? knot(index, game) : shelf.best(index);
    if (code) mount(code);
  });
  const next = button(root, t('다음 장식', 'Next mobile'), () => start(index + 1));
  const caution = element('small', root);
  const updateCode = ties(root, t, text => {
    const entry = shelf.load(text);
    if (!entry) return false;
    start(entry.index);
    return true;
  }, () => knot(index, game));
  const buttons = new Map();
  let index = 0, game, active, selected, drawing, spring, motion, drag;
  for (const r of positions) {
    const key = button(pins, pegName(r), () => move(r));
    buttons.set(r, key);
  }
  function tell(value) {
    tips.textContent = value;
  }
  function name(slot) {
    return slot.child === null ? t(...ornaments[slot.shape].title) : t('막대 ', 'Bar ') + rodName(slot.child);
  }
  function start(i) {
    const run = shelf.open(i);
    if (!run) return;
    game = run;
    index = i;
    choose.value = String(i);
    story.textContent = t(...installations[i].text);
    spring = suspension(game.rig, game.state);
    setBar(0);
  }
  function setBar(i) {
    active = i;
    const ids = game.rig.bars[i].ids;
    selected = ids.find(id => game.rig.slots[id].rail.length > 1) ?? ids[0];
    render();
  }
  function selectSlot(id) {
    const slot = game.rig.slots[id];
    if (!slot) return;
    active = slot.bar;
    selected = id;
    render();
  }
  function changed() {
    shelf.store(index);
    spring.update(game.state, performance.now());
    render();
  }
  function move(to) {
    if (!game.change(selected, to)) {
      tell(game.report.cursor >= limit ? t('되돌린 뒤 옮겨 주세요.', 'Undo before moving again.') :
        t('이 고리에는 걸 수 없습니다.', 'Cannot hang on this peg.'));
      return;
    }
    changed();
  }
  function jump(i) {
    if (game.seek(i)) changed();
  }
  function stop() {
    if (motion != null) cancelAnimationFrame(motion);
    motion = null;
    drag = null;
  }
  function paint(time) {
    if (root.hidden || signal.aborted) return;
    const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches && time < spring.until;
    const angles = moving ? spring.sample(time) : rests(game.rig, game.state);
    drawing = diagram(board, game.rig, game.state, angles, active, selected, zoom.checked);
    motion = moving ? requestAnimationFrame(paint) : null;
  }
  function trace(bar, state, right) {
    const all = bar.ids.filter(id => (state[id] > 0) === right);
    return all.map(id => game.rig.slots[id].mass + '×' + Math.abs(state[id])).join(' + ') || '0';
  }
  function render() {
    stop();
    const { rig, state, report } = game;
    const { complete, cursor, count } = report;
    tally.textContent = t('수평 ', 'Level ') + count + ' / ' + rig.bars.length +
      t(' / 이동 ', ' / Moves ') + cursor + t(' / 최단 ', ' / Best possible ') + game.par;
    for (const [i, row] of installations.entries()) {
      choose.options[i].text = (shelf.best(i) ? '✓ ' : '') + (i + 1) + ' / ' + t(...row.title);
    }
    bars.replaceChildren();
    for (const bar of rig.bars) {
      const torque = report.bars[bar.index].torque;
      const label = rodName(bar.index) + (torque === 0 ? ' ✓' : torque < 0 ? ' ↙' : ' ↘');
      const key = button(bars, label, () => setBar(bar.index));
      key.setAttribute('aria-pressed', String(active === bar.index));
    }
    const current = rig.bars[active];
    const result = report.bars[active];
    math.replaceChildren();
    for (const [side, value] of [[false, result.left], [true, result.right]]) {
      const card = element('div', math);
      element('strong', card, (side ? t('오른쪽 ', 'Right ') : t('왼쪽 ', 'Left ')) + value);
      element('small', card, trace(current, state, side));
    }
    pick.replaceChildren();
    for (const id of current.ids) {
      const item = rig.slots[id];
      const title = name(item) + ' / ' + pegName(state[id]) +
        (item.rail.length === 1 ? t(' 고정', ' locked') : '');
      const key = button(pick, title, () => selectSlot(id));
      key.setAttribute('aria-pressed', String(id === selected));
    }
    const piece = rig.slots[selected];
    selectedLine.textContent = name(piece) + t(' / 무게 ', ' / Weight ') + piece.mass +
      t(' / 위치 ', ' / Position ') + pegName(state[selected]);
    board.setAttribute('aria-label', tally.textContent + ' / ' + selectedLine.textContent);
    for (const [r, key] of buttons) {
      key.disabled = complete || cursor === limit || !rehang(rig, state, selected, r);
      key.setAttribute('aria-pressed', String(r === state[selected]));
      const other = current.ids.find(id => state[id] === r && id !== selected);
      key.textContent = pegName(r) + (other !== undefined ? ' ⇄' : '');
      key.title = other === undefined ? pegName(r) : name(rig.slots[other]);
    }
    undo.disabled = cursor === 0;
    redo.disabled = cursor === game.history.length;
    hint.disabled = complete;
    next.hidden = !complete || index === installations.length - 1;
    display.hidden = !complete && !shelf.best(index);
    tell(complete ? '★'.repeat(report.stars) + ' / ' + t('균형 완성', 'Balanced') :
      result.level ? t('이 막대는 수평입니다.', 'This bar is level.') :
      (result.torque > 0 ? t('오른쪽이 무겁습니다.', 'Right side heavier.') :
        t('왼쪽이 무겁습니다.', 'Left side heavier.')));
    caution.textContent = shelf.locked ? t('기기 저장 중단. 매듭 기록을 복사해 주세요.', 'Autosave paused. Copy your knots.') : '';
    updateCode();
    paint(performance.now());
  }
  function point(event) {
    const rect = board.getBoundingClientRect();
    return [(event.clientX - rect.left) * 800 / rect.width, (event.clientY - rect.top) * 480 / rect.height];
  }
  board.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || !drawing) return;
    const p = point(event);
    const id = locate(drawing, ...p, 'slot', active);
    if (id !== null) selectSlot(id);
    drag = { id: event.pointerId, item: id, p };
    board.setPointerCapture(event.pointerId);
  };
  board.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const p = point(event);
    const moved = Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 12;
    const target = locate(drawing, ...p, 'peg', active);
    const apply = moved || drag.item === null;
    drag = null;
    if (apply && target !== null) move(target);
  };
  board.onpointercancel = board.onlostpointercapture = () => { drag = null; };
  zoom.onchange = render;
  choose.onchange = () => start(Number(choose.value));
  signal.addEventListener('abort', stop, { once: true });
  root.hidden = true;
  return {
    open() { root.hidden = false; start(index); },
    hide() { root.hidden = true; stop(); },
  };
}
