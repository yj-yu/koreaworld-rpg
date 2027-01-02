import { check } from '../journal/archive.js';
import { mystery, investigate, matches } from './deduce.js';
import { cases } from './cases.js';

const files = new WeakMap();
export function folder(book, mode) {
  if (!files.has(book)) files.set(book, []);
  const cache = files.get(book);
  return cache[mode] ??= mystery(book, mode);
}

function clean(size) {
  return { heard: [], marks: [Array(size).fill(-1), Array(size).fill(-1)], closed: false };
}

export function verdict(file, page) {
  const { remaining } = investigate(file, page.heard);
  if (page.marks.some(row => row.includes(-1))) return { status: 'missing' };
  const conflict = page.heard.find(id => !matches(page.marks, file.leads[id]));
  if (conflict !== undefined) return { status: 'conflict', conflict };
  if (remaining.length > 1) return { status: 'open' };
  return { status: 'solved' };
}

const index = (n, size) => Number.isInteger(n) && n >= 0 && n < size;

export function revise(file, page, action) {
  const { type, column, person, value } = action;
  if (type === 'restart') return clean(file.size);
  if (page.closed) return null;
  if (type === 'hear' && index(value, file.leads.length) && !page.heard.includes(value)) {
    return { ...page, heard: [...page.heard, value] };
  }
  if (type === 'file' && verdict(file, page).status === 'solved') return { ...page, closed: true };
  if (type !== 'mark' || !index(column, 2) || !index(person, file.size) ||
    value !== -1 && !index(value, file.size)) return null;
  const marks = page.marks.map(row => row.slice());
  const row = marks[column];
  if (row[person] === value) return null;
  const old = row.indexOf(value);
  if (value !== -1 && old !== -1) row[old] = row[person];
  row[person] = value;
  return { ...page, marks };
}

export const notebook = {
  fresh: () => ({ mode: 0, pages: cases.map(s => clean(s.names.length)) }),
  encode: data => data,
  fits: () => true,
  decode(book, data) {
    check(index(data?.mode, cases.length) && Array.isArray(data.pages) && data.pages.length === cases.length);
    const pages = data.pages.map(({ heard, marks, closed }, i) => {
      const file = folder(book, i);
      check(Array.isArray(heard) && heard.length <= file.leads.length);
      check(new Set(heard).size === heard.length && heard.every(id => index(id, file.leads.length)));
      check(Array.isArray(marks) && marks.length === 2);
      for (const row of marks) {
        check(Array.isArray(row) && row.length === file.size);
        const tokens = row.filter(x => x !== -1);
        check(tokens.every(n => index(n, file.size)) && new Set(tokens).size === tokens.length);
      }
      const page = { heard, marks, closed };
      check(closed === false || closed === true && verdict(file, page).status === 'solved');
      return page;
    });
    return { mode: data.mode, pages };
  },
};
