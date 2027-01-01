import { lit, smallStep } from './escort.js';
import { choice, raining } from './day.js';

export function destinations(block, state, pad, t) {
  const parts = [];
  if (pad.id === block.basket) parts.push(t('basket'));
  if (pad.id === state.kitten) parts.push(t('kitten'));
  else if (smallStep(block, state.kitten, pad.id, raining(block, state.turn)).path) parts.push(t('reachable'));
  if (pad.lamp) parts.push(t(lit(pad, state.turn + 1) ? 'lit' : 'unlit'));
  return parts;
}

export function signals(task, block, state, t, label, append) {
  const numbered = pad => (block.pads.indexOf(pad) + 1) + ' ' + label(pad);
  append(task, 'div', '★ ' + t('basket') + ' / ' + numbered(block.byId.get(block.basket)));
  append(task, 'div', '◎ ' + t('kitten') + ' / ' + numbered(block.byId.get(state.kitten)));
  if (state.result) return;
  const call = choice(block, state, 'beckon');
  append(task, 'strong', t(call.error ?? 'followHere'));
  const table = append(task, 'table', '', 'ac-lamps');
  append(table, 'caption', t('lamps'));
  const head = append(append(table, 'thead'), 'tr');
  append(head, 'th', t('turn'));
  const horizon = Math.min(5, block.turns - state.turn);
  for (let n = 1; n <= horizon; n++) {
    const th = append(head, 'th', String(state.turn + n));
    th.scope = 'col';
  }
  const body = append(table, 'tbody');
  for (const pad of block.pads.filter(p => p.lamp)) {
    const row = append(body, 'tr');
    append(row, 'th', numbered(pad)).scope = 'row';
    for (let n = 1; n <= horizon; n++) {
      const on = lit(pad, state.turn + n);
      const cell = append(row, 'td', on ? '●' : '○');
      cell.title = t(on ? 'onLamp' : 'offLamp');
      cell.setAttribute('aria-label', cell.title);
      cell.dataset.light = String(on);
    }
  }
}
