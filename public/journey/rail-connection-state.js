// Durable, bounded state for a timed regional rail plan.
export const TIMED_KEY = 'koop:rail-timed-plan:1';
const valid = v => v && v.ok===true && Array.isArray(v.legs) && v.legs.length<=32 &&
  v.legs.every(x=>Number.isInteger(x.depart)&&Number.isInteger(x.arrive)&&x.arrive>=x.depart);
export function saveTimedPlan(plan, storage=globalThis.sessionStorage) {
  try { if (!plan) storage.removeItem(TIMED_KEY); else storage.setItem(TIMED_KEY,JSON.stringify(plan)); return true; } catch { return false; }
}
export function readTimedPlan(storage=globalThis.sessionStorage) {
  try { const raw=storage.getItem(TIMED_KEY); if (!raw || raw.length>8192) return null; const plan=JSON.parse(raw); return valid(plan)?plan:null; } catch { return null; }
}
export function clearTimedPlan(storage=globalThis.sessionStorage) { try { storage.removeItem(TIMED_KEY); } catch {} }
