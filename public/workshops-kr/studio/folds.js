// Original practice motifs, not a catalogue of the museums' collections.
// Each of the sixteen marks appears four times on the unfolded sheet.
export const patternsByPlace = [
  { name: '한지체험박물관', kind: 'paper', title: '꽃잎 창호지', marks: [1, 4, 6, 9, 10] },
  { name: '전주한지박물관', kind: 'paper', title: '별빛 한지등', marks: [0, 3, 5, 6, 9, 12, 15] },
  { name: '원주한지테마파크', kind: 'paper', title: '산등성이 책갈피', marks: [3, 6, 9, 12, 13, 14] },
  { name: '한국천연염색박물관', kind: 'dye', title: '쪽빛 물결', marks: [1, 2, 4, 7, 9, 10], dips: 4 },
  { name: '자연염색박물관', kind: 'dye', title: '밤하늘 보자기', marks: [0, 5, 7, 8, 10, 15], dips: 8 },
];
export const patternFor = place => patternsByPlace.find(s => s.name === place.name && place.crafts.includes(s.kind));
export const maskOf = marks => marks.reduce((bits, i) => bits | 1 << i, 0);
export const marked = (mask, index) => !!(mask & (1 << index));
export const foldedIndex = (x, y) => Math.min(x, 7 - x) + 4 * Math.min(y, 7 - y);
export const maxDips = 15;

export function startFold() {
  return { mask: 0, dips: 0, wet: false };
}

export function mark(work, i) {
  if (work.wet || work.dips || !Number.isInteger(i) || i < 0 || i > 15) return work;
  return { ...work, mask: work.mask ^ (1 << i) };
}

// One dip must be followed by exposure to air. Time is compressed in
// the practice panel and never advances the outdoor dye jars.
export function dipOrAir(work) {
  if (work.wet) return { ...work, wet: false, dips: work.dips + 1 };
  if (!work.mask || work.dips >= maxDips) return work;
  return { ...work, wet: true };
}

function finished(s, work) {
  if (!work || work.wet || !Number.isInteger(work.mask) || work.mask < 1 || work.mask > 65535) return false;
  if (s.kind === 'paper') return work.dips === 0;
  return Number.isInteger(work.dips) && work.dips >= 1 && work.dips <= maxDips;
}

export function sampleAt(kept, s) {
  const saved = kept[s.name]?.fold;
  return finished(s, saved) ? saved : null;
}

// A saved motif travels between halls. The new sheet starts dry and
// uncoloured, and the source piece stays in its own collection slot.
export function traceSample(kept, from, to) {
  const source = sampleAt(kept, from);
  if (!source || !sampleAt(kept, to)) return null;
  return { ...startFold(), mask: source.mask };
}

export function matches(s, work) {
  return work.mask === maskOf(s.marks) && !work.wet && work.dips === (s.dips || 0);
}

export function keepSample(kept, s, work) {
  if (!finished(s, work) || (!sampleAt(kept, s) && !matches(s, work))) return false;
  (kept[s.name] ||= {}).fold = { mask: work.mask, dips: work.dips };
  return true;
}
