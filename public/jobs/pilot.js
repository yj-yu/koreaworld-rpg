// 여객기 기장 근무(번들 밖, jobs/duty.js가 부른다): 공항에서 탑승교를 지나 조종석에 앉고, 직접 이륙해 목적지 활주로에 내린다.
// 편과 시간표, 조종석 예약, 유도로 주행은 공항(airports/boarding.js) 그대로다. st.flightPlan이 지금 맡은 편을 알려 준다.
// 순항: 실제 여객기도 순항은 자동조종이 맡는다. 이륙한 뒤 누르면 목적지 활주로 앞 최종 접근 자리로 시간을 건너뛴다(놀이를 위한 단순화). 그래서 보수는 거리가 아니라 한 편에 걸리는 시간으로 정한다(pay.js).
import { airports, point, local } from '../airports/layout.js';
import { clock, domesticTerminal, schedule } from '../airports/service.js';
import { crew as uniform } from './wear.js';
import { card } from '../life/carried.js';
import { worth, SEC } from './pay.js';

const { hypot, atan2, PI, max, min, abs, round, tan } = Math, G = () => globalThis.__game;
export const FINAL = 6500, SLOPE = 3 * PI / 180, SPEED = 82; // 접근을 시작하는 거리(m), 활공각 3도, 접근 속도(m/s)
/** 활주로에 들어서는 두 길 가운데 땅이 낮은 쪽: { x, z, y, yaw, name }. ground(x, z) 땅 높이 */
export function approach(field, runway, ground) {
  const len = runway.length, ways = [[0, 1, runway.low], [len, -1, runway.high]].map(([s, d, name]) => {
    let over = -Infinity; for (let k = 500; k <= FINAL; k += 500) { const [x, z] = point(runway, s - d * k), h = ground(x, z); if (Number.isFinite(h)) over = max(over, h - field.y - k * tan(SLOPE)); }
    const [x, z] = point(runway, s - d * FINAL); return { x, z, y: field.y + 30 + (FINAL + 300) * tan(SLOPE), yaw: atan2(runway.u * d, runway.v * d) + PI, name, over };
  });
  return ways[0].over <= ways[1].over + 5 ? ways[0] : ways[1];
}
/** 활주로 위에 있나 */
export const onRunway = (field, x, z) => field.strips.some(r => { const [a, b] = local(r, x, z); return a > -80 && a < r.length + 80 && abs(b) < r.width / 2 + 12; });

