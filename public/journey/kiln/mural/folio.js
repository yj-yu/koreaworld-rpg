import { puzzle } from './lines.js';

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// Each row is two base-32 digits so a sketch fits on a note. The final
// two digits catch a transcription error. This is not an authenticity check.
function pair(n) {
  return alphabet[n >> 5] + alphabet[n & 31];
}
function check(body) {
  let n = 7;
  for (const c of body) n = (n * 33 + alphabet.indexOf(c)) % 1024;
  return pair(n);
}
export function encode(pattern) {
  const n = Math.sqrt(pattern.length);
  if (![5, 7, 9].includes(n) || !pattern.includes(1) || !pattern.includes(-1) ||
      !pattern.every(v => v === 1 || v === -1)) return null;
  let body = String(n);
  for (let y = 0; y < n; y++) {
    let value = 0;
    for (let x = 0; x < n; x++) value = value * 2 + Number(pattern[y * n + x] === 1);
    body += pair(value);
  }
  return 'KT-' + body + '-' + check(body);
}

export function decode(text) {
  if (typeof text !== 'string' || text.length > 40) return null;
  const code = text.trim().toUpperCase();
  const parts = code.split('-');
  if (parts.length !== 3 || parts[0] !== 'KT') return null;
  const [, body, ending] = parts;
  const width = Number(body[0]);
  if (![5, 7, 9].includes(width) || body.length !== 1 + 2 * width ||
      [...body].some(c => !alphabet.includes(c)) || check(body) !== ending) return null;
  const cells = [];
  for (let i = 1; i < body.length; i += 2) {
    const row = alphabet.indexOf(body[i]) * 32 + alphabet.indexOf(body[i + 1]);
    if (row >= 1 << width) return null;
    for (let x = width - 1; x >= 0; x--) cells.push(row & (1 << x) ? 1 : -1);
  }
  return encode(cells) === code ? cells : null;
}

export function imported(text) {
  const pattern = decode(text);
  return pattern ? puzzle(pattern) : null;
}

export function editor() {
  const pages = new Map();
  let width = 7;
  function open(n) {
    if (![5, 7, 9].includes(n)) return false;
    width = n;
    if (!pages.has(n)) pages.set(n, { cells: Array(n * n).fill(-1), past: [], later: [] });
    return true;
  }
  open(width);

  function edit(op, id) {
    const page = pages.get(width);
    const cells = page.cells;
    const next = cells.slice();
    if (op === 'flip') {
      if (!Number.isInteger(id) || id < 0 || id >= cells.length) return false;
      next[id] *= -1;
    } else if (op === 'invert') {
      cells.forEach((v, i) => { next[i] = -v; });
    } else if (op === 'clear') {
      next.fill(-1);
    } else if (op === 'spin' || op === 'mirror') {
      cells.forEach((v, i) => {
        const x = i % width, y = Math.floor(i / width);
        if (op === 'spin') next[x * width + width - y - 1] = v;
        else next[y * width + width - x - 1] = v;
      });
    } else return false;
    if (cells.every((v, i) => next[i] === v)) return false;
    page.past.push(cells);
    if (page.past.length > 120) page.past.shift();
    page.cells = next;
    page.later.length = 0;
    return true;
  }
  function travel(from, to) {
    const page = pages.get(width);
    if (!page[from].length) return false;
    page[to].push(page.cells);
    page.cells = page[from].pop();
    return true;
  }
  return {
    open, edit, undo: () => travel('past', 'later'), redo: () => travel('later', 'past'),
    get width() { return width; },
    get cells() { return pages.get(width).cells.slice(); },
    get canUndo() { return !!pages.get(width).past.length; },
    get canRedo() { return !!pages.get(width).later.length; },
  };
}
