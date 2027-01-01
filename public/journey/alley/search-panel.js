import { observations, suspects, stationAt } from './tracking.js';

export function searchProgress(block, state, t) {
  return t('possibilities') + ' ' + suspects(block, state.found).length;
}

export function cluePin(block, state, pad, parts, t) {
  const options = suspects(block, state.found);
  const index = stationAt(block, pad.id);
  const candidate = options.includes(pad.id);
  const known = candidate && options.length === 1;
  if (known) parts.push(t('identified'));
  if (index >= 0) {
    const done = state.found & (1 << index);
    parts.push((done ? '✓ ' : '') + t(block.search.stations[index].kind));
    if (!done && !known) return '🔎';
  }
  return known ? '★' : candidate ? '?' : '';
}

export function searchHere(block, state) {
  const options = suspects(block, state.found);
  if (options.length === 1 && state.at === options[0]) return 'reunite';
  const index = stationAt(block, state.at);
  if (index >= 0 && !(state.found & (1 << index))) return 'investigate';
  return null;
}

export function caseNotes(block, state, task, t, append, label) {
  const options = suspects(block, state.found);
  const place = id => {
    const p = block.byId.get(id);
    return (block.pads.indexOf(p) + 1) + ' ' + label(p);
  };
  append(task, 'strong', options.length === 1 ? t('identified') : t('clueNotes'));
  append(task, 'p', options.map(place).join(', '));
  for (const clue of observations(block, state.found)) {
    const row = append(task, 'div', '', 'ac-clue');
    append(row, 'b', place(clue.at) + ' / ' + t(clue.kind));
    if (clue.value !== undefined) {
      const reading = typeof clue.value === 'number' ? t('bellHops') + ' ' + clue.value : t(clue.value);
      append(row, 'div', '✓ ' + reading);
    } else {
      if (clue.window) {
        const [a, b] = clue.window;
        append(row, 'div', t('clueWindow') + ' ' + (a + 1) + '-' + (b + 1));
        if (state.turn > b) {
          append(row, 'small', t('wrongLight'));
          continue;
        }
      }
      append(row, 'small', t('maxLeft') + ' ' + clue.worst);
    }
  }
}
