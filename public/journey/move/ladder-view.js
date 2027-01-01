import { SHIFT, LAST, LEFT, RIGHT, WAIT, advance, cargo, gate } from './ladder.js';
import { ladderPlan } from './ladder-hints.js';
import { LETTERS } from './truck.js';
import { make, div, button, row, note, heading, item, tools, instructions, arrows } from './paper.js';
import { streetStyle } from './street-style.js';

const motions = [[LEFT, 'leftStop', '← '], [WAIT, 'idle', ''], [RIGHT, 'rightStop', '→ ']];

function description(ui, action) {
  const { site } = ui.game.state.shift;
  if (action <= 0) return ui.t(motions.find(([move]) => move === action)[1]);
  return cargo(site, action).map(w => item(ui, w.id)).join(' + ');
}

function play(ui, action, key) {
  const outcome = ui.game.lift(action);
  if (outcome.error) return ui.say(ui.t(outcome.error), true);
  ui.reset();
  const finished = outcome.state.shift.done;
  ui.redraw(finished ? undefined : key);
  if (ui.game.saved && !finished) ui.say('✓ ' + description(ui, action));
}

// Project the same heights as the collision check in ladder.js. Window
// centres are 100 units apart, the pivot sits at y=486, the awning at 386.
function rail(view, pos, win, error) {
  const x = (pos.spot + .5) * 100;
  const dx = (win.column - pos.spot) * 100;
  const dy = -win.height * 100;
  const line = div(view, 'mv-rail');
  line.style.left = x / 7 + '%';
  line.style.width = Math.hypot(dx, dy) / 7 + '%';
  line.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  if (error) line.classList.add('mv-blocked');
}

function windows(view, ui) {
  const { t, basket } = ui;
  const { site, pos } = ui.game.state.shift;
  const building = div(view, 'mv-wall');
  const railLayer = div(view, 'mv-rails');
  railLayer.setAttribute('aria-hidden', 'true');
  function preview(win) {
    railLayer.replaceChildren();
    for (const w of cargo(site, basket)) rail(railLayer, pos, w, false);
    if (win && !(win.bit & (basket | pos.mask))) rail(railLayer, pos, win, gate(site, pos, win));
  }

  for (const win of site.windows) {
    const reason = gate(site, pos, win);
    const empty = reason === 'down';
    const key = 'window-' + win.id;
    const b = button(building, '', key, () => {
      if (reason) {
        preview(win);
        ui.say(item(ui, win.id) + ' / ' + t(reason), true);
        return;
      }
      const selected = basket ^ win.bit;
      if (selected) {
        const check = advance(site, pos, selected);
        if (check.error) return ui.say(t(check.error), true);
      }
      ui.advice = null;
      ui.basket = selected;
      ui.redraw(key);
    }, 'mv-window');
    b.style.left = (win.column * 100 + 6) / 7 + '%';
    b.style.top = (486 - win.height * 100 - 65) / 5.6 + '%';
    b.dataset.gate = reason || 'open';
    b.setAttribute('aria-pressed', String(!!(basket & win.bit)));
    b.title = item(ui, win.id) + ' / ' + t(reason || 'availableNow') + ' / ' + t('weight') + ' ' + win.mass;
    const phases = [];
    make(b, 'strong', empty ? '✓' : LETTERS[win.id]);
    if (!empty) {
      make(b, 'span', String(win.mass));
      const cycle = div(b, 'mv-cycle');
      for (let phase = 0; phase < 4; phase++) {
        const mark = div(cycle, 'mv-light');
        if (win.open & (1 << phase)) {
          phases.push(phase + 1);
          mark.classList.add('mv-lit');
        }
        if (phase === pos.tick % 4) mark.classList.add('mv-now');
      }
    }
    b.setAttribute('aria-label', b.title + (empty ? '' : ' / ' + t('cycle') + ' ' + phases.join(', ')));
    for (const event of ['focus', 'pointerenter']) b.addEventListener(event, () => preview(win));
    for (const event of ['blur', 'pointerleave']) b.addEventListener(event, () => preview());
  }
  arrows(building, 5);
  preview();
  for (const x of site.awnings) {
    const canopy = div(view, 'mv-canopy');
    canopy.style.left = (x * 100 + 17) / 7 + '%';
  }
  const road = div(view, 'mv-road');
  for (let i = 0; i <= LAST; i++) {
    if (i === pos.spot) {
      const truck = div(road, 'mv-car');
      div(truck, 'mv-axle');
      div(truck, 'mv-booth');
    } else make(road, 'span', String(i + 1));
  }
}

