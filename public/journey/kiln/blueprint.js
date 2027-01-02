import { cylinder, valid, stroke } from './wheel.js';
import { patterns, pigments } from './ornament.js';

const between = (i, end) => Number.isInteger(i) && i >= 0 && i < end;
export const heights = [88, 108, 129, 146, 164];
export const stock = () => ({
  shape: cylinder(), size: 2, paint: 0, shift: 1, bands: patterns[0].bands.slice(),
});

function wellFormed(model) {
  return !!model && valid(model.shape) && between(model.size, heights.length) &&
    between(model.paint, pigments.length) && between(model.shift, 3) &&
    Array.isArray(model.bands) && model.bands.length === 3 &&
    model.bands.every(s => typeof s === 'string' && /^[0-3]{8}$/.test(s));
}

// All eight rotations must look different in a guest puzzle. A smaller
// period divides eight, so testing the half-turn catches every ambiguity.
export function repeats(value) {
  return value.slice(0, 4) === value.slice(4);
}

export function edit(model, move) {
  if (!wellFormed(model) || !move) return null;
  const { kind, row, col, value } = move;
  let next = { ...model };
  if (kind === 'clay') next.shape = stroke(model.shape, row, col);
  else if (kind === 'size' || kind === 'paint' || kind === 'shift') next[kind] = value;
  else if (kind === 'template' && between(value, patterns.length)) next.bands = patterns[value].bands.slice();
  else if (kind === 'mark' || kind === 'reverse' || kind === 'slide') {
    if (!between(row, 3)) return null;
    const band = model.bands[row];
    next.bands = model.bands.slice();
    if (kind === 'mark') {
      if (!between(col, 8) || !between(value, 4)) return null;
      next.bands[row] = band.slice(0, col) + value + band.slice(col + 1);
    } else if (kind === 'reverse') next.bands[row] = [...band].reverse().join('');
    else next.bands[row] = band.slice(-1) + band.slice(0, -1);
  } else return null;
  if (!wellFormed(next) || JSON.stringify(next) === JSON.stringify(model)) return null;
  return next;
}

// A fixed-length, locale-independent recipe. Two symbols encode four
// base-four marks. No personal data, file paths, scores or executable text.
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function check(payload) {
  let sum = 0;
  for (const c of payload) sum = (sum * 33 + alphabet.indexOf(c)) % 997;
  return alphabet[sum >> 5] + alphabet[sum & 31];
}

export function recipe(model) {
  if (!wellFormed(model)) return null;
  const { shape, size, paint, shift, bands } = model;
  let raw = [...shape.map(n => n - 2), size, paint, shift].join('');
  for (const strip of bands) {
    for (const i of [0, 4]) {
      const n = parseInt(strip.slice(i, i + 4), 4);
      raw += alphabet[n >> 5] + alphabet[n & 31];
    }
  }
  return 'MW1-' + (raw + check(raw)).match(/.{4}/g).join('-');
}

export function unpack(input) {
  if (typeof input !== 'string' || input.length > 48) return null;
  const text = input.trim().toUpperCase();
  if (!/^MW1(?:-[A-Z0-9]{4}){6}$/.test(text)) return null;
  const raw = text.slice(4).replaceAll('-', '');
  if (check(raw.slice(0, 22)) !== raw.slice(22)) return null;
  const a = [...raw].map(c => alphabet.indexOf(c));
  const bands = [];
  for (let i = 10; i < 22; i += 4) {
    let strip = '';
    for (const j of [i, i + 2]) {
      const bits = a[j] * 32 + a[j + 1];
      if (bits < 0 || bits > 255) return null;
      strip += bits.toString(4).padStart(4, '0');
    }
    bands.push(strip);
  }
  const model = { shape: a.slice(0, 7).map(n => n + 2), size: a[7], paint: a[8], shift: a[9], bands };
  return recipe(model) === text ? model : null;
}

export function commission(model) {
  const key = recipe(model);
  if (!key || model.bands.some(repeats)) return null;
  let seed = 0;
  for (const c of key) seed = (seed * 37 + c.charCodeAt(0)) % 1000003;
  const form = {
    title: ['교환 작품', 'Guest piece'],
    request: ['건네받은 도안의 높이와 무늬를 재현하세요.', 'Recreate the profile and inlay on the shared design.'],
    reply: ['다른 손끝에서 같은 그릇이 나왔습니다.', 'Different hands, matching vessels.'],
    shape: model.shape.slice(), height: heights[model.size],
  };
  return { key, seed, form, glaze: model.paint, shift: model.shift,
    motif: { name: ['손그림', 'Freehand'], bands: model.bands.slice() } };
}

export function drawing(initial = stock()) {
  const past = [], future = [];
  let current = initial;
  function remember(next) {
    if (!next || !wellFormed(next) || recipe(next) === recipe(current)) return false;
    past.push(current);
    if (past.length > 96) past.shift();
    future.length = 0;
    current = next;
    return true;
  }
  function travel(from, to) {
    if (!from.length) return false;
    to.push(current);
    current = from.pop();
    return true;
  }
  return {
    get model() { return current; },
    get undoable() { return !!past.length; },
    get redoable() { return !!future.length; },
    apply: action => remember(edit(current, action)),
    open: code => remember(unpack(code)),
    undo: () => travel(past, future),
    redo: () => travel(future, past),
  };
}
