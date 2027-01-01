// Durable, bounded state for a timed regional rail plan or a recoverable missed connection.
export const TIMED_KEY = 'koop:rail-timed-plan:1';
const legValid = x => x && Number.isInteger(x.depart)&&Number.isInteger(x.arrive)&&x.arrive>=x.depart;
const valid = v => v && (v.ok===true||v.ok===false) && Array.isArray(v.legs) && v.legs.length<=32 &&
  v.legs.every(legValid) && (v.ok===true || (Number.isInteger(v.failedAt)&&Array.isArray(v.alternatives)&&v.alternatives.length<=8));
export function saveTimedPlan(plan,storage=globalThis.sessionStorage) {
  try { if (!plan) storage.removeItem(TIMED_KEY); else storage.setItem(TIMED_KEY,JSON.stringify(plan)); return true; } catch { return false; }
}
export function readTimedPlan(storage=globalThis.sessionStorage) {
  try { const raw=storage.getItem(TIMED_KEY); if (!raw||raw.length>8192) return null; const plan=JSON.parse(raw); return valid(plan)?plan:null; } catch { return null; }
}
export function clearTimedPlan(storage=globalThis.sessionStorage) { try { storage.removeItem(TIMED_KEY); } catch {} }
