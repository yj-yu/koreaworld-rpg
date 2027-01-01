import { el, group, announce, selected } from '../../elements.js';
import { board } from './boards.js';
import { compass, arrows } from './cube.js';
import { capacity, complete, preview, stamped } from './game.js';
import { shortest } from './solver.js';
import { album, bestResult, current, parFor, restore, score, update } from './album.js';
import { icons, words, modes } from './words.js';
import { control, tabs, paper, checklist, pad, souvenir } from './view.js';

const keys = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W' };

function instructions(sheet, state, page, t) {
  if (state.ink === sheet.all) return sheet.level === 0 && !sheet.mode ? t.third : t.return;
  if (!sheet.level && !sheet.mode) {
    const past = page.path.slice(0, page.cursor);
    if (!past) return t.first;
    if (past === 'N') return t.second;
  }
  return sheet.ordered ? t.ordered : t.objective;
}

function review(sheet, book, pars, ctx) {
  const { name, t } = ctx;
  const cards = book.books.map(({ best }, mode) => {
    if (!best) return group('st-card st-locked', el('b', '', name(modes[mode])), el('span', '', t.locked));
    return souvenir(board(sheet.level, mode), score(pars[mode], best.length), ctx);
  });
  return group('st-review', el('p', 'st-copy', t.fictional), group('st-cards', ...cards));
}

