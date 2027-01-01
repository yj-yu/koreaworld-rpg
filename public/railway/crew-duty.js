// Lazy regional railway crew-duty activity. Loaded only after the game is ready.
import { ACTIONS, STATIONS, stationAt, freshState, decode, encode, reduce, canReward, evaluation } from './crew-duty-core.js';
const KEY = 'koreaworld.railway-crew-duty.v1';
const G = () => window.__game;
const tr = s => window.__i18n?.tr?.(s) ?? s;
let state = null, mounted = false;
const read = () => { if (state) return state; try { state = decode(localStorage.getItem(KEY)); } catch {} return state ||= freshState(); };
const save = () => { try { localStorage.setItem(KEY, encode(state)); } catch {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const card = async (title, body, choices) => {
  const V = await import('../god/visit.js');
  return new Promise(done => V.sideCard(`<div class="k" translate="no">${esc(tr(title))}</div><p class="t" translate="no">${esc(tr(body))}</p>`, choices.map(t => ({ t: tr(t) })), done, tr('나가기')));
};
const prompt = (out, s) => { const g = G(); const p = g.st.pos, x = (s.lon - g.manifest.origin.lon) * g.manifest.origin.kx, z = (g.manifest.origin.lat - s.lat) * g.manifest.origin.kz; const d = Math.hypot(p.x - x, p.z - z); if (d < 48) out.push({ kind:'railway-crew-duty', placeId:'railway-'+s.id, x, z, r:48, d, icon:'🚆', label:tr('승무 교대실'), run:() => open(s) }); };
async function open(station) {
  read(); const q = [`근무표 확인 · ${station.name}`, '열차 승무 교대에 참여합니다.'], actions = [];
  if (state.phase === 'off-duty') actions.push('근무표에 서명');
  else if (state.phase === 'signed-on') actions.push('열차 인수');
  else if (state.phase === 'on-board') actions.push('구간 개찰');
  else if (state.phase === 'service-check') actions.push('오승객 안내', '지연 인계');
  else actions.push('평가 다시 보기');
  actions.push('취소');
  const pick = await card(q[0], state.lastResult || q[1], actions); if (pick < 0 || actions[pick] === '취소') { state = reduce(state, ACTIONS.CANCEL); save(); return; }
  const label = actions[pick]; let next = state;
  if (label === '근무표에 서명') next = reduce(state, ACTIONS.SIGN_ON, { shiftId: station.id + '-' + new Date().toISOString().slice(0,10) });
  if (label === '열차 인수') next = reduce(state, ACTIONS.ACCEPT);
  if (label === '구간 개찰') { const choice = await card('구간 개찰', '이번 승객의 표를 판별하세요.', ['일반 승차', '환승 승차', '취소']); if (choice === 2 || choice < 0) return; next = reduce(state, ACTIONS.GATE, { answer: choice ? 'transfer' : 'board' }); }
  if (label === '오승객 안내') { const choice = await card('오승객 안내', '잘못 탄 승객에게 어디를 안내할까요?', ['다음 승강장', '현재 객차', '취소']); if (choice === 2 || choice < 0) return; next = reduce(state, ACTIONS.GUIDE, { answer: choice ? 'car' : 'platform' }); }
  if (label === '지연 인계') { const choice = await card('지연 인계', '지연 사실과 인계 메모를 남기세요.', ['5분 지연 · 인계', '20분 지연 · 인계', '메모 없이 종료']); next = reduce(state, ACTIONS.HANDOVER, choice < 2 ? { delayMinutes: choice ? 20 : 5, note:'handover' } : { delayMinutes: 0 }); }
  state = next; save(); if (state.phase === 'complete' && canReward(state)) { const g = G(); const earned = evaluation(state).grade === '우수' ? 30 : 15; const q = await g.ensureQuests?.().catch(() => null); q?.addXp?.(earned); state.rewardedShift = state.shiftId; save(); }
  if (state.phase !== 'complete') setTimeout(() => open(station), 0);
}
export function start() {
  const g = G(); if (!g?.interact?.register || mounted) return mounted;
  mounted = true; read();
  g.interact.register({ near(x, z, out) { for (const s of STATIONS) prompt(out, s); } });
  g.railwayCrewDuty = { get state() { return read(); }, reset() { state = freshState(); save(); }, stationAt, evaluation };
  return true;
}
