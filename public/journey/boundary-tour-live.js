import { createBoundaryTourCore } from './boundary-tour-core.js';
import { circuitIndex, resolveDistrict } from './district-tour-core.js';
import { setPin, releasePin } from './map-pins.js';

const LABEL = '🧭 도 경계 탐방';
export function createBoundaryTourLive({ G, core, toXZ, map, toast, save, reward, excludeIds = new Set() }) {
  const saved = core.saved; let catalog = [], route = null, game = null, pin = null, loading = null;
  const boundaryState = () => (saved.boundary ??= { routes: {}, closed: {}, done: {} });
  const position = () => G?.st?.pos || { x: 0, z: 0 };
  const title = r => r?.city || r?.id?.replace(/^district:link:/, '') || '도 경계 코스';
  async function loadCatalog() {
    if (catalog.length) return catalog;
    if (!loading) loading = Promise.resolve().then(() => {
      const S = boundaryState();
      catalog = circuitIndex(core.cities, position(), toXZ, S.done).filter(c => c.city?.id?.startsWith('district:link:') && !excludeIds.has(c.city.id)).map(c => ({ ...c, boundary: true }));
      return catalog;
    });
    return loading;
  }
  function setDestination(explicit = true) {
    const nx = game?.next(), m = map?.();
    if (!nx || !m) { if (pin) { releasePin(pin); pin = null; } return nx; }
    pin = setPin(m, pin, { x: nx.stop.x, z: nx.stop.z, label: nx.stop.name }, explicit); return nx;
  }
  async function open(id) {
    await loadCatalog(); const card = catalog.find(c => c.city?.id === id); if (!card) return null;
    const resolved = await resolveDistrict(id, core.cities, toXZ); if (!resolved) return null;
    route = resolved; game = createBoundaryTourCore([route], saved);
    const old = boundaryState().routes[id];
    const opened = old ? game.resumeSaved(id, { hub: old.active?.hub, direction: old.active?.direction }) : game.open(id, { hub: route.stops[0].name });
    if (!opened) return null; setDestination(true); save?.();
    toast?.(LABEL + ': ' + title(route) + (game.got.length ? ' ' + game.got.length + '/' + route.stops.length + ' 재개' : ' 출발') + ' · 다음 ' + (game.next()?.stop.name || ''));
    return route;
  }
  async function restore() { const S = boundaryState(), id = Object.keys(S.routes).find(k => S.routes[k]?.active); return id ? open(id) : null; }
  function stop() { if (!game) return false; const n = game.got.length; game.stop(); if (pin) { releasePin(pin); pin = null; } save?.(); toast?.(LABEL + ': ' + (n ? n + '개 진행을 저장했습니다' : '중단했습니다')); return true; }
  function closeNext() {
    if (!game?.active || game.snapshot().pending) return false; const nx = game.next(), i = nx?.i; if (!nx || !Number.isInteger(i)) return false;
    const r = game.active.stops, a = r[i], b = r[(i + 1) % r.length], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    const north = { name: a.name + ' 우회-북', kind: 'l', icon: '📍', x: (a.x+b.x)/2 - dz/len*90, z: (a.z+b.z)/2 + dx/len*90 };
    const south = { name: a.name + ' 우회-남', kind: 'l', icon: '📍', x: (a.x+b.x)/2 + dz/len*90, z: (a.z+b.z)/2 - dx/len*90 };
    const ok = game.close(i, '임시 구간 통제', [{ id: 'north-' + i, label: '북쪽 우회', stops: [north] }, { id: 'south-' + i, label: '남쪽 우회', stops: [south] }]);
    if (ok) { save?.(); toast?.('⛔ 다음 구간이 통제되었습니다. 우회 경로를 선택하세요.'); } return ok;
  }
  function choose(id) { const picked = game?.choose(id); if (!picked) return false; setDestination(true); save?.(); toast?.('↪️ ' + picked.label + ' 선택 · ' + picked.stops.map(s => s.name).join(', ')); return true; }
  function tick(x, z, now = Date.now()) {
    if (!game?.active) return null; const ev = game.step(x, z, now); if (!ev) return null;
    if (ev.type === 'closure') { toast?.('⛔ 통제 구간입니다. J 카드에서 우회 경로를 선택하세요.'); return ev; }
    if (ev.type === 'complete') { reward?.(250, 3000); toast?.('🏁 ' + title(route) + ' 완주 기록 저장 · 보상은 한 번만 지급됩니다'); }
    else if (ev.route?.stop) toast?.('📍 ' + ev.route.stop.name + ' 도착 · ' + ev.missing.length + '개 남음');
    setDestination(false); save?.(); return ev;
  }
  const snapshot = () => game?.snapshot() || { active: null, visited: [], missing: [], next: null, pending: null };
  function card() {
    const s = snapshot(), buttons = [];
    if (s.active) {
      const p = s.pending, desc = p ? '⛔ ' + p.reason + '<br>' + p.options.map(o => '⬜ <span>' + o.label + '</span>').join('<br>') : s.visited.length + '/' + (s.visited.length+s.missing.length) + ' 기록 · ' + s.missing.length + '개 미방문<br>➡️ ' + (s.next?.stop?.name || '완주');
      if (p) for (const o of p.options) buttons.push(['↪️ ' + o.label, () => choose(o.id)]); else buttons.push(['⛔ 다음 구간 통제', closeNext]);
      buttons.push(['🧭 다음 거점 표시', () => setDestination()]); buttons.push(['⏸ 저장하고 멈추기', stop]);
      return { got: false, title: LABEL + ' · ' + title(route), desc, btns: buttons };
    }
    return { got: false, title: LABEL, desc: catalog.length ? '기존 시티 투어와 별도인 도 경계 코스 ' + catalog.length + '개. 중단한 코스는 저장 후 같은 거점에서 재개합니다.' : '도 경계 코스를 불러오는 중입니다.', btns: buttonsForCatalog() };
  }
  function buttonsForCatalog() { if (!catalog.length) return [['코스 목록 다시 불러오기', async () => { await loadCatalog(); }]]; return catalog.slice(0, 8).map(c => [c.city.name + ' 경계 코스', () => open(c.city.id)]); }
  function buttons() { const s = snapshot(); if (s.active) return [['🧭 도 경계 탐방 열기', () => card()], ...card().btns.slice(0, 2)]; return [['🧭 도 경계 탐방 코스 선택', async () => { await loadCatalog(); toast?.('도 경계 코스 ' + catalog.length + '개를 J 카드에서 선택하세요'); }], ...buttonsForCatalog().slice(0, 3)]; }
  loadCatalog().then(restore).catch(() => {});
  return { loadCatalog, open, restore, stop, closeNext, choose, tick, snapshot, card, buttons, get active() { return game?.active || null; }, get saved() { return saved; } };
}