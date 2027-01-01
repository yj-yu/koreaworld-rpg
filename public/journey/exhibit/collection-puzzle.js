// Exhaustive reasoning over at most 56 unordered trios. A clue is a data
// record so the same predicate can check an answer and explain a hint.
export function trios(cards) {
  const groups = [];
  for (let a = 0; a < cards.length; a++) {
    for (let b = a + 1; b < cards.length; b++) {
      for (let c = b + 1; c < cards.length; c++) groups.push([cards[a], cards[b], cards[c]]);
    }
  }
  return groups;
}

export function measure(group, kind, key) {
  if (kind === 'space') return group.reduce((sum, item) => sum + item.space, 0);
  if (kind === 'variety') return new Set(group.map(item => item.material)).size;
  return group.filter(item => item[kind] === key).length;
}

export function satisfies(group, {kind, key, value}) {
  const has = id => group.some(item => item.id === id);
  switch (kind) {
    case 'include': return has(key);
    case 'either': return has(key) !== has(value);
    case 'linked': return has(key) === has(value);
    case 'needs': return !has(key) || has(value);
    case 'separate': return !has(key) || !has(value);
    case 'mark':
    case 'material':
    case 'space':
    case 'variety': return measure(group, kind, key) === value;
    default: return false;
  }
}

function shuffle(items, random) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function available(cards, target, level) {
  const rules = [];
  const quota = (kind, key) => rules.push({kind, key, value: measure(target, kind, key)});
  for (const kind of ['material', 'mark']) {
    for (const key of new Set(cards.map(item => item[kind]))) quota(kind, key);
  }
  quota('space');
  if (level > 0) quota('variety');
  for (const a of cards) {
    if (level === 0 && target.includes(a)) rules.push({kind: 'include', key: a.id});
    for (const b of cards) {
      if (a === b) continue;
      const add = kind => rules.push({kind, key: a.id, value: b.id});
      if (a.id < b.id) {
        const same = target.includes(a) === target.includes(b);
        if (!same) add('either');
        if (same && level > 0) add('linked');
        if (level > 0 && !(target.includes(a) && target.includes(b))) add('separate');
      }
      if (level === 2 && (!target.includes(a) || target.includes(b))) add('needs');
    }
  }
  return rules;
}

function outline(all, rules, level) {
  const clues = [];
  let left = all;
  // Prefer a property clue and a connection. The harder brief introduces
  // one-way dependencies and deliberately keeps more trios in contention.
  while (left.length > 1) {
    const options = [];
    for (const rule of rules) {
      const next = left.filter(group => satisfies(group, rule));
      if (next.length === left.length) continue;
      let focus = false;
      if (clues.length === 0) focus = level ? ['material', 'mark'].includes(rule.kind) : rule.kind === 'include';
      if (clues.length === 1) focus = level === 2 ? rule.kind === 'needs' : rule.kind === 'either';
      const score = Math.abs(next.length / left.length - [.27, .44, .66][level]) - Number(focus);
      options.push({rule, next, score});
    }
    if (!options.length) throw Error('Insufficient distinguishing clues');
    options.sort((a, b) => a.score - b.score);
    clues.push(options[0].rule);
    left = options[0].next;
  }
  // Eliminate clues that became redundant after later deductions.
  for (let i = clues.length - 1; i >= 0; i--) {
    const without = clues.filter((_, j) => j !== i);
    if (all.filter(g => without.every(r => satisfies(g, r))).length === 1) clues.splice(i, 1);
  }
  return clues;
}

export function deal(items, level, random) {
  if (!Number.isInteger(level) || level < 0 || level > 2 || items.length < 8) throw RangeError('Invalid exhibit brief');
  const cards = shuffle(items, random).slice(0, [5, 7, 8][level]).map((item, i) => ({
    ...item, id: 'ABCDEFGH'[i], space: 1 + Math.floor(random() * 3),
  }));
  const all = trios(cards);
  const target = all[Math.floor(random() * all.length)];
  const pool = available(cards, target, level);
  let best;
  for (let attempt = 0; attempt < 5; attempt++) {
    const clues = outline(all, shuffle(pool, random), level);
    const quality = clues.length + Number(clues.some(c => ['material','mark','space'].includes(c.kind))) +
      Number(clues.some(c => ['linked','either','needs'].includes(c.kind)));
    if (!best || quality > best.quality) best = {clues, quality};
    if (quality >= level + 5) break;
  }
  return {cards, clues: best.clues};
}

export function inspect({cards, clues}, ids) {
  if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) return null;
  const group = cards.filter(c => ids.includes(c.id));
  if (group.length !== 3) return null;
  const matches = clues.map(rule => satisfies(group, rule));
  return {group, matches, correct: matches.every(Boolean)};
}

export function deductions({cards, clues}) {
  let groups = trios(cards);
  return clues.map(rule => {
    const before = groups.length;
    const rejected = groups.find(g => !satisfies(g, rule));
    groups = groups.filter(g => satisfies(g, rule));
    const common = cards.filter(c => groups.every(g => g.includes(c))).map(c => c.id);
    const out = cards.filter(c => groups.every(g => !g.includes(c))).map(c => c.id);
    return {before, remaining: groups.length, common, out, rejected};
  });
}
