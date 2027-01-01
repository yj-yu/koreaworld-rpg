import { festivals } from './festival-desk.js';
import { designDesk } from './designer.js';
import { element, select, button } from '../directory-controls.js';
import { plotGrid, describe } from './beams.js';
import { lighting, boardFor, restoreLights, moveLimit } from './lighting.js';
import { hues, location, symbols } from './optics.js';
import { lanterns } from './lanterns.js';

function handbook(root, t) {
  const guide = element('details', root);
  element('summary', guide, t('빛을 섞고 나누는 방법', 'Mixing and splitting light'));
  for (const line of [
    t('삼각형은 등불 방향입니다. 금색 모서리가 있는 장치를 눌러 돌리세요. 네모 창은 테두리와 같은 색을 받으면 체크 표시가 납니다.',
      'Triangles show lantern directions. Tap gold-cornered optics to rotate them. Match a square window’s rim for a tick.'),
    t('실선은 빛을 꺾고 점선은 빛을 꺾으면서 일부를 직진시킵니다. 평행한 틈은 같은 방향의 빛만 통과시킵니다.',
      'Solid mirrors bend light. Dashed ones also pass a straight ray. Slits admit parallel rays only.'),
    t('마름모 필터는 표시된 성분만 남깁니다. 삼각 분광기의 화살표는 빨강이 꺾이는 방향입니다. 파랑은 반대로, 초록은 곧장 나갑니다.',
      'Diamond filters keep the marked component. A prism arrow gives the red turn. Blue turns opposite and green goes straight.'),
    t('빨강과 초록은 노랑, 초록과 파랑은 청록, 파랑과 빨강은 자홍입니다. 셋이 모이면 하양입니다. × 표시는 어둡게 남겨 두세요.',
      'Red plus green is yellow, green plus blue is cyan, blue plus red is magenta. All three make white. Keep × zones dark.'),
  ]) element('p', guide, line);
  element('span', guide, hues.slice(1).map((pair, i) => symbols[i + 1] + ' ' + t(...pair)).join(' / '));
}

function rayInspector(parent, t, paint) {
  const panel = element('details', parent, null, 'st-inspector');
  element('summary', panel, t('빛이 닿는 순서', 'Follow the beams'));
  const slider = element('input', panel);
  const text = element('output', panel);
  slider.type = 'range';
  slider.min = '0';
  slider.setAttribute('aria-label', t('광선 이동 거리', 'Ray distance'));
  const tools = element('div', panel, null, 'st-tools');
  const back = button(tools, t('한 칸 전', 'Back one'), () => seek(Number(slider.value) - 1));
  const next = button(tools, t('한 칸 더', 'Next step'), () => seek(Number(slider.value) + 1));
  button(tools, t('끝까지', 'All rays'), () => seek(Number(slider.max)));
  const rays = element('div', panel, null, 'st-deck');
  let trace;
  function seek(depth) {
    if (!trace) return;
    slider.value = String(depth);
    const value = Number(slider.value);
    back.disabled = value === 0;
    next.disabled = value === Number(slider.max);
    text.textContent = value + ' / ' + slider.max;
    rays.replaceChildren();
    if (panel.open) {
      for (const entry of trace.rays.filter(ray => ray.depth + 1 === value)) {
        element('span', rays, location(entry.at) + ' → ' + location(entry.to) + ' / ' + t(...hues[entry.mask]));
      }
    }
    paint(panel.open ? value : Infinity);
  }
  slider.oninput = () => seek(slider.value);
  panel.ontoggle = () => seek(panel.open ? 1 : slider.max);
  return beam => {
    trace = beam;
    slider.max = String(beam.rays.reduce((max, ray) => Math.max(max, ray.depth + 1), 0));
    seek(slider.max);
  };
}

