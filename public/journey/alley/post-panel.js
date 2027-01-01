import { lightAt, mailIndex } from './lamplight.js';

export function mailProgress(block, state, t) {
  const n = block.post.letters.filter((_, i) => state.found & (1 << i)).length;
  return t('mailBag') + ' ' + n + '/' + block.post.letters.length +
    ' / ' + t('mailSeen') + ' ' + state.exposure + '/' + block.post.limit;
}

export function mailPin(block, state, pad, parts, t) {
  const i = mailIndex(block, pad.id);
  let mark = '';
  if (pad.id === block.guest.at) {
    mark = '▣';
    parts.push(t('mailSlot'));
  } else if (i >= 0) {
    mark = state.found & (1 << i) ? '✓' : '✉';
    parts.push(mark + ' ' + t('mailBag'));
  }
  if (state.result) return mark;
  const hit = lightAt(block, pad.id, state.turn + 1);
  if (hit === 'shadow') parts.push(t('mailShade'));
  if (hit === 'lit') {
    parts.push('! ' + t('mailLight'));
    return mark;
  }
  return mark;
}

export function mailPanel(block, state, task, { append, t, tr, label }) {
  const place = id => {
    const p = block.byId.get(id);
    return (1 + block.pads.indexOf(p)) + ' ' + label(p);
  };
  append(task, 'p', t('mailHow'));
  block.post.letters.forEach(({ at, text }, i) => {
    const collected = state.found & (1 << i);
    append(task, 'div', (collected ? '✓ ' : '✉ ') + place(at));
    if (collected) append(task, 'small', tr(text));
  });
  append(task, 'p', t('mailSlot') + ' / ' + place(block.guest.at));
  if (state.result) return;
  append(task, 'strong', t('mailForecast'));
  append(task, 'div', t('mailLegend'));
  const marks = { shadow: '◐', lit: '!', outside: '○' };
  const table = append(task, 'table');
  const heading = append(table, 'tr');
  append(heading, 'th', t('turn'));
  const end = Math.min(state.turn + 3, block.turns);
  for (let i = state.turn + 1; i <= end; i++) append(heading, 'th', String(i));
  for (const p of block.pads) {
    const row = append(table, 'tr');
    append(row, 'th', (p.id === state.at ? '▶ ' : '') + place(p.id));
    for (let i = state.turn + 1; i <= end; i++) {
      const hit = lightAt(block, p.id, i);
      const cell = append(row, 'td', marks[hit]);
      cell.style.textAlign = 'center';
      if (hit === 'lit') {
        cell.style.background = '#ffdd96';
        cell.style.color = '#702910';
      }
    }
  }
}