export function mount({ root, level, english, save, data, finish, exit }) {
  const name = pair => pair[english ? 1 : 0];
  const t = Object.fromEntries(Object.entries(words).map(([id, pair]) => [id, name(pair)]));
  let book = restore(level, data);
  const sheets = modes.map((_, i) => board(level, i));
  const pars = sheets.map(parFor);
  let sheet = sheets[book?.mode || 0];
  let state = current(sheet, book || album(level));
  let path = '', notice = '';
  let active = true, failed = false, help = false, ask = false, gallery = false;
  const wrap = el('section', 'md-stamps');
  const live = announce(el('p', 'st-live'));
  const body = group('st-body');
  wrap.append(body, live);
  root.replaceChildren(wrap);

  function persist(next) {
    book = next;
    sheet = sheets[book.mode];
    state = current(sheet, book);
    ask = false;
    notice = path = '';
    try {
      failed = save(book) === false;
    } catch {
      failed = true;
    }
  }

  function roll(cmd) {
    const page = book.books[book.mode];
    if (page.cursor >= capacity) {
      notice = t.limit;
      return;
    }
    const move = preview(sheet, state, cmd);
    if (!move.next) {
      notice = t[move.blocked];
      return;
    }
    const remaining = path[0] === cmd ? path.slice(1) : '';
    persist(update(sheet, book, cmd));
    path = remaining;
    if (move.event !== 'roll' && move.event !== 'done') {
      notice = name(icons[move.mark]) + ' / ' + t[move.event];
    }
  }

  function command(key) {
    if (key === 'exit') {
      active = false;
      exit();
      return;
    }
    if (key === 'finish' && complete(sheet, state)) {
      active = false;
      finish(bestResult(book));
      return;
    }
    if (key === 'create') persist(album(level));
    else if (key === 'help') help = !help;
    else if (key === 'gallery') gallery = !gallery;
    else if (key === 'ask') ask = true;
    else if (key === 'cancel') ask = false;
    else if (key.startsWith('mode')) {
      const mode = Number(key.slice(4));
      if (mode !== book.mode) persist({ ...book, mode });
    } else if (key === 'restart' || key === 'undo' || key === 'redo') {
      persist(update(sheet, book, key));
    } else if (key === 'hint') {
      path = shortest(sheet, state) || '';
      notice = '';
    } else if (key === 'step' && path) roll(path[0]);
    else if (key.startsWith('tile')) roll(key.slice(4));
    else if (key.length === 1 && compass.includes(key)) roll(key);
    paint(key);
  }

  function play(ctx, page) {
    const forecast = Array.from(path.slice(0, 6), cmd => arrows[compass.indexOf(cmd)]).join(' ');
    const steps = path && t.left + ' ' + path.length + ' / ' + forecast;
    const capped = page.cursor >= capacity;
    const tip = capped || page.cursor + path.length > capacity ? t.limit :
      notice || instructions(sheet, state, page, t);
    const status = group('st-status',
      el('p', '', tip), steps && el('strong', '', steps));
    const stats = group('st-line',
      el('strong', '', t.rolls + ' ' + page.cursor + ' / ' + t.par + ' ' + pars[sheet.mode]),
      page.best && el('span', '', t.best + ' ' + page.best.length));
    const guide = group('st-controls',
      pad(sheet, state, ctx),
      status,
      group('st-row', control('hint', t.hint, capped), control('step', t.step, !path || capped, 'st-primary')));
    const count = sheet.targets.filter((_, index) => stamped(state, index)).length;
    const label = t.target + ' ' + count + '/' + sheet.targets.length;
    const checklistRow = group('st-line', el('b', '', label), checklist(sheet, state, ctx));
    live.textContent = [tip, steps, label, t.rolls, page.cursor].join(' ');
    return group('st-layout',
      group('st-playing', stats, paper(sheet, state, ctx), checklistRow), guide);
  }

  function success(ctx, page) {
    const result = score(pars[sheet.mode], page.cursor);
    const best = score(pars[sheet.mode], page.best.length);
    live.textContent = t.earned + ' ' + t.score + ' ' + result.score;
    return group('st-success',
      souvenir(sheet, result, ctx),
      group('st-message',
        el('h3', '', t.earned),
        el('p', '', name(sheet.caption)),
        el('span', 'st-copy', t.best + ' ' + best.score + ' / ' + t.rolls + ' ' + best.moves),
        control('finish', t.finish, false, 'st-primary')));
  }

  function paint(focus) {
    const ctx = { t, name, path };
    const nodes = [group('st-line', el('h3', '', name(sheet.title)), control('exit', t.exit))];
    if (!book || ask) {
      nodes.push(el('p', '', book ? t.confirm : t.damaged),
        group('st-row', book ? control('restart', t.restart) : control('create', t.create),
          book && control('cancel', t.cancel)));
    } else {
      const page = book.books[book.mode];
      const collected = book.books.filter(item => item.best).length;
      nodes.push(tabs(book.mode, book, name));
      if (help) nodes.push(group('st-rules',
        ...[t.tip, t.mismatch, t.rotate, t.ordered, t.save, t.scoring].map(text => el('p', '', text))));
      if (gallery) nodes.push(review(sheet, book, pars, ctx));
      if (complete(sheet, state)) nodes.push(success(ctx, page));
      else nodes.push(el('p', 'st-copy', t.intro), play(ctx, page));
      nodes.push(group('st-row', control('undo', t.undo, !page.cursor),
        control('redo', t.redo, page.cursor === page.path.length), control('ask', t.restart, !page.path)),
        group('st-row', selected(control('help', t.how), help),
          selected(control('gallery', t.album + ' ' + collected + '/3'), gallery)));
    }
    if (failed) nodes.push(el('p', 'st-alert', t.failed));
    body.replaceChildren(...nodes);
    if (!focus) return;
    const buttons = [...body.querySelectorAll('button:not(:disabled)')];
    const find = id => buttons.find(button => button.dataset.stamp === id);
    const node = find('cancel') || find('finish') || find(focus) || find('step') ||
      find('mode' + sheet.mode) || find('exit');
    node?.focus({ preventScroll: true });
  }

  function click(event) {
    const button = event.target.closest('button[data-stamp]');
    if (active && button && body.contains(button) && !button.disabled) command(button.dataset.stamp);
  }

  function keydown(event) {
    if (!active || ask || !book || complete(sheet, state) || event.altKey || event.metaKey || event.ctrlKey) return;
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) command(keys[event.key]);
  }

  wrap.addEventListener('click', click);
  wrap.addEventListener('keydown', keydown);
  paint();
  return () => {
    active = false;
    wrap.removeEventListener('click', click);
    wrap.removeEventListener('keydown', keydown);
    wrap.remove();
  };
}