function basketPanel(parent, ui) {
  const { t, basket } = ui;
  const { site, pos } = ui.game.state.shift;
  const boxes = cargo(site, basket);
  const weight = boxes.reduce((sum, w) => sum + w.mass, 0);
  heading(parent, t('basket'), t('weight') + ' ' + weight + ' / ' + site.limit);
  if (basket) {
    for (const box of boxes) {
      const b = button(parent, '× ' + item(ui, box.id) + ' / ' + box.mass, 'unpick-' + box.id, () => {
        ui.basket ^= box.bit;
        ui.advice = null;
        ui.redraw('window-' + box.id);
      }, 'mv-wide');
      b.title = t('cancel');
    }
  } else note(parent, t('selectLift'));
  button(parent, t('lower'), 'lower', () => play(ui, basket, 'leftStop'), 'mv-primary mv-wide')
    .disabled = !basket || pos.tick === SHIFT;
}

function hints(parent, ui) {
  const { game, t } = ui;
  const { site, pos } = game.state.shift;
  const bar = tools(parent, ui);
  const hint = button(bar, t('shiftHint'), 'lift-hint', () => {
    const path = ladderPlan(site, pos);
    if (!path) return ui.say(t('noTime'), true);
    ui.advice = { path };
    ui.basket = Math.max(0, path[0]);
    ui.redraw('lift-apply');
  });
  hint.disabled = pos.tick === SHIFT;
  if (!ui.advice) return;
  const { path } = ui.advice;
  const panel = div(parent, 'mv-advice');
  make(panel, 'strong', description(ui, path[0]));
  note(panel, t('turnsLeft') + ' ' + path.length);
  button(panel, t('apply'), 'lift-apply', () => play(ui, path[0], 'lift-hint'), 'mv-primary');
  button(panel, t('cancel'), 'lift-dismiss', () => {
    ui.reset();
    ui.redraw('lift-hint');
  });
}

export function ladderView(parent, ui) {
  const { t, game } = ui;
  const { site, pos } = game.state.shift;
  make(parent, 'style', streetStyle);
  const panes = div(parent, 'mv-panes');
  const left = div(panes, 'mv-left');
  const right = div(panes, 'mv-right');
  heading(left, t('goal') + ' ' + cargo(site, pos.mask).length + ' / 10', t('ticks') + ' ' + pos.tick + ' / ' + SHIFT);
  const view = div(left, 'mv-street');
  windows(view, ui);
  const stats = div(left, 'mv-legend');
  for (const [key, n] of [['stop', pos.spot + 1], ['reach', site.reach], ['cycle', (pos.tick % 4 + 1) + ' / 4']]) {
    make(stats, 'span', t(key) + ' ' + n);
  }
  const controls = row(left);
  for (const [move, key, symbol] of motions) {
    const b = button(controls, symbol + t(key), key, () => play(ui, move, key));
    b.disabled = !!advance(site, pos, move).error;
    if (ui.advice?.path[0] === move) b.classList.add('mv-primary');
  }
  if (pos.tick === SHIFT) note(left, t('endShift'));
  basketPanel(left, ui);
  hints(right, ui);
  note(right, t('phaseHelp'));
  if (site.awnings.length) note(right, t('awningHelp'));
  instructions(right, ui, ['selectLift', 'limitHelp']);
  if (pos.tick) {
    heading(right, t('history'), t('trips') + ' ' + pos.trips);
    const list = make(right, 'ol', '', 'mv-history');
    list.start = Math.max(1, pos.tick - 3);
    for (const action of game.state.data.lift.slice(-4)) make(list, 'li', description(ui, action));
  }
  for (const [key, retry] of [['freshShift', true], ['bypass', false]]) {
    button(right, t(key), key, () => {
      game.endShift(retry);
      ui.reset();
      ui.redraw();
    }, 'mv-wide').disabled = retry && !pos.tick;
  }
}