export function create(c, D) {
  const { st } = c; let told = '', shown = '', F = null, touch = 0, wasAir = false, still = 0, busy = false;
  const seats = on => globalThis.document?.body?.classList?.toggle?.('duty-pilot', on); // 승객 자리 단추 대신 조종석 단추만 보인다(E 키가 겹친다)
  if (globalThis.document?.head && !document.getElementById('duty-pilot-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'duty-pilot-css', textContent: 'body.duty-pilot #air-prompt{display:none!important}' }));
  const flying = () => st.mode === 'drive' && G()?.fleet?.currentId === 'airliner' ? st.car : null, km = f => hypot(f.x0 + f.x1 - 2 * D.me().x, f.z0 + f.z1 - 2 * D.me().z) / 2;
  function ask(key, o) { if (key === shown) return; shown = key; key ? card.show(o) : card.hide(); }
  function home() {
    const p = D.me();
    let f, nearest = Infinity;
    for (const field of airports) {
      const dx = field.x0 + field.x1 - 2 * p.x, dz = field.z0 + field.z1 - 2 * p.z;
      const distance = dx * dx + dz * dz;
      if (distance <= nearest) { nearest = distance; f = field; }
    }
    // Only the domestic hub offers pilot duty. Inside, keep the actual hall.
    // Both ordinary Busan stands have a domestic boarding cycle.
    const t = !st.hallEye && (f.code === 'ICN' || f.code === 'GMP') ? domesticTerminal(f)
      : f.terminals.reduce((a, b) => hypot(a.x - p.x, a.z - p.z) < hypot(b.x - p.x, b.z - p.z) ? a : b);
    const [x, z] = t.big ? t.entry : point(t, t.door, 30);
    return { f, t, x, z };
  }
  async function go() { const h = home(); await G().teleport(h.x, h.z); st.yaw = h.t.ry + PI; st.camYaw = h.t.ry; }
  // 순항을 건너뛰어 최종 접근 자리로
  async function cruise() {
    const C = flying(); if (!C || busy || !F) return; busy = true; ask('', null);
    const v = globalThis.document?.createElement('div'); if (v) { v.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0b1420;opacity:0;transition:opacity .5s;pointer-events:none'; document.body.append(v); v.offsetWidth; v.style.opacity = 1; await new Promise(r => setTimeout(r, 520)); }
    try {
      const f = F.to, r = domesticTerminal(f).runway, a = approach(f, r, c.ground); if (flying() !== C) return;
      C.pos.set(a.x, a.y, a.z); C.yaw = a.yaw; C.speed = SPEED; C.vy = -SPEED * tan(SLOPE); C.pitch = -.02; C.roll = 0; C.auto = null; C.airT = 1; st.pos.copy(C.pos); st.camYaw = a.yaw; F.final = a.name; D.here();
      D.say(`🛬 ${f.name} ${a.name} 활주로에 접근합니다. 속도를 줄이며 내려가세요`); await G()?.streamer?.ensureInitial?.(a.x, a.z);
    } finally { busy = false; if (v) { v.style.opacity = 0; setTimeout(() => v.remove(), 600); } }
  }
  function land() {
    const base = worth('pilot', SEC.pilot()), soft = touch < 2.5, r = `${F.from.name} → ${F.to.name}`; F = null; ask('', null);
    D.done({ base, xp: 420, tip: soft ? base * .1 : 0, text: soft ? `✈️ ${r} 운항 완료, 부드러운 착륙` : `✈️ ${r} 운항 완료` });
  }
  function rest() {
    const C = flying(), p = st.flightPlan;
    if (F && C) { const r = domesticTerminal(F.to).runway, [x, z] = point(r, r.length / 2), kts = round(C.speed * 1.944), ft = round((C.agl || 0) * 3.281 / 10) * 10; return { name: `${F.to.name}`, line: (C.agl || 0) < .6 ? wasAir ? '활주로에서 멈추세요' : D.keys('활주로에서 W로 가속하고 Space로 기수를 드세요', '활주로에서 가속하고 기수를 드세요') : `${kts}kt, ${ft}ft`, x, z, acts: (C.agl || 0) > 250 && !F.final ? [['cruise', '자동조종 순항', cruise]] : [] }; }
    if (p?.phase === 'seat') return { name: `${p.from.name} → ${p.to.name}`, line: '조종석에 앉았습니다. 출발을 기다리세요' };
    if (st.airCabin) return { name: '기내', line: '조종석에 앉으세요' };
    const h = home(), inside = st.hallEye; if (inside && h.t.big) { const J = st.airTrip?.flight; return J ? { name: `${h.f.name} → ${J.name}`, line: `${J.gate}번 탑승구, 출발까지 ${max(0, round(J.at - clock.now() / 1000))}초` } : { name: h.f.name, line: '다음 국내선 편을 기다리는 중' }; }
    if (inside) {
      // A future slot supplies only the destination. Its open flag and
      // countdown are for a later instant, not the time at this gate.
      const now = clock.now(), q = schedule(h.f, h.t, now);
      const s = q.open ? q : schedule(h.f, h.t, now + q.next * 1000);
      return { name: `${h.f.name} → ${s.dest.name}`, line: q.open ? `탑승 중, 출발까지 ${q.left}초. 보안검색을 지나 기내로 가세요` : `다음 탑승까지 ${q.next}초. 보안검색을 지나 기다리세요` };
    }
    return { name: h.f.name, line: hypot(h.x - D.me().x, h.z - D.me().z) < 60 ? '여객청사로 걸어 들어가세요' : '공항으로 가세요', x: h.x, z: h.z, acts: hypot(h.x - D.me().x, h.z - D.me().z) > 400 && st.mode !== 'fly' ? [['go', '바로 가기', go]] : [] };
  }
  return {
    wear: uniform({ shirt: '#eef1f4', vest: '#141b2c', hat: '#141b2c' }), rest, get flight() { return F; }, cruise, holding: () => !!F,
    start() { seats(true); },
    step(dt) {
      const C = flying(), p = st.flightPlan;
      if (C && p?.phase === 'fly' && !F) { F = { from: p.from, to: p.to, final: '' }; st.flightPlan = null; wasAir = false; still = 0; D.here(); }
      if (F && !C) { F = null; ask('', null); if (!busy) D.lost('운항을 마치지 못했습니다'); }
      if (F && C) {
        if (C.wrecked || (C.hp ?? 100) <= 0) { F = null; D.lost('운항을 마치지 못했습니다'); }
        else {
          const air = (C.agl || 0) > .6; if (air) { wasAir ||= C.agl > 20; touch = max(0, -(C.vy || 0)); still = 0; }
          else if (wasAir && onRunway(F.to, C.pos.x, C.pos.z) && abs(C.speed) < 4) { if ((still += dt) > 1) land(); }
          else if (wasAir && abs(C.speed) < 4 && km(F.to) > 5000) { if ((still += dt) > 3) { F = null; D.lost('다른 곳에 내려 운항을 마치지 못했습니다'); } }
        }
      }
      ask(!F && st.airCabin && !p ? 'seat' : F && C && (C.agl || 0) > 250 && !F.final && !busy ? 'cruise' : '', !F && st.airCabin ? { title: '기장님을 기다리고 있습니다', button: '조종석에 앉기', onPress: () => G().toggleCar() } : { title: '순항 고도에 올랐습니다', button: '자동조종 순항', onPress: cruise });
      const m = rest(), s = [m.name, m.line, m.x | 0, m.acts?.length].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    stop() { seats(false); shown = ''; card.hide(); F = null; },
  };
}
