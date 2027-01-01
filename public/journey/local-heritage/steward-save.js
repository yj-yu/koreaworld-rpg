import { migrateSave } from './steward-model.js';

export const saveKey = 'seoulworld-rpg.local-heritage.steward.v2';

export function readSave(storage = globalThis.localStorage) {
  try { return migrateSave(JSON.parse(storage?.getItem(saveKey) || '{}')); } catch { return migrateSave(null); }
}

export function writeSave(save, storage = globalThis.localStorage) {
  const next = migrateSave(save);
  try { storage?.setItem(saveKey, JSON.stringify(next)); } catch { return false; }
  return true;
}

export function mergeSaves(local, remote) {
  const left = migrateSave(local);
  const right = migrateSave(remote);
  const cases = { ...right.cases, ...left.cases };
  for (const [key, incoming] of Object.entries(right.cases || {})) {
    const current = left.cases?.[key];
    if (current && Number(current.updatedAt || 0) > Number(incoming.updatedAt || 0)) cases[key] = current;
  }
  return { ...right, ...left, v: 2, cases, selected: left.selected || right.selected || null };
}
