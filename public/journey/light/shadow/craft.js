import { punch, open } from './stencil.js';

export const full = (1n << 49n) - 1n;
export const templates = [
  {
    name: ['밤에 핀 꽃', 'Night bloom'], tint: 0, form: 0,
    rows: ['xxx.xxx', 'x.x.x.x', 'xx...xx', '.......', 'xx...xx', 'x.x.x.x', 'xxx.xxx']
  },
  {
    name: ['달토끼', 'Moon rabbit'], tint: 3, form: 1,
    rows: ['x.xx.xx', 'x.xx.xx', 'x.....x', 'x.x.x.x', 'x.....x', 'xx...xx', 'x..x..x']
  },
  {
    name: ['연날리기', 'Kite'], tint: 4, form: 2,
    rows: ['xx.xxxx', 'x...xxx', '..x..xx', 'x...xxx', 'xx.xxx.', 'xxx.x.x', 'xxxx.xx']
  }
];

export function pattern(index) {
  const { rows, tint, form } = templates[index];
  return { tint, form, light: 3, masks: [punch(rows, 0, false), full, full], enabled: 7 };
}

export function lightMask({ masks, enabled }) {
  return masks.reduce((lit, mask, i) => enabled & (1 << i) ? lit & mask : lit, full);
}

export function edit(design, active, mask) {
  const masks = design.masks.slice();
  masks[active] = mask;
  return { ...design, masks };
}

// Apply the visible cell's new value to its entire reflection orbit.
// This also straightens existing asymmetry in a partially drawn sheet.
export function stamp(mask, index, symmetry) {
  if (!Number.isInteger(index) || index < 0 || index >= 49) throw new RangeError('Invalid cut');
  const x = index % 7;
  const y = Math.floor(index / 7);
  let orbit = 0n;
  for (const i of symmetry > 0 ? [x, 6 - x] : [x]) {
    for (const j of symmetry > 1 ? [y, 6 - y] : [y]) orbit |= 1n << BigInt(j * 7 + i);
  }
  return open(mask, index) ? mask & ~orbit : mask | orbit;
}

export function rotate(mask, flip = false) {
  let next = 0n;
  for (let i = 0; i < 49; i++) {
    const x = i % 7;
    const y = Math.floor(i / 7);
    const index = flip ? y * 7 + 6 - x : x * 7 + 6 - y;
    if (open(mask, i)) next |= 1n << BigInt(index);
  }
  return next;
}

// 147 aperture bits and nine settings bits. The final base32 character
// checks for a single mistyped symbol. No executable or free text fields.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function check(body) {
  let sum = 0;
  for (const c of body) sum += alphabet.indexOf(c);
  return alphabet[sum % 32];
}

export function pack({ masks, enabled, tint, form, light }) {
  let value = BigInt((((tint * 3 + form) * 4 + light) * 8 + enabled));
  for (const mask of masks) value = (value << 49n) | mask;
  let body = '';
  for (let i = 0; i < 32; i++) {
    body = alphabet[Number(value & 31n)] + body;
    value >>= 5n;
  }
  return 'L1-' + (body + check(body)).match(/.{1,8}/g).join('-');
}

export function unpack(raw) {
  if (typeof raw !== 'string' || raw.length > 80 || /[^a-zA-Z0-9 -]/.test(raw)) return null;
  const clean = raw.toUpperCase().replace(/[ -]/g, '');
  if (clean.length !== 35 || !clean.startsWith('L1')) return null;
  const body = clean.slice(2, -1);
  if (clean.at(-1) !== check(body)) return null;
  let value = 0n;
  for (const c of body) {
    const digit = alphabet.indexOf(c);
    if (digit < 0) return null;
    value = (value << 5n) + BigInt(digit);
  }
  const masks = [];
  for (let i = 0; i < 3; i++) {
    masks.unshift(value & full);
    value >>= 49n;
  }
  const flags = Number(value);
  const tint = Math.floor(flags / 96);
  if (tint > 4) return null;
  return { masks, enabled: flags % 8, light: (flags >> 3) % 4, form: (flags >> 5) % 3, tint };
}
