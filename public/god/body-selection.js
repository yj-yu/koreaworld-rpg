// The active selection belongs to one tab, the live wallet to the shared
// save. Check them only at a handoff or charge, never during a frame.
export const STORE = 'seoulworld-rpg.body.v1';
export const selection = new WeakMap();
export const selectedBody = ls => selection.get(ls);

export function walletHolder() {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return 'me';
    const raw = ls.getItem(STORE), stored = raw == null ? { v: 1, cur: 'me', by: {} } : JSON.parse(raw);
    if (stored?.v !== 1 || !stored.by || typeof stored.cur !== 'string' || !stored.cur) return null;
    const here = selectedBody(ls);
    return here && here !== stored.cur ? null : stored.cur;
  } catch {
    return null;
  }
}
