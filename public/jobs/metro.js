// 지하철 기관사와 KTX 기관사 근무(번들 밖, jobs/duty.js가 부른다): 역에서 열차에 타 운전실에 앉고, 역마다 세 번 손으로 가리키며 확인한다.
//   정위치 정차, 출입문 열림, 출발 신호. 실제 기관사의 지적확인을 본떴고, 열차의 가속과 정차는 자동운전(ATO)이 맡는 것으로 단순화했다.
// KTX는 역 사이가 멀어 달리는 동안에도 할 일이 있다: 기관사가 깨어 있는지 묻는 운전자 경계장치에 답하고, 전기가 끊기는 절연 구간 앞에서 전력을 끊는다.
//   둘 다 실제 고속열차에 있는 일이지만, 나오는 자리(역 사이의 몇 분의 몇)는 추정이다. 실제 KTX는 기관사가 속도도 직접 다룬다.
// 열차는 metro/metro-walk.js의 시간표대로 달린다. 근무가 열차를 늦추거나 멈추지는 않는다. 확인할 수 있는 시간은 추정이다. 보수는 지나온 역 사이를 시간표대로 달린 시간으로 정한다(pay.js).
import { crew as uniform } from './wear.js';
import { card } from '../life/carried.js';
import { worth } from './pay.js';

const { hypot, round, min } = Math, G = () => globalThis.__game;
export const RUN = 4, DWELL = 10, BRAKE = 260; // 한 번 운행의 역 수, 정차 시간(초, metro-rail.js), 역에 다가간다고 보는 거리(m)
export const CHECKS = [['stop', '정위치에 멈추는지 확인하세요', '정위치 확인'], ['door', '출입문이 모두 열렸는지 확인하세요', '출입문 확인'], ['go', '출발 신호를 확인하세요', '출발 신호 확인']];
export const FAST = { run: 2, answer: 9, mid: [['alert', .22, '운전자 경계장치가 울립니다', '응답 버튼 누르기'], ['neutral', .52, '절연 구간입니다. 전력을 끊으세요', '전력 끊기']] }; // KTX: 한 번 운행의 역 수, 답할 시간(초), 달리는 동안 할 일의 자리
/** KTX가 역 사이에서 지금 할 일. d 떠나온 거리, len 역 사이(m), v m/s. 정차 준비와 겹치지 않는다 */
export const midAt = (d, len, v) => len < 6000 || v < 20 ? null : FAST.mid.find(q => d >= len * q[1] && d < min(len * q[1] + v * FAST.answer, len - BRAKE)) || null;
/** 지금 확인할 것. left: 다음 역까지 남은 거리(m), 서 있을 때는 age 정차 뒤 흐른 시간(초). 없으면 null */
export const checkAt = r => r.speed > 0 ? r.left < BRAKE ? 'stop' : null : r.age < .8 ? 'stop' : r.age < 5 ? 'door' : r.age < DWELL ? 'go' : null;

