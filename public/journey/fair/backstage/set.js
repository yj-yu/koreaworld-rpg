import { orderOf } from '../stage/company.js';

// On the set, the seats are BELOW the two rows of marked places.
// A clue states a relation between two props, never an absolute answer.
const relations = ['left','front','pair','column','apart','beside'];

export function compare(rule, set, width) {
  const a = set.indexOf(rule.first), b = set.indexOf(rule.second);
  if (a < 0 || b < 0) return null;
  const x = a%width, y = b%width;
  const same = Math.floor(a/width) === Math.floor(b/width);
  switch (rule.rel) {
    case 'left': return x < y;
    case 'front': return a >= width && b < width;
    case 'pair': return same;
    case 'column': return x === y;
    case 'apart': return Math.abs(x-y) === width-1;
    case 'beside': return same && Math.abs(x-y) === 1;
    default: return false;
  }
}

function permutations(items) {
  if (!items.length) return [[]];
  const result = [];
  for (const id of items) {
    const rest = permutations(items.filter(v => v !== id));
    for (const tail of rest) result.push([id,...tail]);
  }
  return result;
}

export function floorPlan(seed, level, side) {
  const width = level === 1 ? 2 : 3;
  const pieces = orderOf([0,1,2,3,4,5],seed).slice(0,width*2);
  const key = seed ^ (side ? 0x7e192b : 0x8ccf82);
  const target = orderOf(pieces,key);
  const options = permutations(pieces);
  const facts = [];
  for (const first of target) for (const second of target) {
    if (first === second) continue;
    for (const rel of relations) {
      const fact = {first,second,rel};
      if (compare(fact,target,width)) facts.push(fact);
    }
  }
  const shuffled = orderOf(facts, key ^ 0xb57f2);
  const clues = [];
  let left = options;
  for (const fact of shuffled) {
    const match = left.filter(set => compare(fact,set,width));
    if (match.length < left.length) {
      left = match;
      clues.push(fact);
      if (left.length === 1) break;
    }
  }
  // A later fact may make an earlier line redundant. Keep only clues
  // needed to distinguish the target from every other arrangement.
  for (let i=clues.length-1;i>=0;i--) {
    const alternate = options.some(set =>
      !compare(clues[i],set,width) &&
      clues.every((fact,j) => j === i || compare(fact,set,width)));
    if (!alternate) clues.splice(i,1);
  }
  const start = orderOf(pieces,key ^ 0x26bcc);
  if (start.every((id,i) => target[i] === id)) start.push(start.shift());
  return {width, pieces, target, clues, start};
}

export function setStatus(plan,set) {
  if (!Array.isArray(set) || set.length !== plan.pieces.length ||
      !plan.pieces.every(id => set.includes(id))) return null;
  const checks = plan.clues.map(fact => compare(fact,set,plan.width));
  return {checks, complete:checks.every(Boolean)};
}

export function propHint(plan,set) {
  const a = set.findIndex((id,i) => plan.target[i] !== id);
  return a < 0 ? null : [a,set.indexOf(plan.target[a])];
}

export function swap(set, a,b) {
  if (![a,b].every(i => Number.isInteger(i) && i >= 0 && i < set.length) || a === b) return null;
  const next = set.slice();
  [next[a],next[b]] = [next[b],next[a]];
  return next;
}

export function relationName(rel,t) {
  return {
    left:t('왼쪽에 있음','is left of'),
    front:t('객석에 더 가까움','is closer to the audience than'),
    pair:t('같은 가로줄','shares a row with'),
    column:t('같은 세로줄','shares a column with'),
    apart:t('양 끝 세로줄에 나뉨','is in the opposite outer column from'),
    beside:t('가로로 바로 이웃함','is directly next to'),
  }[rel];
}
