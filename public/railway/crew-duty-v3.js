// KW24 regional railway crew-duty v3: lazy, mobile-safe, section-aware in-game activity.
import { ACTIONS, STATIONS, stationAt, freshState, decode, encode, reduce, canReward, evaluation, shiftFor } from './crew-duty-core-v3.js';
const KEY = 'koreaworld.railway-crew-duty.v3';
const G = () => window.__game;
const english = () => document.documentElement.lang === 'en';
const text = (ko, en) => english() ? en : ko;
const read = () => { try { return decode(localStorage.getItem(KEY)); } catch { return null; } };
let state = read() || freshState();
let mounted = false;
const save = () => { try { localStorage.setItem(KEY, encode(state)); } catch {} };
const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const stationTitle = station => text(station.name, station.en);
const routeText = station => { const shift = shiftFor(station, state.shiftId); return shift?.route[state.segmentIndex] || ''; };
const statusText = () => {
  const e = evaluation(state);
  return text(`개찰 ${e.checks} · 안내 ${e.guidance} · 구간 인계 ${e.sections} · 지연 ${e.delay} · 최종 인계 ${e.handover}`,
    `Tickets ${e.checks} · Guidance ${e.guidance} · Section handovers ${e.sections} · Delay ${e.delay} · Final handover ${e.handover}`);
};
const card = async (title, body, choices) => {
  const visit = await import('../god/visit.js');
  return new Promise(done => visit.sideCard(
    `<div class="k" translate="no">${esc(title)}</div><p class="t" translate="no">${esc(body)}</p><small translate="no">${esc(statusText())}</small>`,
    choices.map(choice => ({ t: choice.label, aria: choice.aria || choice.label })),
    done, text('나가기', 'Leave')
  ));
};
const choicesFor = station => {
  if (state.phase === 'off-duty') return [...(station?.shifts || []).map(shift => ({ label: text(`${shift.label} · ${shift.departure}`, `${shift.en} · ${shift.departure}`), action: 'sign', shiftId: shift.id })), { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'signed-on') return [{ label: text('열차 인수', 'Accept the train'), action: 'accept' }, { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'on-board') return [{ label: text(`第 ${state.segmentIndex + 1} 구간 개찰`, `Section ${state.segmentIndex + 1} ticket check`), action: 'check' }, { label: text('오승객 안내', 'Guide passenger'), action: 'guide' }, { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }];
  if (state.phase === 'section-review') return [{ label: text('구간 인계 후 다음 구간', 'Handover section and continue'), action: 'advance' }, { label: text('오승객 안내', 'Guide passenger'), action: 'guide' }, { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }];
  if (state.phase === 'service-check') return [{ label: text('오승객 안내', 'Guide passenger'), action: 'guide' }, { label: text('지연 보고', 'Report delay'), action: 'delay' }, { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }];
  if (state.phase === 'delay-report') return [{ label: text('최종 인계 메모 작성', 'Write final handover note'), action: 'handover' }, { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }];
  return [{ label: text('평가 확인 및 종료', 'Review and finish'), action: 'finish' }];
};
async function open(station) {
  if (state.stationId !== station.id) {
    if (state.phase !== 'off-duty') { G()?.toast?.(text('진행 중인 근무지로 돌아가세요. ', 'Return to your active station. ') + stationTitle(STATIONS.find(s => s.id === state.stationId))); return; }
    state = { ...freshState(station.id), completed: state.completed, rewardedShifts: state.rewardedShifts };
    save();
  }
  const menu = choicesFor(station);
  const selected = await card(text(`${stationTitle(station)} · 승무 교대`, `${stationTitle(station)} · Crew change`),
    state.lastResult || (state.phase === 'off-duty' ? text('근무표를 선택하세요.', 'Choose a roster.') : `${routeText(station)} · ${statusText()}`), menu);
  if (selected < 0 || !menu[selected]) return;
  const action = menu[selected].action;
  if (action === 'cancel') state = reduce(state, ACTIONS.CANCEL);
  if (action === 'sign') state = reduce(state, ACTIONS.SIGN_ON, { shiftId: menu[selected].shiftId });
  if (action === 'accept') state = reduce(state, ACTIONS.ACCEPT);
  if (action === 'advance') state = reduce(state, ACTIONS.ADVANCE_SEGMENT);
  if (action === 'check') {
    const result = await card(text('구간 개찰', 'Section ticket check'), text(`${routeText(station)} · 승객의 표 종류를 고르세요.`, `${routeText(station)} · Choose the ticket type.`), [
      { label: text('일반 승차', 'General'), aria: 'general' }, { label: text('환승 승차', 'Transfer'), aria: 'transfer' },
      { label: text('어린이 승차', 'Child'), aria: 'child' }, { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 3) state = reduce(state, ACTIONS.CHECK_TICKET, { ticket: ['general', 'transfer', 'child'][result] });
  }
  if (action === 'guide') {
    const result = await card(text('오승객 안내', 'Passenger guidance'), text('마지막으로 확인한 승객을 맞는 승강장으로 안내하세요.', 'Guide the last checked passenger to the correct platform.'), [
      { label: text('환승 승강장', 'Transfer platform'), aria: 'transfer' }, { label: text('현재 객차', 'Stay in this car'), aria: 'board' }, { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 2) state = reduce(state, ACTIONS.GUIDE, { destination: result === 0 ? 'transfer' : 'board' });
  }
  if (action === 'delay') {
    const result = await card(text('지연 보고', 'Delay report'), text('열차 운행일지에 지연 시간을 기록하세요.', 'Record the delay in the running log.'), [
      { label: text('지연 없음', 'No delay') }, { label: text('5분 지연', '5 minutes') }, { label: text('20분 지연', '20 minutes') }, { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 3) state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: [0, 5, 20][result] });
  }
  if (action === 'handover') {
    const result = await card(text('최종 인계 메모', 'Final handover note'), text('지연과 승객 상황을 모두 남겨야 다음 승무원이 운행을 이어갈 수 있습니다.', 'Include both delay and passenger situation so the next crew can continue safely.'), [
      { label: text('지연 시각과 승객 상황 모두 기록', 'Record delay time and passenger situation'), aria: 'complete' },
      { label: text('지연만 기록', 'Record delay only'), aria: 'short' }, { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 2) state = reduce(state, ACTIONS.HANDOVER, { note: result === 0 ? '지연 시각과 승객 상황을 다음 승무원에게 인계함' : '지연만 기록함' });
  }
  if (action === 'finish') {
    const rewardEligible = canReward(state, state.shiftId);
    state = reduce(state, ACTIONS.FINISH);
    if (rewardEligible) {
      const quests = await G()?.ensureQuests?.().catch(() => null);
      quests?.addXp?.(evaluation(state).grade === '우수' ? 30 : 15);
      state.rewardedShifts = [...new Set([...state.rewardedShifts, state.shiftId])];
      save();
    }
  }
  save();
  if (state.phase !== 'off-duty' || action === 'sign' || action === 'accept' || action === 'advance') setTimeout(() => open(station), 0);
}
export function start() {
  const game = G();
  if (!game?.interact?.register || mounted) return mounted;
  const origin = game.manifest?.origin;
  if (!origin) return false;
  mounted = true;
  game.interact.register({ near(x, z, out) {
    for (const station of STATIONS) {
      const px = (station.lon - origin.lon) * origin.kx, pz = (origin.lat - station.lat) * origin.kz;
      const distance = Math.hypot(x - px, z - pz);
      if (distance < 52) out.push({ kind: 'railway-crew-duty-v3', placeId: `railway-v3-${station.id}`, x: px, z: pz, r: 52,
        d: distance, icon: '🚆', label: text('승무 교대실', 'Crew change room'), run: () => open(station) });
    }
  }});
  game.railwayCrewDutyV3 = { get state() { return state; }, stationAt, evaluation, reset() { state = freshState(); save(); } };
  return true;
}
