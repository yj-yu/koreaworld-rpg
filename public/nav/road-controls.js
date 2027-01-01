// Regional road controls shared by vehicle navigation and the traffic layer.
// Controls are data-driven so temporary works can be opened/closed without
// rebuilding the streamed national road graph.
const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const asMs = v => v == null ? NaN : v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(v);
export function activeAt(control, now = Date.now()) {
  if (!control) return false;
  if (control.active === true) return true;
  if (control.active === false) return false;
  const t = now instanceof Date ? now.getTime() : Number(now);
  const start = control.start == null ? -Infinity : asMs(control.start);
  const end = control.end == null ? Infinity : asMs(control.end);
  if (!Number.isFinite(t) || t < start || t >= end) return false;
  if (Array.isArray(control.days) && !control.days.includes(new Date(t).getDay())) return false;
  if (Array.isArray(control.hours) && control.hours.length === 2) {
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    const [a, b] = control.hours;
    if (a <= b ? h < a || h >= b : h < a && h >= b) return false;
  }
  return true;
}
const point = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const distanceToSegment = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
const segmentPoints = s => {
  if (!s) return null;
  if (point(s.a) && point(s.b)) return [s.a, s.b];
  const p = s.pts;
  if (Array.isArray(p) && p.length >= 4) return [[p[0], p[1]], [p.at(-2), p.at(-1)]];
  return null;
};
export function controlBlocksSegment(control, segment) {
  const ab = segmentPoints(segment);
  if (!ab) return false;
  const line = control?.segment || control?.road || control?.span;
  if (!Array.isArray(line) || line.length < 4) return false;
  const a = [line[0], line[1]], b = [line.at(-2), line.at(-1)];
  const radius = Number.isFinite(control.radius) ? control.radius : 14;
  const ux = b[0] - a[0], uz = b[1] - a[1], vx = ab[1][0] - ab[0][0], vz = ab[1][1] - ab[0][1];
  const parallel = Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) || 1) < .28;
  if (!parallel) return false;
  const ll = ux * ux + uz * uz || 1;
  const t0 = ((ab[0][0] - a[0]) * ux + (ab[0][1] - a[1]) * uz) / ll;
  const t1 = ((ab[1][0] - a[0]) * ux + (ab[1][1] - a[1]) * uz) / ll;
  if ((Math.min(1, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1))) * Math.sqrt(ll) <= radius) return false;
  return distanceToSegment(ab[0][0], ab[0][1], a, b) <= radius ||
    distanceToSegment(ab[1][0], ab[1][1], a, b) <= radius ||
    distanceToSegment(a[0], a[1], ab[0], ab[1]) <= radius;
}
export function createRegionalRoadControls({ now = () => Date.now(), storage = null, key = 'koreaworld:regional-road-controls', controls = [] } = {}) {
  const items = new Map();
  let revision = 0;
  const load = value => {
    for (const c of value || []) if (c?.id) items.set(c.id, clone(c));
  };
  try { load(controls); const saved = storage instanceof Map ? storage.get(key) : storage?.getItem?.(key); if (saved) load(JSON.parse(saved).controls); } catch {}
  const active = c => activeAt(c, now());
  const snapshot = () => ({ version: 1, revision, controls: [...items.values()].map(clone) });
  const persist = () => { try { const data = JSON.stringify(snapshot()); if (storage instanceof Map) storage.set(key, data); else storage?.setItem?.(key, data); } catch {} return snapshot(); };
  const publish = control => {
    if (!control?.id) throw new TypeError('road control requires id');
    items.set(control.id, clone(control)); revision++; return persist();
  };
  const remove = id => { const changed = items.delete(id); if (changed) { revision++; persist(); } return changed; };
  const replace = next => {
    const before = JSON.stringify([...items.values()]);
    const incoming = Array.isArray(next) ? next : [];
    if (before === JSON.stringify(incoming)) return snapshot();
    items.clear(); load(incoming); revision++; return persist();
  };
  const current = () => [...items.values()].filter(active).map(clone);
  const blocked = ({ segment } = {}) => current().some(c => c.kind !== 'turn' && controlBlocksSegment(c, segment));
  const routeStatus = points => {
    const hit = [];
    for (const c of current()) {
      const line = c.segment || c.road || c.span;
      if (!Array.isArray(line) || line.length < 4) continue;
      for (let i = 1; i < points.length; i++) {
        if (controlBlocksSegment(c, { a: points[i - 1], b: points[i] })) { hit.push(c); break; }
      }
    }
    return { blocked: hit.length > 0, controls: hit, revision };
  };
  return { publish, remove, replace, persist, snapshot, current, blocked, routeStatus, activeAt: active, get revision() { return revision; } };
}
export function filterFromSnapshot(snapshot, now = Date.now()) {
  const controls = (snapshot?.controls || []).filter(c => activeAt(c, now));
  return {
    revision: Number(snapshot?.revision) || 0,
    controls,
    blocked: ({ segment } = {}) => controls.some(c => c.kind !== 'turn' && controlBlocksSegment(c, segment)),
  };
}
