// Player-facing island return flow. It mounts only after the real game has exposed window.__game.
// The coordinator remains pure; this adapter supplies routes, buttons, storage and world teleports.
import { createIslandReturn, RETURN_STATUS, planReturn } from './island-return.js';

const SAVE_KEY = 'koop.island-return.v2';
const DAY = 24 * 60;
const ROUTES = [
  { id: 'jeju-mokpo', from: 'jeju', to: 'mokpo', name: '제주 → 목포 / Jeju → Mokpo',
    sailMinutes: 150, boardingMinutes: 15, alternatives: ['jeju-wando'],
    services: [{ id: 'morning', departures: [6 * 60 + 30] }, { id: 'afternoon', departures: [13 * 60] }, { id: 'evening', departures: [18 * 60] }] },
  { id: 'jeju-wando', from: 'jeju', to: 'wando', name: '제주 → 완도 / Jeju → Wando',
    sailMinutes: 110, boardingMinutes: 15, alternatives: ['jeju-mokpo'],
    services: [{ id: 'morning', departures: [7 * 60] }, { id: 'afternoon', departures: [14 * 60 + 20] }] },
  { id: 'ulleung-pohang', from: 'ulleung', to: 'pohang', name: '울릉 → 포항 / Ulleung → Pohang',
    sailMinutes: 210, boardingMinutes: 20, alternatives: ['ulleung-donghae'],
    services: [{ id: 'morning', departures: [7 * 60 + 20] }, { id: 'late', departures: [15 * 60] }] },
  { id: 'ulleung-donghae', from: 'ulleung', to: 'donghae', name: '울릉 → 동해 / Ulleung → Donghae',
    sailMinutes: 180, boardingMinutes: 20, alternatives: ['ulleung-pohang'],
    services: [{ id: 'morning', departures: [8 * 60] }, { id: 'late', departures: [16 * 60] }] },
  { id: 'hongdo-mokpo', from: 'hongdo', to: 'mokpo', name: '홍도 → 목포 / Hongdo → Mokpo',
    sailMinutes: 140, boardingMinutes: 15, alternatives: ['hongdo-heuksando'],
    services: [{ id: 'morning', departures: [7 * 60] }, { id: 'afternoon', departures: [14 * 60] }] },
  { id: 'hongdo-heuksando', from: 'hongdo', to: 'heuksando', name: '홍도 → 흑산도 / Hongdo → Heuksando',
    sailMinutes: 55, boardingMinutes: 10, alternatives: ['hongdo-mokpo'],
    services: [{ id: 'morning', departures: [8 * 60 + 30] }, { id: 'afternoon', departures: [15 * 60 + 30] }] },
];

const PORTS = {
  mokpo: { id: 'mokpo-passenger-terminal', busStop: 'mokpo-terminal', walkMinutes: 12, lat: 34.7898, lon: 126.3922 },
  wando: { id: 'wando-passenger-terminal', busStop: 'wando-terminal', walkMinutes: 10, lat: 34.3108, lon: 126.7550 },
  pohang: { id: 'pohang-passenger-terminal', busStop: 'pohang-terminal', walkMinutes: 14, lat: 36.0190, lon: 129.3650 },
  donghae: { id: 'donghae-passenger-terminal', busStop: 'donghae-terminal', walkMinutes: 11, lat: 37.5030, lon: 129.1300 },
  heuksando: { id: 'heuksando-passenger-terminal', busStop: 'heuksando-terminal', walkMinutes: 9, lat: 34.6850, lon: 125.4300 },
};
const finalStop = 'mainland-home';
const buses = {};
for (const [id, p] of Object.entries(PORTS)) buses[p.busStop] = [
  { id: id + '-local', to: finalStop, departures: [8 * 60 + 30, 12 * 60 + 30, 16 * 60 + 30, 20 * 60], rideMinutes: 35 },
];


