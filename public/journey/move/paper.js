import { words } from './words.js';
import { LETTERS } from './truck.js';

export function language(en) {
  const tr = value => en ? globalThis.__i18n?.tr?.(value) ?? value : value;
  return { tr, t: key => tr(words[key]) };
}

export function make(parent, tag, text = '', cls = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}

export const div = (parent, cls) => make(parent, 'div', '', cls);
export const row = parent => div(parent, 'mv-row');
export const note = (parent, text) => make(parent, 'p', text, 'mv-note');

export function button(parent, text, key, run, cls = '') {
  const b = make(parent, 'button', text, cls);
  b.type = 'button';
  b.dataset.move = key;
  b.addEventListener('click', run);
  return b;
}

export function item(ui, id) {
  return LETTERS[id] + '  ' + ui.tr(ui.person.items[id][0]);
}

export function paint(node, id) {
  node.dataset.ink = String(id % 5);
  return node;
}

export function heading(parent, title, count) {
  const h = make(parent, 'h3', title);
  if (count != null) make(h, 'small', count);
  return h;
}

export function tools(parent, ui) {
  const { game, t, redraw } = ui;
  const controls = row(parent);
  for (const [key, enabled] of [['undo', game.canUndo], ['redo', game.canRedo]]) {
    button(controls, t(key), key, () => {
      game[key]();
      ui.reset();
      redraw(key);
    }).disabled = !enabled;
  }
  return controls;
}

export function instructions(parent, ui, keys) {
  const panel = make(parent, 'details');
  make(panel, 'summary', ui.t('rules'));
  keys.forEach(key => note(panel, ui.t(key)));
}

export function showError(ui, result) {
  const name = result.blocked == null ? '' : '  /  ' + item(ui, result.blocked);
  ui.say(ui.t(result.error) + name, true);
}

export function rotate(parent, ui, allowed) {
  const { t } = ui;
  const b = button(parent, t(allowed ? ui.turn ? 'unturn' : 'turn' : 'cannotTurn'), 'turn', () => {
    ui.turn = !ui.turn;
    ui.advice = null;
    ui.redraw('turn');
  });
  b.disabled = !allowed;
  b.setAttribute('aria-pressed', String(allowed && ui.turn));
}

export function select(ui, id, key) {
  ui.selected = id;
  ui.advice = null;
  ui.turn = ui.game.state.data.delivery?.find(m => m[0] === id)?.[2] || false;
  ui.redraw(key);
}

// Move focus by cell without changing the selection. Buttons still work
// with ordinary Tab and Enter, or by tapping directly.
export function arrows(board, width) {
  board.addEventListener('keydown', event => {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width }[event.key];
    if (!offset || event.altKey || event.ctrlKey || event.metaKey) return;
    const entries = [...board.querySelectorAll('button')];
    const i = entries.indexOf(event.target);
    if (i < 0) return;
    event.preventDefault();
    const j = i + offset;
    if (Math.abs(offset) === 1 && Math.floor(i / width) !== Math.floor(j / width)) return;
    entries[j]?.focus();
  });
}
