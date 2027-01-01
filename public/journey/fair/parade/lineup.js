import {draw, shuffle} from './bands.js';

// A steward's clue is about labelled lanterns, never the colour alone.
// “Before” can mean any distance, “leads” requires immediate neighbours.
export function follows(order, clue) {
  const a = order.indexOf(clue.a);
  const b = order.indexOf(clue.b);
  if (a === -1 || (clue.b != null && b === -1)) return null;
  switch (clue.kind) {
    case 'first': return a === 0;
    case 'last': return a === order.length - 1;
    case 'centre': return a > 0 && a < order.length - 1;
    case 'before': return a < b;
    case 'neighbours': return Math.abs(a - b) === 1;
    case 'separate': return Math.abs(a - b) > 1;
    case 'apart': return Math.abs(a - b) === 2;
    case 'leads': return a + 1 === b;
    default: throw new TypeError('Unknown steward clue');
  }
}

function arrangements(remaining, prefix = []) {
  if (!remaining.length) return [prefix];
  return remaining.flatMap((id, i) => {
    const next = remaining.slice();
    next.splice(i, 1);
    return arrangements(next, [...prefix, id]);
  });
}

function facts(order, level) {
  const choices = [];
  for (let i = 0; i < order.length; i++) {
    const a = order[i];
    if (i > 0 && i < order.length - 1) choices.push({kind:'centre', a});
    for (let j = i + 1; j < order.length; j++) {
      const b = order[j];
      choices.push({kind:'before', a, b});
      // Unordered clues alternate which name comes first.
      const pair = (i + j + a) % 2 ? {a, b} : {a:b, b:a};
      if (j === i + 1) {
        if (level === 1) choices.push({kind:'leads', a, b});
        choices.push({kind:'neighbours', ...pair});
      } else {
        if (level > 1) choices.push({kind:'separate', ...pair});
        if (j === i + 2) choices.push({kind:'apart', ...pair});
      }
    }
  }
  return choices;
}

export function formation(seed, level, mark) {
  const random = draw(seed ^ 0xc0948abb);
  const fleet = shuffle([0, 1, 2, 3, 4, 5].filter(x => x !== mark), random);
  const order = shuffle([mark, ...fleet.slice(0, level + 2)], random);
  const pool = arrangements(order);
  const cards = shuffle(facts(order, level), random);
  const clues = [];
  let possible = pool;
  if (level === 1) {
    const first = Boolean(random(2));
    const clue = {kind:first ? 'first' : 'last', a:first ? order[0] : order.at(-1)};
    clues.push(clue);
    possible = possible.filter(trial => follows(trial, clue));
  }
  // Mix the order of statements while preferring a clue with a sizeable
  // effect. Every order but one violates at least one “before” relation.
  while (possible.length > 1) {
    let best = null;
    for (const c of cards) {
      const accepted = possible.filter(trial => follows(trial, c));
      if (accepted.length === possible.length) continue;
      if (!best || accepted.length < best.accepted.length) best = {c, accepted};
      if (accepted.length <= Math.ceil(possible.length / 3)) break;
    }
    possible = best.accepted;
    clues.push(best.c);
  }
  // Remove clues implied by the rest. Keep the first/last marker for the
  // guided level, even if it is also inferable.
  for (let i = clues.length - 1; i >= (level === 1 ? 1 : 0); --i) {
    const rest = clues.filter((_, j) => j !== i);
    const another = pool.some(p => !follows(p, clues[i]) && rest.every(c => follows(p, c)));
    if (!another) clues.splice(i, 1);
  }
  const tray = shuffle(order, random);
  if (tray.every((x, i) => x === order[i])) tray.push(tray.shift());
  return {tray, clues, order};
}

export function ready(line, formation) {
  return line.length === formation.tray.length &&
    formation.tray.every(id => line.includes(id)) &&
    formation.clues.every(c => follows(line, c));
}

// Tap a lantern in the tray to fill the first vacant spot. Tap a numbered
// spot to move it back. Empty spaces are retained to keep clue positions.
export function position(line, id, tray) {
  if (!tray.includes(id)) return line;
  const current = line.indexOf(id);
  const vacancy = line.indexOf(null);
  if (current < 0 && vacancy < 0) return line;
  const next = line.slice();
  if (current >= 0) next[current] = null;
  else next[vacancy] = id;
  return next;
}

export function straightening(line, order) {
  for (let i = 0; i < order.length; i++) {
    if (line[i] === order[i]) continue;
    if (line[i] !== null) return {id:line[i], remove:true, slot:i};
    const at = line.indexOf(order[i]);
    if (at !== -1) return {id:order[i], remove:true, slot:at};
    return {id:order[i], remove:false, slot:i};
  }
  return null;
}
