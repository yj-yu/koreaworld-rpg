import { classes, lessons } from './lessons.js';
import { choice } from './day.js';
import { signals } from './night-panel.js';
import { riverPanel } from './rescue-panel.js';
import { caseNotes } from './search-panel.js';

export function courseBook(host, book, begin, back, ui) {
  const { t, tr, append, button, section } = ui;
  let mode = 'schoolEvery';
  function show() {
    host.replaceChildren();
    const top = section(host, 'row');
    button(top, '← ' + t('back'), 'school-directory', back);
    append(top, 'strong', t('schoolClear') + ' ' + book.count + ' / ' + lessons.length);
    append(host, 'p', book.count === lessons.length ? t('schoolAll') : t('schoolAbout'));
    const progress = append(host, 'progress');
    progress.value = book.count;
    progress.max = lessons.length;
    progress.setAttribute('aria-label', t('schoolClear'));
    append(host, 'p', t('schoolOwn') + ' ' + book.unaided + ' / ' + lessons.length);
    const controls = section(host, 'row');
    const current = book.list(mode);
    for (const key of ['schoolEvery', 'schoolPending', 'schoolReview']) {
      const items = book.list(key);
      const b = button(controls, t(key) + ' ' + items.length, key, () => {
        mode = key;
        show();
      });
      b.setAttribute('aria-pressed', String(mode === key));
      b.disabled = items.length === 0;
    }
    for (const group of classes) {
      const cards = group.lessons.filter(l => current.includes(l));
      if (!cards.length) continue;
      append(host, 'h3', t(group.id));
      const row = section(host, 'lesson-list');
      for (const item of cards) {
        const record = book.result(item);
        const card = button(row, '', 'lesson-' + item.id, () => begin(item));
        const number = String(lessons.indexOf(item) + 1).padStart(2, '0');
        append(card, 'small', number + ' / ' + tr(item.block.title));
        append(card, 'strong', t(item.id + 'Title'));
        append(card, 'span', t('schoolTurns') + ' ' + item.budget);
        if (record) {
          card.dataset.passed = record.unaided ? 'solo' : 'guided';
          append(card, 'small', '✓ ' + t(record.unaided ? 'schoolOwn' : 'schoolGuided'));
          append(card, 'small', t('schoolBest') + ' ' + record.best);
        }
      }
    }
    append(host, 'p', t('schoolPrivate'));
  }
  return () => {
    if (!book.list(mode).length) mode = 'schoolEvery';
    show();
  };
}

export function teach(game, book, ui) {
  const { block, lesson, state, over, used, complete, tip } = game;
  const { t, label, tr, append, button, section, actionbar, story, assist, right, choose, refresh, begin, full } = ui;
  const place = id => {
    const p = block.byId.get(id);
    return (block.pads.indexOf(p) + 1) + ' ' + label(p);
  };
  const name = key => block.byId.has(key) ? place(key) : t(key);
  function change(fn) {
    fn();
    refresh();
  }

  const goal = section(right, 'lesson-goal');
  append(goal, 'strong', t('schoolGoal') + ' / ' + t('schoolTurns') + ' ' + used + ' / ' + lesson.budget);
  append(goal, 'p', t(lesson.id + 'Goal'));
  if (!over) {
    if (!used) story.textContent = t(lesson.id + 'Goal');
    for (const key of lesson.actions) {
      const b = button(actionbar, t(key), 'learn-' + key, () => choose(key));
      const reason = choice(block, state, key).error;
      if (reason) {
        b.title = t(reason);
        b.className = 'ac-attempt';
      } else if (key !== 'watch' && key !== 'rest') b.className = 'ac-primary';
    }
    button(actionbar, t('schoolHint'), 'learn-hint', () => change(game.hint));
    if (tip?.back) append(assist, 'strong', t('schoolNoWay'));
    else if (tip) {
      append(assist, 'strong', t('next') + ' / ' + name(tip.key));
      button(assist, t('schoolApply'), 'learn-apply', () => choose(tip.key)).className = 'ac-primary';
    }
  } else if (complete) {
    story.textContent = t('schoolFinish') + ' / ' + t(game.guided ? 'schoolGuided' : 'schoolOwn');
    append(goal, 'strong', t('schoolNote'));
    append(goal, 'p', t(lesson.id + 'Note'));
    const next = book.next(lesson);
    if (next) button(actionbar, t('schoolNext'), 'learn-next', () => begin(next)).className = 'ac-primary';
    else append(goal, 'strong', t('schoolAll'));
    button(actionbar, t('schoolPlay'), 'learn-full', () => full(block));
    if (game.guided) append(goal, 'small', t('schoolNewRun'));
  } else {
    story.textContent = t('schoolFailed');
    if (game.last) append(goal, 'p', t(game.last.event));
  }

  const history = section(actionbar, 'row');
  button(history, t('undo'), 'learn-undo', () => change(game.back)).disabled = !used;
  button(history, t('redo'), 'learn-redo', () => change(game.forward)).disabled = !game.canForward;
  button(history, t(complete && game.guided ? 'schoolRetry' : 'schoolAgain'), 'learn-reset',
    () => change(game.restart)).disabled = !used && !game.canForward && !tip;

  if (!over) {
    append(right, 'h3', t('schoolMove'));
    const list = section(right, 'choices');
    for (const pad of block.pads) {
      const movement = choice(block, state, pad.id);
      if (movement.error) continue;
      const b = button(list, place(pad.id) + ' / −' + movement.path.cost, 'learn-go-' + pad.id, () => choose(pad.id));
      if (tip?.key === pad.id) b.dataset.state = 'suggest';
    }
  }
  const clues = section(right, 'goals');
  if (block.kitten) signals(clues, block, state, t, label, append);
  else if (block.flood) riverPanel(block, state, clues, t, append, label);
  else if (block.search) caseNotes(block, state, clues, t, append, label);
  else {
    for (const p of block.pads.filter(p => p.heat)) append(clues, 'div', place(p.id) + ' / ' +
      t('sun') + ' ' + (p.heat[0] + 1) + '-' + (p.heat[1] + 1));
    append(clues, 'div', t('person') + ' / ' + place(block.guest.at));
  }
  if (used) {
    const log = append(right, 'details');
    append(log, 'summary', t('schoolSteps'));
    const steps = append(log, 'ol');
    for (const { key, next, event, scent } of game.steps) {
      append(steps, 'li', name(key) + ' / ' + (scent ? tr(scent) : t(event)) + ' / ' + t('energy') + ' ' + next.energy);
    }
  }
  append(right, 'small', t('schoolExplain'));
}
