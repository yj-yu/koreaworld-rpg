// A librarian saved the notes for a display but lost the shelf order.
// Book indices refer to delivery requests, independent of player language.
function shuffle(items, seed) {
  const copy = items.slice();
  let n = 2166136261;
  for (const ch of seed) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  for (let end = copy.length - 1; end > 0; end--) {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    const j = Math.floor((n / 4294967296) * (end + 1));
    [copy[end], copy[j]] = [copy[j], copy[end]];
  }
  return copy;
}

export function holds([rule, a, b], shelf) {
  const x = shelf.indexOf(a);
  const y = shelf.indexOf(b);
  switch (rule) {
    case 'earlier': return x < y;
    case 'side': return Math.abs(x - y) === 1;
    case 'gap': return Math.abs(x - y) === 2;
    case 'separate': return Math.abs(x - y) > 1;
    case 'end': return x === 0 || x === shelf.length - 1;
    case 'inside': return x > 0 && x < shelf.length - 1;
    case 'mirror': return x + y === shelf.length - 1;
    default: throw Error('Unknown shelf clue');
  }
}

function enumerate(books) {
  const layouts = [];
  const shelf = [];
  function visit(mask) {
    if (!mask) {
      layouts.push(shelf.slice());
      return;
    }
    for (const id of books) {
      const bit = 1 << id;
      if (!(mask & bit)) continue;
      shelf.push(id);
      visit(mask ^ bit);
      shelf.pop();
    }
  }
  visit((1 << books.length) - 1);
  return layouts;
}

function possibleClues(books) {
  const clues = [];
  for (const a of books) {
    clues.push(['end', a], ['inside', a]);
    for (const b of books) {
      if (a !== b) clues.push(['earlier', a, b]);
      if (a >= b) continue;
      for (const type of ['gap', 'side', 'separate', 'mirror']) clues.push([type, a, b]);
    }
  }
  return clues;
}

// Keep just one size's permutations. Only the current puzzle needs them,
// and none of the display logic is loaded during a normal delivery.
let layouts;
export function exhibition(route) {
  const size = route.orders.length;
  if (size < 2 || size > 7) throw RangeError('Unsupported exhibition size');
  const ids = Array.from({length:size}, (_, i) => i);
  const order = shuffle(ids, route.key + '/shelf');
  if (layouts?.[0].length !== size) layouts = enumerate(ids);
  let candidates = layouts;
  const clues = [];
  for (const clue of shuffle(possibleClues(ids), route.key + '/notes')) {
    if (!holds(clue, order)) continue;
    const remaining = candidates.filter(row => holds(clue, row));
    if (remaining.length === candidates.length) continue;
    clues.push(clue);
    candidates = remaining;
    if (candidates.length === 1) break;
  }
  // Remove redundant notes. For each surviving clue there is a competing
  // arrangement that only this clue rules out.
  for (let i = clues.length - 1; i >= 0; i--) {
    const other = clues.filter((_, j) => i !== j);
    if (!layouts.some(row => !holds(clues[i], row) && other.every(c => holds(c, row))))
      clues.splice(i, 1);
  }
  const initial = shuffle(ids, route.key + '/crate');
  if (initial.every((v,i) => v === order[i])) initial.push(initial.shift());
  return { initial, clues, order };
}

export function noteText([rule, a, b], en) {
  const left = String.fromCharCode(65 + a);
  const right = String.fromCharCode(65 + b);
  const topic = letter => letter + ('FLM'.includes(letter.at(-1)) ? '은' : '는');
  const pair = left + ('FLM'.includes(left) ? '과 ' : '와 ') + right;
  switch (rule) {
    case 'earlier': return en ? left + ' comes before ' + right + '.' : topic(left) + ' ' + right + '보다 왼쪽에 둡니다.';
    case 'side': return en ? left + ' and ' + right + ' are neighbors.' : topic(pair) + ' 붙어 있습니다.';
    case 'gap': return en ? 'Exactly one book separates ' + left + ' and ' + right + '.' :
      pair + ' 사이에는 책이 한 권 있습니다.';
    case 'separate': return en ? left + ' and ' + right + ' cannot touch.' : topic(pair) + ' 떨어뜨려 둡니다.';
    case 'end': return en ? left + ' is at either end.' : topic(left) + ' 양 끝 중 한 곳에 둡니다.';
    case 'inside': return en ? left + ' is away from both ends.' : topic(left) + ' 양 끝에 놓을 수 없습니다.';
    case 'mirror': return en ? left + ' and ' + right + ' sit the same distance from opposite ends.' :
      topic(pair) + ' 서로 반대쪽 끝에서 같은 거리만큼 떨어져 있습니다.';
    default: throw Error('Unknown shelf clue');
  }
}

// A move shifts the intervening books. Count backing up as undo, not
// another move. Hint first fixes the longest correct prefix.
export function shelfSession(puzzle, saved) {
  const restored = typeof saved === 'string' && saved.length === puzzle.initial.length &&
    [...saved].sort().join('') === puzzle.initial.slice().sort().join('');
  const history = [restored ? [...saved].map(Number) : puzzle.initial.slice()];
  let assists = 0;
  function inspect() {
    const shelf = history.at(-1);
    const checks = puzzle.clues.map(c => holds(c, shelf));
    return {
      shelf: shelf.slice(), checks, solved: checks.every(Boolean),
      moves: history.length - 1, assists
    };
  }
  function move(from, to) {
    const { shelf, solved } = inspect();
    if (solved || from === to || ![from,to].every(i => Number.isInteger(i) && i >= 0 && i < shelf.length))
      return false;
    const [book] = shelf.splice(from, 1);
    shelf.splice(to, 0, book);
    history.push(shelf);
    return true;
  }
  function hint() {
    const { shelf } = inspect();
    const to = shelf.findIndex((id,i) => id !== puzzle.order[i]);
    if (to === -1) return null;
    assists++;
    return { book: puzzle.order[to], to };
  }
  function undo() {
    if (history.length <= 1) return false;
    history.pop();
    return true;
  }
  function reset() {
    history.splice(0, history.length, puzzle.initial.slice());
  }
  return { inspect, move, undo, reset, hint };
}
