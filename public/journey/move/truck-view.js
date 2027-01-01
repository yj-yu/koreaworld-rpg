import { WIDTH, HEIGHT, LETTERS, ready, dimensions, accessible, pack } from './truck.js';
import { loadAdvice } from './coach.js';
import {
  make, div, row, note, button, item, paint, heading, tools, instructions, showError, rotate, select, arrows,
} from './paper.js';

function summary(ui, id) {
  const box = ui.game.state.plan.boxes[id];
  return item(ui, id) + ' / ' + ui.t('weight') + ' ' + box.mass + ' / ' + ui.t('capacity') + ' ' + box.limit;
}

function drop(ui, column) {
  const outcome = ui.game.drop(ui.selected, column, ui.turn);
  if (outcome.error) return showError(ui, outcome);
  ui.reset();
  ui.redraw('drop-' + column);
}

export function truckScene(parent, ui, loading) {
  const { t, game } = ui;
  const { truck, removed } = game.state;
  const box = div(parent, 'mv-land');
  const truckBody = div(box, 'mv-truck');
  const bed = div(truckBody, 'mv-bed');
  bed.setAttribute('aria-label', t('truck'));
  const frame = div(bed, 'mv-slats');
  frame.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < WIDTH * HEIGHT; i++) div(frame, 'mv-slat');
  for (const [index, parcel] of truck.stack.entries()) {
    const { id, x, y, w, h } = parcel;
    if (removed?.has(id)) continue;
    const title = summary(ui, id) + ' / ' + Math.ceil(truck.loads[index]) + ' / ' + parcel.limit;
    let tile;
    if (loading) tile = div(bed, 'mv-parcel');
    else {
      tile = button(bed, '', 'lift-' + id, () => select(ui, id, 'lift-' + id), 'mv-parcel');
      tile.disabled = !accessible(truck, removed, id);
      tile.setAttribute('aria-pressed', String(ui.selected === id));
    }
    tile.setAttribute('aria-label', title);
    tile.title = title;
    paint(tile, id);
    tile.style.gridColumn = (x + 1) + ' / span ' + w;
    tile.style.gridRow = (HEIGHT - y - h + 1) + ' / span ' + h;
    make(tile, 'strong', LETTERS[id]);
    if (w > 1 && loading) make(tile, 'small', Math.ceil(truck.loads[index]) + '/' + parcel.limit);
  }
  const cab = div(truckBody, 'mv-cab');
  div(cab, 'mv-glass');
  div(cab, 'mv-lamp');
  div(truckBody, 'mv-wheel mv-rear');
  div(truckBody, 'mv-wheel mv-front');
  if (!loading) return;
  const strip = div(parent, 'mv-columns');
  const parcel = game.state.plan.boxes[ui.selected];
  const span = parcel ? dimensions(parcel, ui.turn)[0] : 0;
  function clear() { for (const node of frame.children) node.className = 'mv-slat'; }
  function preview(x) {
    clear();
    const plan = game.state.plan;
    const p = pack(plan, truck, ui.selected, x, ui.turn).placed;
    if (!p) return;
    for (let r = p.y; r < p.y + p.h; r++) {
      for (let c = x; c < x + span; c++) {
        frame.children[(HEIGHT - 1 - r) * WIDTH + c].classList.add('mv-ghost');
      }
    }
  }
  for (let x = 0; x < WIDTH; x++) {
    const key = 'drop-' + x;
    const b = button(strip, '↓ ' + (x + 1), key, () => drop(ui, x));
    b.setAttribute('aria-label', t('column') + ' ' + (x + 1));
    b.disabled = !parcel || x + span > WIDTH;
    for (const event of ['focus', 'pointerenter']) b.addEventListener(event, () => preview(x));
    for (const event of ['blur', 'pointerleave']) b.addEventListener(event, clear);
    if (ui.advice?.move[1] === x) b.classList.add('mv-primary');
  }
  arrows(strip, WIDTH);
  if (ui.advice?.move) preview(ui.advice.move[1]);
}

