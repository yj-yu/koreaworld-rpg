import { sendCard, receiveCard } from './transfer-view.js';
import { debrief } from './debrief-view.js';
import { reconstruct } from './reconstruction-view.js';
import { files } from './cases.js';
import { neighbourhood } from './cast.js';
import { openCase } from './investigation.js';
import { put, action, block, choice, print, labels, stat, detail } from './paper.js';
import { casebook, replay, evidence, notes, report } from './pages.js';
import { trailView } from './trail-view.js';
import { style } from './style.js';

const pages = { replay, evidence, notes, reconstruct, report };
const sessions = new WeakMap();

// A session is local to the active game. Keep at most one round per
// case and difficulty. Unloaded games can release their entire casebook.
export function notebook() {
  const games = new Map();
  return {
    size: 3,
    get(file) { return games.get(file.id + this.size); },
    play(file, scene, again = false) {
      const prior = this.get(file);
      if (prior && !(again && prior.state.solved)) return prior;
      const round = prior ? prior.state.round + 1 : 0;
      const game = openCase(file, scene, this.size, round);
      games.set(file.id + this.size, game);
      return game;
    },
  };
}

export function showNotebook(game = globalThis.__game) {
  const active = document.getElementById('rw-book');
  if (active) return active;
  if (!game) return;
  if (!sessions.has(game)) sessions.set(game, notebook());
  const folder = sessions.get(game);
  const lang = print(!!globalThis.__i18n?.on);
  const { word, tr } = lang;
  const dialog = put(document.body, 'dialog', '', 'rw');
  dialog.id = 'rw-book';
  dialog.translate = false;
  dialog.setAttribute('aria-label', word('title'));
  put(dialog, 'style', style);
  const bar = block(dialog, 'rw-bar');
  const name = put(bar, 'strong', word('title'));
  const close = action(bar, '×', () => dialog.close(), 'rw-close');
  close.setAttribute('aria-label', word('close'));
  const sheet = block(dialog, 'rw-sheet');
  sheet.tabIndex = -1;
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  for (const event of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) {
    dialog.addEventListener(event, e => e.stopPropagation());
  }

  let page = null;
  const ui = {
    ...lang, files, folder, render, open,
    resumeGuest() { activate(folder.guest); },
    go(next) {
      page = next;
      render();
    },
    setFollow(i) {
      ui.follow = i;
      render();
    },
    changeHour(hour, key) {
      if (ui.game.seek(hour)) render(key);
    },
    advise() {
      const lead = ui.game.lead();
      if (lead) {
        ui.follow = null;
        ui.suggestion = lead;
        ui.changeHour(lead.slot, 'hear-' + lead.person);
      }
    },
  };
  function open(file, again = false) {
    activate(folder.play(file, neighbourhood(game), again));
  }
  function activate(next) {
    ui.game = next;
    ui.s = ui.game.state;
    ui.label = labels(ui.s, lang);
    ui.suggestion = null;
    ui.follow = null;
    ui.pair = {};
    ui.go(ui.s.solved ? 'report' : 'replay');
  }
  function header() {
    const { s, label } = ui;
    const back = action(sheet, '← ' + word('back'), () => {
      page = null;
      render(s.scene.imported ? 'guest' : s.file.id);
    }, 'rw-back');
    back.dataset.key = 'back';
    const area = s.scene.area ? globalThis.__i18n?.place?.(s.scene.area) || s.scene.area : word('area');
    put(sheet, 'small', s.scene.imported ? word('guest') : s.scene.day + '   /   ' + area);
    put(sheet, 'h2', tr(s.file.title));
    const card = block(sheet, 'rw-card');
    put(card, 'strong', word('scene') + '   ' + label.hour(s.slot));
    put(card, 'p', tr(s.file.incident));
    if (s.solved) return;
    const stats = block(sheet, 'rw-row rw-count');
    stats.setAttribute('aria-live', 'polite');
    stat(stats, word('found'), s.found.size + ' / ' + s.clues.length);
    stat(stats, word('histories'), ui.game.histories());
    stat(stats, word('choices'), ui.game.options().length);
    const tabs = block(sheet, 'rw-row rw-tabs');
    for (const key of Object.keys(pages)) {
      choice(tabs, word(key), key === page, () => ui.go(key)).dataset.key = key;
    }
  }
  function render(key) {
    const top = sheet.scrollTop;
    sheet.replaceChildren();
    name.textContent = word('title');
    if (page) {
      if (page === 'debrief') debrief(sheet, ui);
      else if (page === 'route') trailView(sheet, ui);
      else {
        header();
        pages[page](sheet, ui);
        sendCard(sheet, ui);
      }
    } else {
      casebook(sheet, ui);
      receiveCard(sheet, ui);
      detail(sheet, word('how'), [word('rules'), word('rule2'), word('rule3')]);
    }
    if (!dialog.open) return;
    const target = key && [...sheet.querySelectorAll('[data-key]')]
      .find(node => !node.disabled && node.dataset.key === key);
    if (page === 'route') {
      sheet.scrollTop = 0;
      sheet.querySelector('.rw-map').focus({ preventScroll: true });
      return;
    }
    sheet.scrollTop = key ? top : 0;
    (target || sheet).focus({ preventScroll: true });
    if (target) target.scrollIntoView({ block: 'nearest' });
  }

  try {
    render();
    dialog.showModal();
    sheet.focus({ preventScroll: true });
    return dialog;
  } catch (err) {
    dialog.remove();
    throw err;
  }
}
