import { neighbours } from './stories.js';
import { readMoves, inspect, levelIds } from './record.js';
import { moveSession } from './session.js';
import { accessible } from './truck.js';
import { language, make, div, row, button, note } from './paper.js';
import { ladderView } from './ladder-view.js';
import { loadingView } from './truck-view.js';
import { roomView } from './room-view.js';
import { styles } from './style.js';

const sessions = new WeakMap();

// Fall back to a per-session notebook if the storage quota is exhausted.
// If a backup is applied while the panel is closed, reopen its new records.
export function addressBook(city) {
  const raw = city.core.saved.movingHomes;
  const existing = sessions.get(city);
  if (existing?.matches(raw)) return existing;
  // SWJ1 applies an import in place. Its top-level object can be unchanged
  // while individual households have been removed or replaced.
  let original = raw;
  let snapshot = { ...raw };
  const clean = raw === undefined ? {} : readMoves(raw);
  const active = new Map();
  const book = {
    matches(value) {
      return value === original && Object.keys(value ?? {}).length === Object.keys(snapshot).length &&
        Object.keys(snapshot).every(key => snapshot[key] === value[key]);
    },
    records: clean ?? {},
    get(level) {
      if (active.has(level)) return active.get(level);
      const game = moveSession(level, book.records[levelIds[level]], (id, entry) => {
        book.records = { ...book.records, [id]: entry };
        // Never replace data from a newer or unreadable version.
        if (!clean || !book.matches(city.core.saved.movingHomes)) return false;
        if (!city.storeMovingHomes(book.records)) return false;
        original = city.core.saved.movingHomes;
        snapshot = { ...original };
        return true;
      });
      active.set(level, game);
      return game;
    },
  };
  sessions.set(city, book);
  return book;
}

function directory(parent, ui) {
  const { t, tr, book } = ui;
  const count = levelIds.filter(id => book.records[id]?.home).length;
  const header = div(parent, 'mv-welcome');
  make(header, 'small', t('settled') + '   ' + count + ' / ' + neighbours.length);
  make(header, 'h2', t('address'));
  note(header, t('choose'));
  const list = div(parent, 'mv-list');
  neighbours.forEach((person, level) => {
    const entry = book.records[person.id];
    const saved = entry?.home ? inspect(level, entry.home) : null;
    const card = div(list, 'mv-card');
    const main = button(card, '', 'visit-' + level, () => ui.open(level, false), 'mv-entry');
    make(main, 'small', String(level + 1).padStart(2, '0') + ' / ' + tr(person.name));
    make(main, 'strong', tr(person.title));
    make(main, 'span', tr(person.intro));
    const cta = entry?.current ? 'continueMove' : saved ? 'home' : 'new';
    make(main, 'b', t(cta) + ' →');
    if (saved) {
      button(card, '★'.repeat(saved.stars) + '  ' + t('record'), 'best-' + level, () => ui.open(level, true));
    }
  });
  note(parent, t('fiction'));
}

export function showMovingDay(city) {
  const active = document.getElementById('moving-day');
  if (active) return active;
  const book = addressBook(city);
  const lang = language(!!globalThis.__i18n?.on);
  const { t, tr } = lang;
  const dialog = make(document.body, 'dialog');
  dialog.id = 'moving-day';
  dialog.translate = false;
  dialog.setAttribute('aria-label', t('title'));
  make(dialog, 'style', styles);
  const top = div(dialog, 'mv-top');
  const label = make(top, 'strong', t('title'));
  const close = button(top, '×', 'close', () => dialog.close());
  close.setAttribute('aria-label', t('close'));
  const feed = make(dialog, 'p', '', 'mv-feed');
  feed.setAttribute('role', 'status');
  const page = div(dialog, 'mv-page');
  page.tabIndex = -1;
  const ui = {
    ...lang, book, redraw,
    say(text, warning = false) {
      feed.textContent = text;
      feed.classList.toggle('mv-error', warning);
    },
    async tour(state) {
      const token = page.firstChild;
      let module;
      try { module = await import('./visit/tour.js'); }
      catch {
        if (dialog.open && token === page.firstChild) ui.say(t('failed'), true);
        return;
      }
      if (!dialog.open || token !== page.firstChild || state !== current()) return;
      ui.tourView = module.tour;
      try { redraw(); }
      catch {
        ui.tourView = null;
        redraw('tour');
        ui.say(t('failed'), true);
      }
    },
    open(level, visiting) {
      ui.tourView = null;
      ui.level = level;
      ui.person = neighbours[level];
      ui.game = book.get(level);
      ui.visiting = visiting;
      ui.reset();
      redraw();
    },
    reset() {
      ui.basket = 0;
      ui.turn = false;
      ui.advice = null;
      const { stage, truck, removed } = current();
      if (stage === 'loading') {
        ui.selected = levelIdsForLoad(truck)[0] ?? null;
      } else if (stage === 'unloading') {
        ui.selected = truck.stack.find(b => accessible(truck, removed, b.id))?.id ?? null;
      } else ui.selected = null;
    },
  };

  function current() { return ui.visiting ? ui.game.home : ui.game.state; }
  function levelIdsForLoad(truck) {
    return ui.game.state.plan.boxes.map((_, id) => id).filter(id => !truck.stack.some(b => b.id === id));
  }

  function redraw(key) {
    const old = page.scrollTop;
    page.replaceChildren();
    ui.say('');
    if (!ui.game) {
      label.textContent = t('title');
      directory(page, ui);
    } else {
      const state = current();
      label.textContent = t('title') + ' / ' + tr(ui.person.name);
      const nav = row(page);
      button(nav, '← ' + t('back'), 'back', () => {
        ui.tourView = null;
        ui.game = null;
        redraw((ui.visiting ? 'best-' : 'visit-') + ui.level);
      });
      make(nav, 'strong', t(state.stage));
      if (state.stage === 'lifting') ladderView(page, ui);
      else if (state.stage === 'loading') loadingView(page, ui);
      else if (ui.tourView) ui.tourView(page, ui, state, () => {
        ui.tourView = null;
        redraw('tour');
      });
      else roomView(page, ui, state);
      note(page, tr(ui.person.intro));
      if (!ui.game.saved) ui.say(t('temporary'), true);
    }
    if (!dialog.open) return;
    const target = key && [...page.querySelectorAll('[data-move]')].find(
      el => !el.disabled && el.dataset.move === key);
    page.scrollTop = key ? old : 0;
    (target || page).focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }

  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  for (const type of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) {
    dialog.addEventListener(type, event => event.stopPropagation());
  }
  try {
    redraw();
    dialog.showModal();
    page.focus({ preventScroll: true });
    return dialog;
  } catch (error) {
    dialog.remove();
    throw error;
  }
}
