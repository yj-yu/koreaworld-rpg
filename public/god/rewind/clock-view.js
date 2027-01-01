import { clocks } from './clocks.js';
import { action, block, choice, detail, heading, put } from './paper.js';

const sessions = new WeakMap();
const shift = value => value > 0 ? '+' + value : String(value);

// This exercise has its own scratch space, independent of the case notes.
export function syncClocks(sheet, ui, round = 0) {
  const { game, s, word, label } = ui;
  const puzzle = sessions.get(game) || clocks(s, round);
  if (!puzzle) return ui.go('report');
  sessions.set(game, puzzle);
  const state = puzzle.read();
  const format = (key, ...values) => word(key).replace(/\{(\d+)\}/g, (_, i) => values[i]);
  const title = index => format('clockName', index + 1);
  const window = label.hour(0) + ' ~ ' + label.hour(s.n - 1);
  sheet.replaceChildren();
  sheet.scrollTop = 0;
  sheet.focus({ preventScroll: true });
  const root = block(sheet, 'rw-clocks');
  action(root, '← ' + word('report'), () => ui.go('report')).dataset.key = 'leave-clocks';
  heading(root, word('clocks'), word('clockHelp'));
  detail(root, word('how'), [word('clockRules'), word('clockFiction')]);
  const panes = block(root, 'rw-clock-panes');
  const desk = block(panes, 'rw-desk');
  put(desk, 'strong', word('clockWindow') + '   ' + window);
  put(desk, 'small', word('clockBefore'));
  const readings = [];
  const controls = state.clocks.map((rows, index) => {
    const card = block(desk, 'rw-clock-source');
    put(card, 'strong', title(index));
    const picker = block(card, 'rw-row');
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', title(index));
    const keys = [-2, -1, 0, 1, 2].map((value, i) => {
      const button = choice(picker, shift(value), false, () => {
        if (puzzle.set(index, value)) update();
      });
      button.dataset.key = 'clock-' + index + '-' + i;
      button.setAttribute('aria-label', format('clockShift', shift(value)));
      return button;
    });
    for (const { a, slot } of rows) {
      const line = block(card, 'rw-reading');
      put(line, 'span', label.names[a]);
      put(line, 'span', label.hour(slot) + ' →');
      const corrected = put(line, 'strong');
      readings.push({ a, slot, index, corrected });
    }
    return { card, keys };
  });
  const side = block(panes, 'rw-desk');
  const tools = block(side, 'rw-row');
  const check = action(tools, word('clockCheck'), () => {
    if (puzzle.check()) update(true);
  }, 'rw-main');
  check.dataset.key = 'clock-check';
  const help = action(tools, word('recallHint'), () => {
    if (puzzle.hint()) update(true);
  });
  help.dataset.key = 'clock-hint';
  const reset = action(tools, word('clockReset'), () => {
    if (puzzle.reset()) update();
  });
  reset.dataset.key = 'clock-reset';
  const result = block(side, 'rw-clock-result rw-ruling');
  result.tabIndex = -1;
  result.setAttribute('role', 'status');
  const timeline = block(side, 'rw-clock-list');
  detail(side, word('evidence'), state.ids.map(id => '#' + (id + 1) + '   ' + label.clue(s.clues[id])));

  function update(focus = false) {
    const { corrections, feedback, attempts, assisted, done } = puzzle.read();
    controls.forEach(({ card, keys }, i) => {
      card.classList.toggle('rw-mark', !!feedback?.clocks.includes(i));
      keys.forEach((key, j) => {
        key.setAttribute('aria-pressed', String(corrections[i] === j - 2));
        key.disabled = done;
      });
    });
    check.disabled = help.disabled = done;
    reset.disabled = done || (!feedback && corrections.every(v => !v));
    // Show what the player proposed, even when two records land in
    // the same slot. Never fill a gap from the case's private timeline.
    const rows = Array.from({ length: s.n }, () => [[], []]);
    for (const { a, slot, index, corrected } of readings) {
      const time = slot + corrections[index];
      const row = rows[time];
      corrected.textContent = row ? label.hour(time) : word('clockOutside');
      corrected.classList.toggle('rw-tip', !row);
      if (row) row[Number(a >= s.n)].push(label.names[a]);
    }
    timeline.replaceChildren();
    heading(timeline, word('clockCompare'));
    rows.forEach((row, time) => {
      const line = block(timeline, 'rw-clock-pair');
      put(line, 'strong', label.hour(time), time === s.slot ? 'rw-incident' : '');
      for (const values of row) {
        put(line, 'span', values.join(' / ') || '?', values.length === 1 ? '' : 'rw-tip');
      }
    });
    result.replaceChildren();
    result.dataset.kind = feedback?.kind || '';
    delete result.dataset.clock;
    delete result.dataset.correction;
    if (!feedback) return;
    const note = block(result, 'rw-proof');
    if (done) {
      put(note, 'strong', word('clockDone'));
      put(note, 'p', word('attempts') + '   ' + attempts + (assisted ? ' / ' + word('assisted') : ''));
      action(note, word('clockRetry'), () => {
        sessions.delete(game);
        syncClocks(sheet, ui, state.round + 1);
      }, 'rw-jump rw-main').dataset.key = 'clock-retry';
    } else {
      const { a, b, slot, kind, clue, correction } = feedback;
      const [index] = feedback.clocks;
      if (kind === 'range') {
        put(note, 'p', format('clockRange', label.names[a]) + '   ' + window);
      } else if (kind === 'duplicate') {
        put(note, 'p', format('clockDuplicate', label.names[a], label.names[b], label.hour(slot)));
      } else if (kind === 'testimony') {
        put(note, 'strong', word('clockTestimony') + ' #' + (clue + 1));
        put(note, 'p', label.clue(s.clues[clue]));
      } else if (kind === 'hint') {
        result.dataset.clock = index;
        result.dataset.correction = correction;
        put(note, 'p', format('clockHint', title(index), shift(correction)));
      }
      const jump = block(note, 'rw-row');
      for (const i of feedback.clocks) {
        action(jump, '↑ ' + title(i), () => {
          controls[i].keys[corrections[i] + 2].focus({ preventScroll: true });
          controls[i].card.scrollIntoView({ block: 'nearest' });
        }).dataset.key = 'clock-jump-' + i;
      }
    }
    if (focus) {
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest' });
    }
  }
  update();
}