const nowClock = () => {
  const d = new Date(), day = Math.floor(d.getTime() / 86400000), now = d.getHours() * 60 + d.getMinutes();
  return { day, now };
};
const toXZ = (G, lat, lon) => {
  try {
    const v = G.toXZ?.(lat, lon);
    if (Array.isArray(v)) return v;
    if (v && Number.isFinite(v.x) && Number.isFinite(v.z)) return [v.x, v.z];
    const origin = G?.manifest?.origin;
    if (origin) return [(lon-origin.lon)*origin.kx, (origin.lat-lat)*origin.kz];
  } catch {}
  return null;
};
const move = (G, point, toast) => {
  const v = point?.lat == null ? null : toXZ(G, point.lat, point.lon);
  if (!v || typeof G.safeTeleport !== 'function') return false;
  Promise.resolve(G.safeTeleport(v[0], v[1], point.label || '귀환 항구', point.lat, point.lon, { search: true })).catch(() => toast?.('항구 지형을 불러오지 못했습니다.', true));
  return true;
};
const text = (el, value) => { el.textContent = value == null ? '' : String(value); };
const koStatus = {
  idle: '대기 중', selecting: '항로 선택', boarding: '승선 준비', sailing: '항해 중',
  'port-walk': '항구 정류장으로 이동', 'bus-wait': '연계버스 대기', 'bus-ride': '연계버스 탑승',
  interrupted: '여정 중단 · 재개 가능', complete: '귀환 완료',
};

