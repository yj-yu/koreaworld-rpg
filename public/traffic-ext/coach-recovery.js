// 지방 공항·시외버스 결행 복구 상태. 운임 계산은 담당 모듈에 남긴다.
const VERSION = 1, DEFAULT_TTL = 30 * 60, KEY = 'kw.coach.recovery.v1';
const finite = n => Number.isFinite(n);
const cleanPoint = p => finite(p?.x) && finite(p?.z) ? { x: +p.x, z: +p.z } : null;
const cleanName = s => typeof s === 'string' ? s.trim().slice(0, 80) : '';
function readSaved(read) { try { const v = read?.(KEY), d = typeof v === 'string' ? JSON.parse(v) : v; return d?.version === VERSION ? d : null; } catch { return null; } }
export const recoveryKey = (bus, stop) => String(bus ?? '') + '@' + String(stop ?? '');
export function createCoachRecovery({ now = () => Date.now() / 1000, read, write, remove, ttl = DEFAULT_TTL } = {}) {
  let selection = null; const failed = new Map(); let revision = 0;
  const prune = t => { for (const [k, v] of failed) if (v.until <= t) failed.delete(k); };
  const snapshot = (t = now()) => { prune(t); return { version: VERSION, selection: selection && { ...selection, point: selection.point && { ...selection.point } }, failed: [...failed.values()].map(v => ({ ...v })), savedAt: t }; };
  const save = () => { try { const d = snapshot(); if (d.selection || d.failed.length) write?.(KEY, JSON.stringify(d)); else remove?.(KEY); } catch {} };
  function select({ origin, target, point, serviceKey = '' } = {}) { const from = cleanName(origin), to = cleanName(target); if (!from || !to) return false; selection = { origin: from, target: to, point: cleanPoint(point), serviceKey: cleanName(serviceKey), at: now() }; revision++; save(); return true; }
  function clear() { selection = null; failed.clear(); revision++; save(); }
  function complete(target = '') { if (!selection || !target || selection.target === target) { selection = null; revision++; save(); return true; } return false; }
  function quarantine({ bus, stop, until, reason = 'failed' } = {}) { const end = finite(until) ? until : now() + 90; if (!bus || !stop || end <= now()) return false; failed.set(recoveryKey(bus, stop), { bus: String(bus), stop: String(stop), until: end, reason: String(reason).slice(0, 40) }); revision++; save(); return true; }
  function blocked(bus, stop, t = now()) { prune(t); const v = failed.get(recoveryKey(bus, stop)); return !!v && v.until > t; }
  function alternatives(list = [], { stop, clock = now(), target } = {}) { prune(clock); const wanted = cleanName(target || selection?.target); return list.filter(v => { const id = v?.bus ?? v?.id ?? v?.key, to = cleanName(v?.target || v?.to || wanted); return id != null && (!wanted || !to || to === wanted) && !blocked(id, stop ?? v?.stop, clock) && v?.available !== false; }).sort((a, b) => (a.departure ?? a.min ?? Infinity) - (b.departure ?? b.min ?? Infinity) || (a.distance ?? 0) - (b.distance ?? 0)); }
  function rebook(list, context = {}) { const choice = alternatives(list, context)[0] || null; if (choice) return { status: 'rebooked', choice, revision }; const t = context.clock ?? now(), waits = [...failed.values()].filter(v => v.until > t).map(v => v.until); return { status: 'waiting', retryAt: waits.length ? Math.min(...waits) : t + 30, choice: null, revision }; }
  function failAndRebook({ bus, stop, until, reason, alternatives: list = [], ...context } = {}) { quarantine({ bus, stop, until, reason }); return rebook(list, { ...context, stop }); }
  function restore(data = readSaved(read), t = now()) { if (!data || data.version !== VERSION) return false; if (finite(data.savedAt) && t - data.savedAt > ttl) { remove?.(KEY); return false; } const to = cleanName(data.selection?.target), from = cleanName(data.selection?.origin); selection = to && from ? { origin: from, target: to, point: cleanPoint(data.selection.point), serviceKey: cleanName(data.selection.serviceKey), at: data.selection.at } : null; failed.clear(); for (const v of Array.isArray(data.failed) ? data.failed : []) if (v?.bus && v?.stop && finite(v.until) && v.until > t) failed.set(recoveryKey(v.bus, v.stop), { bus: String(v.bus), stop: String(v.stop), until: v.until, reason: String(v.reason || 'failed') }); revision++; save(); return !!selection; }
  restore();
  return { select, clear, complete, quarantine, blocked, alternatives, rebook, failAndRebook, snapshot, restore, get selection() { return selection && { ...selection, point: selection.point && { ...selection.point } }; }, get failedCount() { prune(now()); return failed.size; }, get revision() { return revision; } };
}
