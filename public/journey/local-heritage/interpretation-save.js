import { verifyInterpretationArchive } from './interpretation-archive.js';
const key = 'seoulworld-rpg.heritage-interpretation.v1';
export function readInterpretation(storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(key);\n    if (!raw) return null;\n    const value = JSON.parse(raw);\n    if (value.archive && !verifyInterpretationArchive(value.archive)) return { ...value, archive: null, final: false };\n    return value; } catch { return null; }
}
export function writeInterpretation(value, storage = globalThis.localStorage) {
  try { storage?.setItem(key, JSON.stringify({ ...value, v: 1, updatedAt: Date.now() })); return true; } catch { return false; }
}
export { key as interpretationSaveKey };