export function lightDesk(parent, t, records) {
  const root = element('div', parent, null, 'st-light');
  const selector = select(root, lanterns.map((level, i) => [i, (i + 1) + ' / ' + t(...level.title)]));
  selector.setAttribute('aria-label', t('조명 과제', 'Lighting puzzle'));
  const story = element('p', root);
  handbook(root, t);
  const saved = new Map();
  const boards = new Map();
  let game, index = 0, beam, focus = -1;
  const stars = new Map();
  const status = element('output', root);
  const note = element('span', root, null, 'st-audience');
  note.setAttribute('role', 'status');
  const draw = plotGrid(root, t, choose);
  const nav = element('div', root, null, 'st-tools st-light-nav');
  const undo = button(nav, t('되돌리기', 'Undo'), () => seek(beam.turns - 1));
  const redo = button(nav, t('다시 실행', 'Redo'), () => seek(beam.turns + 1));
  const hint = button(nav, t('다음 거울 힌트', 'Next optic hint'), () => {
    const at = game.hint();
    if (at == null) {
      note.textContent = t('몇 수 되돌린 뒤 다시 시도하세요.', 'Undo a few turns and try again.');
      return;
    }
    focus = at;
    note.textContent = describe(t, game.plan.board[at], game.state) + t(' / 한 번 돌리세요.', ' / Turn once.');
    inspector(beam);
  });
  button(nav, t('처음부터', 'Reset'), () => seek(0));
  const forward = button(root, t('다음 조명으로', 'Next lighting puzzle'), () => openLevel(index + 1));
  const receipts = element('div', root, null, 'st-deck');
  const inspector = rayInspector(root, t, depth => draw(game, beam, depth, focus));
  const knobs = element('details', root, null, 'st-optics');
  element('summary', knobs, t('장치 목록에서 돌리기', 'Turn from a list'));
  const switches = element('div', knobs, null, 'st-deck');
  festivals(root, t, records);
  const archive = element('details', root, null, 'st-light-file');
  element('summary', archive, t('조명 기록과 재생', 'Lighting record and replay'));
  const path = element('div', archive, null, 'st-tools');
  const code = element('textarea', archive);
  code.readOnly = true;
  code.onfocus = () => code.select();
  code.setAttribute('aria-label', t('조명 기록', 'Lighting record'));
  const incoming = element('textarea', archive);
  incoming.maxLength = 550;
  incoming.setAttribute('aria-label', t('받은 조명 기록', 'Incoming lighting record'));
  const report = element('output', archive);
  button(archive, t('기록 불러오기', 'Load lighting record'), () => {
    const text = incoming.value.trim();
    const level = lanterns.findIndex(row => row.text === text.split('/')[1]);
    const valid = restoreLights(text, level >= 0 ? getBoard(level) : null);
    if (!valid) {
      report.textContent = t('조명 기록이 올바르지 않습니다.', 'Invalid lighting record.');
      return;
    }
    if (level < 0) openCustom(valid);
    else {
      saved.set(level, valid);
      openLevel(level);
    }
    report.textContent = t('조명 기록을 열었습니다.', 'Lighting record loaded.');
  });
  function openCustom(custom) {
    if (selector.options.length === lanterns.length) {
      element('option', selector, t('직접 만든 조명판', 'Custom lighting')).value = '-1';
    }
    saved.set(-1, custom);
    openLevel(-1);
    selector.scrollIntoView({ block: 'nearest' });
  }
  designDesk(root, t, () => game.code.split('/')[1], board => openCustom(lighting(board)));
  function getBoard(id) {
    if (!boards.has(id)) boards.set(id, boardFor(lanterns[id].text));
    return boards.get(id);
  }
  function openLevel(id) {
    if (!lanterns[id] && !saved.has(id)) return;
    index = id;
    if (!saved.has(id)) saved.set(id, lighting(getBoard(id)));
    game = saved.get(id);
    selector.value = String(id);
    story.textContent = id < 0 ? t('공유한 조명판의 모든 창에 빛을 맞추세요.',
      'Light every target in this shared plot.') : t(...lanterns[id].story);
    focus = -1;
    note.textContent = '';
    render();
  }
  function choose(at) {
    if (!game.rotate(at)) {
      if (beam.turns === moveLimit) note.textContent = t('조작 한도입니다. 되돌리기를 사용하세요.', 'Move limit. Use undo.');
      return;
    }
    focus = at;
    note.textContent = describe(t, game.plan.board[at], game.state);
    render();
  }
  function seek(turns) {
    if (!game.seek(turns)) return;
    focus = game.moves[turns - 1] ?? -1;
    note.textContent = '';
    render();
  }
  function timeline() {
    if (!archive.open || !game) return;
    path.replaceChildren();
    button(path, '0', () => seek(0));
    for (const [i, at] of game.moves.entries()) {
      const go = button(path, (i + 1) + ' / ' + location(at), () => seek(i + 1));
      go.setAttribute('aria-pressed', String(i + 1 === beam.turns));
    }
  }
  function render() {
    report.textContent = '';
    beam = game.report;
    if (beam.complete) {
      stars.set(index, Math.max(stars.get(index) || 0, beam.stars));
      note.textContent = '★'.repeat(beam.stars) + ' / ' + t('조명 완성', 'Lighting ready');
    }
    lanterns.forEach((row, i) => {
      selector.options[i].text = (i + 1) + ' / ' + t(...row.title) + ' ' + '★'.repeat(stars.get(i) || 0);
    });
    status.textContent = t('창 ', 'Windows ') + beam.matched.length + ' / ' + game.plan.windows.length +
      t(' / 조작 ', ' / Turns ') + beam.turns + t(' / 최단 ', ' / Best possible ') + game.par;
    undo.disabled = !beam.turns;
    redo.disabled = beam.turns === game.moves.length;
    hint.disabled = beam.complete;
    forward.hidden = index < 0 || !beam.complete || index === lanterns.length - 1;
    receipts.replaceChildren();
    for (const at of [...game.plan.windows, ...game.plan.guarded]) {
      const actual = beam.masks[at];
      const expected = game.plan.board[at].mask;
      const label = (actual === expected ? '✓ ' : '○ ') + location(at) + ' / ' +
        t(...hues[actual]) + ' → ' + t(...hues[expected]);
      element('span', receipts, label);
    }
    inspector(beam);
    switches.replaceChildren();
    for (const at of game.plan.knobs) {
      const key = button(switches, describe(t, game.plan.board[at], game.state), () => choose(at));
      key.disabled = beam.complete;
    }
    code.value = game.code;
    timeline();
  }
  archive.ontoggle = timeline;
  selector.onchange = () => openLevel(Number(selector.value));
  root.hidden = true;
  return {
    open() { root.hidden = false; openLevel(index); },
    hide() { root.hidden = true; },
  };
}
