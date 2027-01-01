import { count, deltas, width, height, x, y, inspectLeg, route, limit } from './course.js';

// A single bit per internal joint. The outside rim is never editable.
// Storing each shared rail just once rules out one-way walls on import.
export const joints = [];
for (let i = 0; i < count; i++) {
  if (x(i) + 1 < width) joints.push([i, 1]);
  if (y(i) + 1 < height) joints.push([i, 2]);
}

function border() {
  return Uint8Array.from({ length: count }, (_, cell) =>
    (y(cell) === 0 ? 1 : 0) | (x(cell) === width - 1 ? 2 : 0) |
    (y(cell) === height - 1 ? 4 : 0) | (x(cell) === 0 ? 8 : 0));
}

function toggle(walls, cell, dir) {
  walls[cell] ^= 1 << dir;
  walls[cell + deltas[dir]] ^= 1 << (dir ^ 2);
}

export function copyCourse(game) {
  return {
    bands: game.bands.slice(),
    pins: game.visited.slice(0, -1),
    boards: game.legs.map(part => part.walls.slice()),
  };
}

export function review(draft) {
  const { pins, boards, bands } = draft;
  if (boards.length < 2 || boards.length > 4 || pins.length !== boards.length ||
      new Set(pins).size !== pins.length || bands.length !== 3 ||
      ![0, 1, 2].every(i => typeof bands[i] === 'string' && /^[0-3]{8}$/.test(bands[i]))) return null;
  const legs = boards.map((walls, i) => inspectLeg(walls, pins[i], pins[(i + 1) % pins.length]));
  if (legs.includes(null)) return null;
  const broken = legs.flatMap((part, i) => part.par < 0 ? [i] : []);
  const total = legs.reduce((n, part) => n + part.par, 0);
  const game = !broken.length && total <= limit ? route(bands, legs) : null;
  return { legs, broken, total, game };
}

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const binary = (n, length) => n.toString(2).padStart(length, '0');
function checkDigits(body) {
  let n = 0;
  for (const ch of body) n = (n * 32 + alphabet.indexOf(ch)) % 97;
  return String(n).padStart(2, '0');
}

export function code(draft) {
  if (!review(draft)) return null;
  let bits = binary(draft.pins.length - 2, 2);
  for (const color of draft.bands.join('')) bits += binary(Number(color), 2);
  for (const [i, pin] of draft.pins.entries()) {
    bits += binary(pin, 6);
    for (const [cell, dir] of joints) bits += draft.boards[i][cell] & (1 << dir) ? '1' : '0';
  }
  let body = '';
  for (let i = 0; i < bits.length; i += 5) {
    body += alphabet[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  }
  return 'BG1-' + body.match(/.{1,6}/g).join('-') + '-' + checkDigits(body);
}

export function readCode(value) {
  if (typeof value !== 'string' || value.length > 160) return null;
  const cleaned = value.toUpperCase().replace(/[\s-]/g, '');
  if (!cleaned.startsWith('BG1')) return null;
  const body = cleaned.slice(3, -2);
  if (![46, 63, 81].includes(body.length) || [...body].some(c => !alphabet.includes(c)) ||
      checkDigits(body) !== cleaned.slice(-2)) return null;
  let offset = 0;
  const bits = [...body].map(c => binary(alphabet.indexOf(c), 5)).join('');
  function take(n) {
    offset += n;
    return parseInt(bits.slice(offset - n, offset), 2);
  }
  const size = take(2) + 2;
  if (size > 4 || body.length !== Math.ceil((50 + 88 * size) / 5)) return null;
  const bands = [0, 1, 2].map(() => Array.from({ length: 8 }, () => take(2)).join(''));
  const boards = [], pins = [];
  for (let i = 0; i < size; i++) {
    pins.push(take(6));
    const walls = border();
    for (const [cell, dir] of joints) if (take(1)) toggle(walls, cell, dir);
    boards.push(walls);
  }
  if (bits.slice(offset).includes('1')) return null;
  const draft = { bands, pins, boards };
  return review(draft) ? draft : null;
}

export function playable(value) {
  const draft = readCode(value);
  return draft && review(draft).game;
}

export function change(draft, phase, cell, tool) {
  if (!Number.isInteger(phase) || !draft.boards[phase] ||
      !Number.isInteger(cell) || cell < 0 || cell >= count) return null;
  if (tool === 'start' || tool === 'target') {
    if (draft.pins.includes(cell)) return null;
    const pins = draft.pins.slice();
    pins[(phase + Number(tool === 'target')) % pins.length] = cell;
    return { ...draft, pins };
  }
  const boards = draft.boards.slice();
  if (tool === 'blank') boards[phase] = border();
  else if (tool === 'previous') boards[phase] = boards[(phase + boards.length - 1) % boards.length].slice();
  else {
    if (!Number.isInteger(tool) || tool < 0 || tool > 3) return null;
    const to = cell + deltas[tool];
    if (to < 0 || to >= count || Math.abs(x(to) - x(cell)) > 1) return null;
    boards[phase] = boards[phase].slice();
    toggle(boards[phase], cell, tool);
  }
  return { ...draft, boards };
}
