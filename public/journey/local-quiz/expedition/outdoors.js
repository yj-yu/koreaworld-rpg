// Ground an exercise in a single field of the two published descriptions.
// Reject malformed thousands, wrong units and conflicting translations.
import { fmt, step } from './kit.js';

const fields = {
  forest: [/수용 인원은 ([\d,.]+)명/, /visitor capacity of ([\d,.]+)\.$/],
  park: [/면적이 ([\d,.]+)㎡/, /covers ([\d,.]+) square meters\./],
  attraction: [/주차 공간이 ([\d,.]+)면/, /lists ([\d,.]+) parking spaces/],
};

export function measure(row, kind) {
  if (!Array.isArray(row) || row[1] !== kind) return null;
  const values = fields[kind].map((pattern, i) => {
    const token = pattern.exec(row[4 + i])?.[1];
    if (!token || !/^(?:[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d)?$/.test(token)) return null;
    if (kind !== 'park' && token.includes('.')) return null;
    return Number(token.replaceAll(',', ''));
  });
  return values[0] === values[1] && values[0] <= 10000000 ? values[0] : null;
}

// Supply common mistakes as distractors first. At a boundary, two methods
// can give the same answer. Fill the gap with neighbouring integers.
export function count(question, answer, alternatives, why, suffix = '') {
  const options = [...new Set([...alternatives, answer + 1, answer - 1, answer + 2])]
    .filter(n => n !== answer && n >= 0 && Number.isSafeInteger(n));
  const label = n => fmt(n) + suffix;
  return step(question, label(answer), options.slice(0, 2).map(label), why);
}
