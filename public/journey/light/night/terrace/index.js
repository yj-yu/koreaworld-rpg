import { el, button } from '../../dom.js';
import { clock, unit } from '../../sun/solar.js';
import { code } from '../../shadow/draw.js';
import { pressed } from '../../shadow/ui.js';
import { titles, descriptions } from './meta.js';
import { build, hang, displacement } from './curtain.js';
import { session } from './session.js';
import { curtain, miniature, rig } from './art.js';
import { css } from './style.js';

// The exhibition clock places solar noon at 13:30, so the last
// projection coincides with the 17:30 start on the museum programme.
const programmeTime = solarHour => clock(solarHour + 1.5);
const views = [['지금', 'Current'], ['미리 보기', 'Preview'], ['엽서 원본', 'Postcard']];
const explanation = [
  ['막대 대신 투명 걸쇠에 종이를 걸어요. 이미 걸린 종이를 다른 자리로 옮기면 두 자리가 서로 바뀌어요. 새 종이로 바꾸면 원래 종이는 선반으로 돌아와요.',
    'The hooks are transparent. Move a hanging sheet to another occupied hook to swap the two. Replacing it with a sheet from the rack returns the old one to the rack.'],
  ['동쪽 벽의 막을 바라봐요. 가상 전시장 위도는 북위 38도예요. 춘분의 태양이 서쪽으로 기울면서 막에 닿는 그림자의 높이와 위치가 바뀌어요.',
    'Look toward the screen on the east wall. This fictional terrace is at 38° N on the spring equinox. As the sun moves west, the shadows change height and position.'],
  ['전시용 시계는 해가 가장 높을 때를 13시 30분으로 정했어요. 마지막 장면은 야간 개장을 준비하는 17시 30분이에요.',
    'The exhibition clock sets local solar noon to 13:30. The final projection is at 17:30 as the night show begins.'],
  ['위에서 본 걸쇠도에서 위쪽 금색 선이 막이에요. 걸쇠에서 막까지의 선은 그림자 아래쪽 중심이 닿는 칸을 가리켜요. 종이와 막의 한 칸은 모두 50cm예요.',
    'On the plan the gold line at the top is the screen. Each line joins a hook to the projected cell at the base of its cutout. Paper and screen cells are 50 cm wide.'],
  ['태양 빛은 평행하고 막과 종이도 나란해요. 그림자는 종이와 크기가 같아요. 칸 중심에 닿은 빛만 검사하며 막 밖의 그림자는 잘라 내요. 두 장이 겹친 칸에서는 한 장만 막아도 어두워요.',
    'Parallel sunlight and parallel planes keep the shadow the size of its sheet. We sample cell centers and crop to the screen. If either of two overlapping sheets blocks the light, that cell is dark.']
];

