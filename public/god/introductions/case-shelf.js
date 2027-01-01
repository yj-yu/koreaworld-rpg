import { readFileCode } from './case-code.js';

export const slots = 4;

export function caseShelf() {
  const entries = Array(slots).fill(null);
  function read(index) {
    if (!Number.isInteger(index) || !entries[index]) return null;
    return structuredClone(entries[index]);
  }
  function list() {
    return entries.map((_, index) => read(index));
  }
  function preview(input) {
    const file = readFileCode(input);
    if (!file) return null;
    const existing = () => entries.findIndex(f => f?.code === file.code);
    return {
      file: structuredClone(file),
      existing: existing(),
      available: entries.findIndex(f => !f),
      insert(index) {
        if (!Number.isInteger(index) || index < 0 || index >= slots ||
            entries[index] || existing() >= 0) return false;
        entries[index] = file;
        return true;
      },
    };
  }
  function remove(index, code) {
    if (!Number.isInteger(index) || !entries[index] || entries[index].code !== code) return false;
    entries[index] = null;
    return true;
  }
  return { read, list, preview, remove };
}