export function mountIslandReturn({ G = window.__game, toast } = {}) {
  if (document.getElementById('island-return')) return window.__islandReturn;
  const panel = document.createElement('section');
  panel.id = 'island-return';
  panel.setAttribute('aria-label', '섬 귀환 여행');
  panel.style.cssText = 'position:fixed;right:12px;top:12px;z-index:20;width:min(360px,calc(100vw - 24px));max-height:min(78vh,620px);overflow:auto;padding:14px;border:1px solid #334155;border-radius:16px;background:rgba(8,15,27,.94);color:#e2e8f0;box-shadow:0 16px 48px #0008;font:14px/1.45 system-ui,sans-serif;display:none';
  const launcher = document.createElement('button');
  launcher.type = 'button'; launcher.id = 'island-return-launcher'; launcher.textContent = '⛴ 섬 귀환';
  launcher.setAttribute('aria-label', '섬 귀환 여행 열기');
  launcher.style.cssText = 'position:fixed;right:12px;bottom:14px;z-index:19;border:1px solid #38bdf8;border-radius:999px;padding:11px 15px;background:#082f49;color:#e0f2fe;font:700 13px system-ui,sans-serif;box-shadow:0 6px 20px #0008';
  document.body.append(launcher, panel);
  const title = document.createElement('h2'); title.style.margin = '0 0 8px'; title.textContent = '섬 귀환 여행 / Island return';
  const status = document.createElement('p'); status.style.margin = '0 0 10px'; status.setAttribute('role', 'status');
  const detail = document.createElement('p'); detail.style.cssText = 'margin:0 0 10px;color:#bae6fd';
  detail.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div'); actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:7px;margin:8px 0';
  const routes = document.createElement('div'); routes.style.cssText = 'display:grid;gap:7px';
  const close = document.createElement('button'); close.type = 'button'; close.textContent = '닫기'; close.style.cssText = 'float:right;padding:4px 8px';
  panel.append(close, title, status, detail, actions, routes);
  const controller = createIslandReturn({
    routes: ROUTES, ports: PORTS, buses, onToast: toast,
    onEvent: (event, next) => { if (event?.event === 'cancelled') toast?.('결항: 대체 항로도 없습니다. 다음 날 귀환을 안내합니다.', true); if (event?.event === 'selected' && next?.fallbackFrom) toast?.('선택 항로 결항으로 대체 항로를 예약했습니다.'); },
    onChange: render,
  });
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } })();
  if (saved) controller.restore(saved);

  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(controller.save())); } catch {} }
  function button(label, fn, primary = false) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.style.cssText = 'padding:8px 10px;border-radius:9px;border:1px solid ' + (primary ? '#38bdf8' : '#475569') + ';background:' + (primary ? '#0c4a6e' : '#1e293b') + ';color:#f8fafc';
    b.onclick = () => { fn(); save(); render(controller.snapshot()); };
    actions.append(b);
  }
  function render(s = controller.snapshot()) {
    actions.replaceChildren(); routes.replaceChildren();
    text(status, '상태: ' + (koStatus[s.status] || s.status));
    const p = s.plan;
    const fallback = s.fallbackFrom ? ' · 결항 대체: ' + s.fallbackFrom : '';
    const nextDay = p?.bus?.day != null && p?.arrivalDay != null && p.bus.day > p.arrivalDay ? ' · 다음 날 연결' : '';
    const walk = p?.walkMinutes != null ? ' · 항구→정류장 ' + p.walkMinutes + '분' : '';
    text(detail, p ? (p.from + ' → ' + p.to + fallback + ' · ' + (p.bus ? '버스 ' + p.bus.departure + '분' : '연결편 재계산 필요') + walk + nextDay) : (s.reason === 'cancelled' ? '선택 항로와 대체 항로가 모두 결항했습니다. 다음 날 다시 선택하세요.' : (s.reason || '출발 섬과 귀환 항구를 선택하세요.')));
    if (s.status === RETURN_STATUS.IDLE || s.status === RETURN_STATUS.SELECTING) {
      const c = nowClock();
      for (const route of ROUTES) {
        const preview = planReturn({ routes: ROUTES, ports: PORTS, buses, routeId: route.id, now: c.now, day: c.day, finalStop });
        const b = document.createElement('button'); b.type = 'button'; b.textContent = route.name;
        b.setAttribute('aria-label', route.name + ' · ' + (preview.reason === 'connected' ? '당일 버스 연결' : preview.reason === 'cancelled' ? '결항, 대체 항로 확인' : '다음 날 연결 가능'));
        b.style.cssText = 'text-align:left;padding:10px;border-radius:9px;border:1px solid ' + (preview.reason === 'cancelled' ? '#f59e0b' : '#475569') + ';background:#0f172a;color:#f8fafc';
        const meta = document.createElement('small'); meta.style.cssText = 'display:block;margin-top:4px;color:#bae6fd';
        meta.textContent = preview.reason === 'connected' ? '항구 도착 후 당일 연계버스' : preview.reason === 'cancelled' ? '결항 · 대체 항로 자동 안내' : preview.reason === 'port-arrival-no-connection' ? '항구 도착 후 연결편 재계산' : '다음 날 첫 운항/버스 안내';
        b.append(meta);
        b.onclick = () => { const now = nowClock(); controller.select({ routeId: route.id, now: now.now, day: now.day, finalStop }); save(); render(); };
        routes.append(b);
      }
    }
    if (s.status === RETURN_STATUS.BOARDING) button('여객선 승선', () => controller.depart(s.plan.departure), true);
    if (s.status === RETURN_STATUS.SAILING) button('항구 도착', () => { controller.arrive(s.plan.arrival, s.plan.delayMinutes); move(G, PORTS[s.plan.to], toast); }, true);
    if (s.status === RETURN_STATUS.PORT_WALK) button('정류장까지 걷기', () => controller.reachStop(s.plan.arrival + s.plan.walkMinutes), true);
    if (s.status === RETURN_STATUS.BUS_WAIT) button('연계버스 탑승', () => controller.boardBus(s.plan.bus.at), true);
    if (s.status === RETURN_STATUS.BUS_RIDE) button('귀환 완료', () => { controller.complete(s.now + s.plan.bus.rideMinutes); toast?.('연계버스 여정을 마쳤습니다.'); }, true);
    if (s.status === RETURN_STATUS.INTERRUPTED) {
      button('연결편 다시 계산', () => controller.refreshConnection(s.now), true);
      if (s.plan) button('여정 재개', () => controller.resume());
    }
    if (![RETURN_STATUS.IDLE, RETURN_STATUS.COMPLETE].includes(s.status) && s.plan) button('귀환 취소 · 대체 항로', () => controller.cancel(s.now, 'player-cancel'));
    if (s.status === RETURN_STATUS.COMPLETE) button('새 귀환 여행', () => { controller.restore({ version: 1, status: RETURN_STATUS.IDLE, history: [], completed: s.completed }); save(); render(); });
  }
  launcher.onclick = () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; render(); };
  close.onclick = () => { panel.style.display = 'none'; };
  window.__islandReturn = { controller, open: () => { panel.style.display = 'block'; render(); }, element: panel };
  render();
  return window.__islandReturn;
}
