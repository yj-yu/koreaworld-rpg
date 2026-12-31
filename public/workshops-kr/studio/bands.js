// Game patterns inspired by the five colours of the bamboo boxes in yard.js.
// One digit per strip, recording its offset in the repeating colour cycle.
export const boxes = [
  { name: '한국대나무박물관', title: '오색 계단', goal: '01234', start: '40331', paired: false },
  { name: '죽녹원', title: '대숲 물결', goal: '01210', start: '14422', paired: true },
];
export const boxFor = place => place.crafts.includes('bamboo') && boxes.find(b => b.name === place.name);
const valid = code => typeof code === 'string' && /^[0-4]{5}$/.test(code);
export function bandsAt(kept, box) {
  const code = kept[box.name]?.bands;
  return valid(code) ? code : null;
}

export function shift(code, row, delta, paired) {
  if (!valid(code) || !Number.isInteger(row) || row < 0 || row >= 5 || (delta !== 1 && delta !== -1)) return code;
  const digits = code.split('');
  digits[row] = (Number(digits[row]) + 5 + delta) % 5;
  if (paired && row < 4) digits[row + 1] = (Number(digits[row + 1]) + 5 - delta) % 5;
  return digits.join('');
}

export function keepBands(kept, box, code) {
  if (!valid(code) || code !== box.goal && !bandsAt(kept, box)) return false;
  (kept[box.name] ||= {}).bands = code;
  return true;
}
