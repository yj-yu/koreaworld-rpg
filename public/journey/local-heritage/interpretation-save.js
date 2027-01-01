const key = 'seoulworld-rpg.heritage-interpretation.v1';
export function readInterpretation(storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export function writeInterpretation(value, storage = globalThis.localStorage) {
  try { storage?.setItem(key, JSON.stringify({ ...value, v: 1, updatedAt: Date.now() })); return true; } catch { return false; }
}
export { key as interpretationSaveKey };
