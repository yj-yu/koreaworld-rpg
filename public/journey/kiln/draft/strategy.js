import { axes, edges, form, hue, harmonious, preview } from './rules.js';

// Count promising unfinished sets with the actual remaining supply.
// This uses public shelves and the visible lots, never the future deck.
export function supply(table) {
  const remaining = Array(9).fill(table.count);
  remaining[table.config.seed % 9]++;
  for (const board of table.boards) for (const piece of board) {
    if (piece !== null) remaining[piece]--;
  }
  return remaining;
}

function potential(board, cell, available) {
  let value = 0;
  for (const axis of axes) {
    if (!axis.includes(cell)) continue;
    const pieces = axis.map(i => board[i]).filter(piece => piece !== null);
    if (pieces.length !== 2) continue;
    let possible = 0, total = 0;
    available.forEach((count, piece) => {
      const triple = [...pieces, piece];
      possible += count * (Number(harmonious(triple, form)) + Number(harmonious(triple, hue)));
      total += count;
    });
    if (total) value += 3 * possible / total;
  }
  return value;
}

function options(table, actor, style) {
  const board = table.boards[actor];
  const stock = supply(table);
  return table.lots.map((piece, lot) => {
    const available = stock.slice();
    available[piece]--;
    let best;
    board.forEach((current, cell) => {
      if (current !== null) return;
      const entry = preview(board, table.exhibit, cell, piece);
      const links = edges.filter(pair => pair.includes(cell) && pair.some(i => entry.next[i] === null)).length;
      const vacantStar = table.exhibit.focus.includes(cell) && !entry.stars;
      const future = potential(entry.next, cell, available);
      const value = entry.gain + links * 0.22 + future * (style === 'weaver' ? 1.2 : 0.55) -
        (vacantStar && table.round < 7 ? 2.5 : 0) + (style === 'collector' ? entry.stars * 0.65 : 0);
      if (!best || value > best.value) best = { value, lot, cell, piece, gain: entry.gain };
    });
    return best;
  });
}

export function advice(table, style = 'weaver') {
  if (table.phase === 'done') return null;
  const { actor, count, hands } = table;
  const choices = options(table, actor, style);
  // A scarce piece which the next player needs can be worth taking
  // even when it makes a slightly weaker immediate display.
  if (style === 'rival' && (table.phase === 'bid' || table.taken + 1 < count)) {
    const other = table.phase === 'bid' ? (actor + 1) % count : table.order[table.taken + 1];
    const theirs = options(table, other, 'weaver');
    for (const choice of choices) {
      const fallback = Math.max(...theirs.filter(x => x.lot !== choice.lot).map(x => x.value));
      choice.value += Math.max(0, theirs[choice.lot].value - fallback) * 0.75;
    }
  }
  choices.sort((a, b) => b.value - a.value || a.lot - b.lot);
  const winner = choices[0];
  if (table.phase === 'place') return { type: 'place', lot: winner.lot, cell: winner.cell };
  const gap = winner.value - choices[1].value;
  const hand = hands[actor];
  const urgency = gap > 2 ? 1 : gap > 0.8 ? 0.72 : gap > 0 ? 0.38 : 0;
  const token = hand[Math.round(urgency * (hand.length - 1))];
  return { type: 'bid', token };
}