function balance(parent, ui) {
  const { plan, truck } = ui.game.state;
  const label = ui.t(truck.moment < 0 ? 'leftHeavy' : truck.moment > 0 ? 'rightHeavy' : 'even');
  const box = div(parent, 'mv-meter');
  const line = div(box, 'mv-line');
  const max = Math.max(1, truck.mass * 5);
  const zone = div(line, 'mv-zone');
  zone.style.width = Math.min(100, plan.maxMoment / max * 100) + '%';
  const marker = div(line, 'mv-marker');
  marker.style.left = (50 + truck.moment / max * 50) + '%';
  make(box, 'strong', ui.t('imbalance') + ' ' + Math.abs(truck.moment) + ' / ' + plan.maxMoment);
  if (truck.mass) make(box, 'span', label);
}

function advice(parent, ui) {
  const hint = ui.advice;
  if (!hint) return;
  const { game, t } = ui;
  const box = div(parent, 'mv-advice');
  const [id, x, turn] = hint.move;
  if (hint.keep < game.state.truck.stack.length) {
    note(box, t(hint.limited ? 'limited' : 'fork') + ' ' + hint.keep);
    button(box, t('rewind'), 'fork', () => {
      game.rewind(hint.keep);
      ui.reset();
      ui.redraw('hint');
    });
  } else {
    make(box, 'strong', item(ui, id) + ' → ' + t('column') + ' ' + (x + 1) + (turn ? ' ↻' : ''));
    button(box, t('apply'), 'apply', () => drop(ui, x), 'mv-primary');
  }
  button(box, t('cancel'), 'dismiss', () => { ui.advice = null; ui.redraw('hint'); });
}

export function loadingView(parent, ui) {
  const { t, game } = ui;
  const { plan, truck, data, shift } = game.state;
  if (!truck.stack.length && !shift) {
    button(parent, t('startShift'), 'start-shift', () => {
      game.startShift();
      ui.reset();
      ui.redraw();
    }, 'mv-wide');
  }
  if (shift) note(parent, t('allDown') + ' ' + t('ticks') + ' ' + shift.pos.tick + ' / ' + t('trips') + ' ' + shift.pos.trips);
  const panes = div(parent, 'mv-panes');
  const left = div(panes, 'mv-left');
  heading(left, t('truck'), truck.stack.length + ' / 10');
  truckScene(left, ui, true);
  balance(left, ui);
  const error = ready(plan, truck);
  const controls = tools(left, ui);
  if (error) {
    button(controls, t('hint'), 'hint', () => {
      const hint = loadAdvice(plan, data.load);
      if (!hint) return;
      ui.advice = hint;
      if (hint.keep === data.load.length) {
        ui.selected = hint.move[0];
        ui.turn = hint.move[2];
      }
      ui.redraw(hint.keep === data.load.length ? 'apply' : 'fork');
    });
    if (error === 'tilt') note(left, t(error));
    advice(left, ui);
  } else {
    button(left, t('depart') + ' →', 'depart', () => {
      game.depart();
      ui.reset();
      ui.redraw();
    }, 'mv-primary mv-wide');
  }

  const right = div(panes, 'mv-right');
  heading(right, t('shelf'), 10 - truck.stack.length);
  const id = ui.selected;
  if (plan.boxes[id]) {
    const panel = div(right, 'mv-choice');
    const [w, h] = dimensions(plan.boxes[id], ui.turn);
    make(panel, 'strong', summary(ui, id));
    const actions = row(panel);
    make(actions, 'span', w + ' × ' + h);
    rotate(actions, ui, plan.boxes[id].rotate);
  }
  const shelf = div(right, 'mv-shelf');
  for (const [i, box] of plan.boxes.entries()) {
    if (truck.stack.some(b => b.id === i)) continue;
    const b = paint(button(shelf, '', 'box-' + i, () => select(ui, i, 'box-' + i)), i);
    b.setAttribute('aria-pressed', String(i === id));
    make(b, 'strong', item(ui, i));
    make(b, 'small', box.w + '×' + box.h + ' / ' + t('weight') + ' ' + box.mass);
  }
  if (error) note(right, t('dropHelp'));
  instructions(right, ui, ['weightHelp', 'balanceHelp']);
}