export function mount({ root, level, t, restore, save, notify, finish, tools }) {
  const model = build(level);
  const { rack, scene } = model;
  const run = session(model, level, restore, save, finish);
  let moment = 0, chosen = 1, hook = 0, view = 0, closed = false, hint = null;
  const page = el(root, 'section', 'ter');
  el(page, 'style', '', css);
  const header = el(page, 'div', 'ter-head');
  el(header, 'h3', '', t(titles[level]));
  const counter = el(header, 'strong');
  el(page, 'p', 'ter-letter', t(scene.letter));
  const desk = el(page, 'div', 'ter-desk');
  const left = el(desk, 'div', 'ter-stack');
  const right = el(desk, 'div', 'ter-stack ter-tools');
  el(left, 'p', 'ter-note', t(descriptions[level]));
  const times = el(left, 'div', 'ter-row');
  const hours = scene.hours.map((hour, i) => button(times, programmeTime(hour), () => { moment = i; draw(); }));
  const switches = el(left, 'div', 'ter-row');
  const selectors = views.map((title, i) => button(switches, t(title), () => { view = i; draw(); }));
  const art = el(left, 'div', 'ter-drawing');
  const stats = el(left, 'strong');
  el(left, 'small', 'ter-muted', t(['빈 원에는 그림자, 엑스에는 햇빛이 필요해요. 민트색 테두리는 선택한 걸쇠의 그림자예요.',
    'Hollow dots need shadow. Crosses need sunlight. Mint outlines mark the selected hook’s shadow.']));
  const map = el(left, 'div', 'ter-drawing');
  const geometry = el(left, 'p', 'ter-muted');
  const details = el(left, 'details');
  el(details, 'summary', '', t(['걸쇠도와 햇빛 읽기', 'Reading the plan and the light']));
  explanation.forEach(pair => el(details, 'p', '', t(pair)));
  el(right, 'p', 'ter-note', t(scene.lesson));
  const paperHeading = el(right, 'strong');
  const shelf = el(right, 'div', 'ter-rack');
  shelf.style.setProperty('--count', rack.length === 6 ? 3 : 4);
  const cards = rack.map((piece, i) => {
    const id = i + 1;
    const hit = button(shelf, '', () => {
      const hanging = run.board.find(v => Math.abs(v) === id);
      select(Math.abs(chosen) === id ? chosen : hanging || id, hook);
    });
    const image = el(hit, 'span');
    const caption = el(hit, 'span');
    return { hit, image, caption };
  });
  const toolsRow = el(right, 'div', 'ter-row');
  const flip = button(toolsRow, '', () => select(-chosen, hook), 'ter-flip');
  flip.hidden = !scene.flip;
  const remove = button(toolsRow, t(['떼기 선택', 'Select removal']), () => select(0, hook));
  el(right, 'strong', '', t(['2. 걸쇠 선택', '2. Choose a hook']));
  const hooks = el(right, 'div', 'ter-hooks');
  hooks.style.setProperty('--count', scene.hooks.length === 4 ? 2 : 3);
  const mounts = scene.hooks.map((_, index) => {
    const hit = button(hooks, '', () => select(chosen, index));
    el(hit, 'span', '', code(index));
    const caption = el(hit, 'span');
    return { hit, caption };
  });
  const delta = el(right, 'p', 'ter-focus');
  delta.setAttribute('role', 'status');
  const commit = button(right, '', apply, 'primary ter-commit');
  const history = el(right, 'div', 'ter-row');
  const undo = button(history, t(['무르기', 'Undo']), () => review('undo'));
  const redo = button(history, t(['다시 실행', 'Redo']), () => review('redo'));
  const reset = button(history, t(['다시 시작', 'Restart']), () => review('restart'));
  const guide = button(right, t(['한 걸음 힌트', 'One-step hint']), plan, 'ter-hint');
  const message = el(right, 'p', 'ter-cue');
  const ending = el(right, 'p', 'ter-final', t(scene.ending));
  if (run.readOnly) notify(t(['원본을 보존하기 위해 저장 없이 연습해요.', 'Practice only to protect the saved original.']));

  function name(id) {
    if (!id) return t(['빈 자리', 'Empty']);
    const piece = rack[Math.abs(id) - 1];
    return t(piece.name) + (id < 0 ? ' ' + t(['뒷면', 'Back']) : '');
  }
  function ready() {
    const board = run.board;
    hook = Math.max(0, board.indexOf(0));
    chosen = rack.findIndex((_, i) => !board.some(id => Math.abs(id) === i + 1)) + 1;
    view = 0;
    hint = null;
  }
  function select(id, position) {
    if (closed || run.finished) return;
    chosen = id;
    hook = position;
    view = 1;
    hint = null;
    draw();
  }
  function apply() {
    if (closed || !run.commit(hook, chosen)) return;
    if (run.finished) {
      view = 0;
      hint = null;
    } else ready();
    draw();
  }
  function review(action) {
    if (closed || !run[action]()) return;
    ready();
    draw();
  }
  function plan() {
    if (closed || run.finished) return;
    hint = run.hint();
    hook = hint.hook;
    chosen = hint.id;
    view = 1;
    draw();
  }

  function draw() {
    if (closed) return;
    const board = run.board;
    const pending = hang(board, hook, chosen);
    const actual = model.read(board);
    const preview = model.read(pending);
    const display = view === 1 ? preview : actual;
    const postcard = view === 2;
    const reading = postcard ? { mask: model.target[moment], missing: 0n, extra: 0n } : display.readings[moment];
    const selected = postcard ? 0n : model.projections[hook].get((view === 1 ? pending : board)[hook])[moment];
    counter.textContent = t(['걸쇠', 'Hooks']) + ' ' + actual.filled + '/' + board.length + ' / ' +
      t(['조작', 'Moves']) + ' ' + run.moves;
    selectors.forEach((item, i) => {
      pressed(item, view === i);
      item.disabled = run.finished && i === 1;
    });
    hours.forEach((item, i) => {
      const errors = display.readings[i].errors;
      item.textContent = programmeTime(scene.hours[i]) + (postcard ? '' : errors ? '  ! ' + errors : ' ✓');
      pressed(item, i === moment);
    });
    stats.textContent = t(views[view]) + ' / ' + programmeTime(scene.hours[moment]) +
      (postcard ? '' : ' / ○ ' + reading.gaps + ' / × ' + reading.spills);
    art.replaceChildren();
    curtain(art, model, reading, moment, selected, stats.textContent);
    const [, y, distance] = scene.hooks[hook];
    const { dx, dy } = displacement(distance, scene.hours[moment]);
    geometry.textContent = code(hook) + ' / ' + t(['막까지', 'Screen gap']) + ' ' + unit(distance) +
      ' / ' + t(['바닥 기준 칸', 'Base row from bottom']) + ' ' + (y + 1) +
      ' / ' + t(['왼쪽 이동', 'Shift left']) + ' ' + Math.abs(dx) +
      ' / ' + t(['아래 이동', 'Drop']) + ' ' + Math.abs(dy);
    map.replaceChildren();
    rig(map, scene, moment, hook, geometry.textContent);
    paperHeading.textContent = t(['1. 종이 선택', '1. Choose paper']) + ' / ' +
      (chosen ? name(chosen) : t(['떼기', 'Remove']));
    cards.forEach(({ hit, image, caption }, i) => {
      const active = Math.abs(chosen) === i + 1;
      const placed = board.findIndex(id => Math.abs(id) === i + 1);
      const back = active ? chosen < 0 : board[placed] < 0;
      pressed(hit, active);
      hit.disabled = run.finished;
      caption.textContent = t(rack[i].name) + (placed < 0 ? '' : ' / ' + code(placed));
      if (image.dataset.face !== String(back)) {
        image.dataset.face = String(back);
        image.replaceChildren();
        miniature(image, rack[i], back, name((back ? -1 : 1) * (i + 1)));
      }
    });
    pressed(remove, !chosen);
    remove.disabled = run.finished;
    flip.disabled = run.finished || !chosen || !model.options.includes(-chosen);
    flip.textContent = chosen < 0 ? t(['앞면으로', 'Show front']) : t(['뒤집기', 'Flip']);
    mounts.forEach(({ hit, caption }, i) => {
      pressed(hit, hook === i);
      hit.disabled = run.finished;
      caption.textContent = name(board[i]);
    });
    delta.textContent = t(['전체 어긋난 칸', 'All mismatches']) + ' ' + actual.errors +
      (run.finished ? '' : ' → ' + preview.errors);
    commit.textContent = chosen ? t(['걸기', 'Hang']) + ' / ' + name(chosen) + ' → ' + code(hook) :
      t(['떼기', 'Remove']) + ' / ' + code(hook);
    commit.disabled = run.finished || chosen === board[hook];
    undo.disabled = !run.undoable;
    redo.disabled = !run.redoable;
    reset.disabled = run.finished || (!run.moves && !run.redoable);
    guide.disabled = run.finished;
    message.hidden = !hint;
    message.textContent = hint ? t(['힌트대로 미리 보았어요. 위의 걸기 버튼으로 고정하세요.',
      'The hint is in preview. Use Hang to secure it.']) : '';
    ending.hidden = !run.finished;
  }
  ready();
  draw();
  tools.step = () => {
    if (closed || run.finished) return false;
    guide.click();
    if (commit.disabled) return false;
    commit.click();
    return true;
  };
  return () => {
    closed = true;
    delete tools.step;
    run.close();
    page.remove();
  };
}