export function create(c, D, role) {
  const fast = role === 'ktx', N = fast ? FAST.run : RUN, EACH = fast ? 3 + FAST.mid.length : 3, WHO = fast ? 'KTX 기관사' : '지하철 기관사';
  const { st } = c; let told = '', shown = '', near = null, look = 0, J = null;
  const fresh = () => ({ stops: 0, sec: 0, leg: 0, ok: 0, all: 0, at: -1, hit: new Set(), live: false });
  function ask(key, o) { if (key === shown) return; shown = key; o ? card.show(o) : card.hide(); }
  let sub = null; G()?.ensureSubway?.().then(s => { sub = s; }, () => {});
  function station() {
    if (fast) { const p = st.pos; let b = null, bd = Infinity; for (const s of sub?.rail?.stations || []) { if (!s.lines.some(l => sub.rail.lines[l]?.brand === 'ktx')) continue; const d = hypot(s.exitX - p.x, s.exitZ - p.z); if (d < bd) { bd = d; b = s; } } return b && { name: b.name, x: b.exitX, z: b.exitZ }; }
    const q = sub?.getNearestStation?.(st.pos.x, st.pos.z, 20000), s = q?.station || q; return s?.name ? { name: s.name, x: s.exitX ?? s.x, z: s.exitZ ?? s.z } : null;
  }
  const mine = t => fast ? t.line?.brand === 'ktx' : !t.station.intercity; // 다른 회사나 다른 종류의 열차는 몰지 않는다
  function press(k, i) { if (J.at !== i || J.hit.has(k)) return; J.hit.add(k); J.ok++; globalThis.__koopSfx?.cue?.('kiosk_tap', .4); G()?.getPerson?.()?.userData?.acts?.start?.('point'); ask('ok' + k + i, null); }
  function rest() {
    const t = st.metro, r = t?.ride;
    if (!t) return { name: near ? `${near.name}역` : '지하철역', line: fast ? '기차역에서 KTX에 타세요' : '역으로 내려가 열차에 타세요', ...(near && { x: near.x, z: near.z }), acts: near && st.mode === 'walk' && hypot(near.x - st.pos.x, near.z - st.pos.z) > 400 ? [['go', '바로 가기', () => G().teleport(near.x, near.z)]] : [] };
    if (!mine(t)) return { name: WHO, line: fast ? 'KTX가 서는 승강장으로 가세요' : '지하철 승강장으로 가세요' };
    if (!r) return { name: WHO, line: fast ? '승강장에서 KTX에 타세요' : '승강장에서 열차에 타세요' };
    if (!r.cab) return { name: WHO, line: '운전실로 가세요' };
    const to = t.run.order[r.speed > 0 ? r.index + 1 : r.index]; return { name: to ? `${to.labelName || to.name}역` : WHO, line: J ? `운행 ${J.stops}/${N}역, 확인 ${J.ok}/${J.all}` : '다음 운행을 준비하는 중' };
  }
  function cab(t, r) {
    if (!J) J = fresh(); const go = r.speed > 0 || r.age >= DWELL, i = go ? r.index + 1 : r.index, len = t.run.tracks?.[r.index]?.length ?? Infinity;
    if (i >= t.run.order.length) return settle(true); // 종점이다
    if (i !== J.at) { if (J.live) { J.stops++; J.sec += J.leg; } J.at = i; J.leg = (t.run.tracks?.[i - 1]?.duration ?? 25) + DWELL; J.hit = new Set(); J.live = go; if (J.stops >= N) return finish(); if (J.live) J.all += EACH; } // 정차 중에 앉았으면 다음 역부터 센다
    if (!J.live) return ask('', null);
    const way = fast && r.speed > 0 && midAt(r.distance || 0, len, r.speed); if (fast && len < 6000 && !J.short?.has(i)) { (J.short ||= new Set()).add(i); J.all -= FAST.mid.length; }
    if (way && !J.hit.has(way[0])) return ask(way[0] + i, { title: way[2], line: `${t.run.order[i].labelName || t.run.order[i].name}역`, button: way[3], onPress: () => press(way[0], i) });
    const k = checkAt({ speed: r.speed, age: r.age, left: len - (r.distance || 0) }), q = k && !J.hit.has(k) && CHECKS.find(x => x[0] === k);
    ask(q ? k + i : '', q ? { title: q[1], line: `${t.run.order[i].labelName || t.run.order[i].name}역`, button: q[2], onPress: () => press(k, i) } : null);
  }
  function finish(n = N) { const { ok, all, sec } = J, right = all > 0 ? min(1, ok / all) : 1, part = n / N; ask('', null); J = null; D.done({ base: round(worth(role, sec) * (.4 + .6 * right) / 100) * 100, xp: round((120 + 140 * right) * part), tip: right === 1 && n >= N ? 1000 : 0, text: `${fast ? '🚄' : '🚇'} ${n}개 역 운행, 확인 ${min(ok, all)}/${all}` }); }
  // 종점에 닿거나 도중에 내리면 지나온 역만큼 받는다. last: 지금 서 있는 역까지 마쳤다. 아직 닿지 못한 역의 확인은 세지 않는다
  function settle(last = false) {
    if (!J) return ask('', null); const n = J.stops + (last && J.live ? 1 : 0); if (last && J.live) J.sec += J.leg;
    if (!last && J.live) { J.all -= J.short?.has(J.at) ? 3 : EACH; J.ok -= J.hit.size; }
    if (n > 0) finish(n); else { J = null; ask('', null); }
  }
  return {
    wear: uniform(fast ? { shirt: '#e6e9ee', vest: '#2a3040', hat: '#232a38' } : { shirt: '#dfe5ea', vest: '#1d2b45' }), rest, get run() { return J; },
    step(dt) {
      const t = st.metro, r = t?.ride; if (!t && (look -= dt) <= 0) { look = 2; near = station(); }
      if (t) D.here(); // 열차가 옮겨 준 거리는 순간이동이 아니다
      if (t && !mine(t)) settle(); else if (r?.cab) cab(t, r); else { if (J) settle(); ask(r ? 'cab' : '', r ? { title: '열차에 탔습니다', button: '운전실로 가기', onPress: () => { st.metro?.ride && !st.metro.ride.cab && st.metro.front(); } } : null); }
      const m = rest(), s = [m.name, m.line, m.x | 0].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    stop() { shown = ''; card.hide(); },
  };
}
