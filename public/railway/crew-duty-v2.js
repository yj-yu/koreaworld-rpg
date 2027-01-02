// KW24 regional railway crew-duty v2. Lazy, mobile-safe in-game activity.
import { ACTIONS, STATIONS, stationAt, freshState, decode, encode, reduce, canReward, evaluation, shiftFor, passengerBrief } from './crew-duty-core-v2.js';
const KEY = 'koreaworld.railway-crew-duty.v2';
const G = () => window.__game;
const english = () => document.documentElement.lang === 'en';
const text = (ko, en) => english() ? en : ko;
const read = () => { try { return decode(localStorage.getItem(KEY)); } catch { return null; } };
let state = read() || freshState();
let mounted = false;
const save = () => { try { localStorage.setItem(KEY, encode(state)); } catch {} };
const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const stationTitle = station => text(station.name, station.en);
const routeText = station => {
  const shift = shiftFor(station, state.shiftId);
  return shift ? shift.route[state.segmentIndex] || shift.route[2] : '';
};
const card = async (title, body, choices) => {
  const visit = await import('../god/visit.js');
  return new Promise(done => visit.sideCard(
    `<div class="k" translate="no">${esc(title)}</div><p class="t" translate="no">${esc(body)}</p>`,
    choices.map(choice => ({ t: choice.label, aria: choice.aria || choice.label })),
    done, text('나가기', 'Leave')
  ));
};
const resultLine = () => {
  const e = evaluation(state);
  return text(`구간 ${Math.min(3, state.segmentIndex + 1)}/3 · 개찰 ${e.checks} · 안내 ${e.guidance} · 안전 ${e.brief} · 지연 ${e.delay} · 인계 ${e.handover}`,
    `Section ${Math.min(3, state.segmentIndex + 1)}/3 · Tickets ${e.checks} · Guidance ${e.guidance} · Brief ${e.brief} · Delay ${e.delay} · Handover ${e.handover}`);
};
const passengerLine = () => {
  if (!['on-board', 'service-check'].includes(state.phase)) return '';
  const p = passengerBrief(state);
  return text(`승객 ${p.ordinal}/3 · ${p.ticketLabel} · 요청: ${p.actionLabel}`,
    `Passenger ${p.ordinal}/3 · ${p.ticketLabel} · Request: ${p.actionLabel}`);
};
const choicesFor = () => {
  if (state.phase === 'off-duty') return [{ label: text('근무표에 서명', 'Sign the roster'), action: 'sign' }, { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'signed-on') return [{ label: text('열차 인수', 'Accept the train'), action: 'accept' }, { label: text('취소', 'Cancel'), action: 'cancel' }];
  if (state.phase === 'pre-departure') return [{ label: text('안전방송·출입문 확인', 'Safety briefing and door check'), action: 'brief' }, { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }];
  if (state.phase === 'on-board') return [
    { label: text('승차권 개찰', 'Check ticket'), action: 'check' },
    { label: text('오승객 안내', 'Guide passenger'), action: 'guide' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  if (state.phase === 'service-check') return [
    { label: text('오승객 안내', 'Guide passenger'), action: 'guide' },
    { label: text('지연 보고', 'Report delay'), action: 'delay' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  if (state.phase === 'delay-report') return [
    { label: text('인계 메모 작성', 'Write handover note'), action: 'handover' },
    { label: text('근무 취소', 'Cancel duty'), action: 'cancel' }
  ];
  return [{ label: text('평가 확인 및 종료', 'Review and finish'), action: 'finish' }];
};
async function open(station) {
  if (state.stationId !== station.id) {
    if (state.phase !== 'off-duty') {
      const active = STATIONS.find(s => s.id === state.stationId);
      if (active) {
        G()?.toast?.(text('진행 중인 근무지로 돌아가세요. ', 'Return to your active station. ') + stationTitle(active));
        return;
      }
    }
    state = { ...freshState(station.id), completed: state.completed, rewardedShifts: state.rewardedShifts };
  }
  const shift = shiftFor(station, state.shiftId);
  const menu = choicesFor();
  const selected = await card(
    text(`${stationTitle(station)} · 승무 교대`, `${stationTitle(station)} · Crew change`),
    [state.lastResult || (shift ? `${shift.label} · ${shift.departure} · ${routeText(station)}` : text('근무표를 선택하세요.', 'Choose a roster.')), resultLine(), passengerLine()].filter(Boolean).join(' · '),
    menu
  );
  if (selected < 0 || !menu[selected]) return;
  const action = menu[selected].action;
  if (action === 'cancel') state = reduce(state, ACTIONS.CANCEL);
  if (action === 'sign') {
    const chosen = station.shifts[0];
    state = reduce(state, ACTIONS.SIGN_ON, { shiftId: chosen.id });
  }
  if (action === 'accept') state = reduce(state, ACTIONS.ACCEPT);
  if (action === 'brief') state = reduce(state, ACTIONS.SAFETY_BRIEF);
  if (action === 'check') {
    const result = await card(text('구간 개찰', 'Section ticket check'), text(`${routeText(station)} · 승객의 표 종류를 고르세요.`, `${routeText(station)} · Choose the ticket type.`), [
      { label: text('일반 승차', 'General'), aria: 'general' },
      { label: text('환승 승차', 'Transfer'), aria: 'transfer' },
      { label: text('어린이 승차', 'Child'), aria: 'child' },
      { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 3) state = reduce(state, ACTIONS.CHECK_TICKET, { ticket: ['general', 'transfer', 'child'][result] });
  }
  if (action === 'guide') {
    const result = await card(text('오승객 안내', 'Passenger guidance'), text('환승 승객인지 목적지 승객인지 판단하세요.', 'Decide whether the passenger needs a transfer platform.'), [
      { label: text('환승 승강장', 'Transfer platform'), aria: 'transfer' },
      { label: text('현재 객차', 'Stay in this car'), aria: 'board' },
      { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 2) state = reduce(state, ACTIONS.GUIDE, { destination: result === 0 ? 'transfer' : 'board' });
  }
  if (action === 'delay') {
    const result = await card(text('지연 보고', 'Delay report'), text('열차 운행일지에 지연 시간을 기록하세요.', 'Record the delay in the running log.'), [
      { label: text('지연 없음', 'No delay') }, { label: text('5분 지연', '5 minutes') },
      { label: text('20분 지연', '20 minutes') }, { label: text('취소', 'Cancel') }
    ]);
    if (result >= 0 && result < 3) state = reduce(state, ACTIONS.REPORT_DELAY, { minutes: [0, 5, 20][result] });
  }
  if (action === 'handover') {
    const result = await card(text('인계 메모', 'Handover note'), text('다음 승무원에게 전달할 내용을 선택하세요.', 'Choose what to pass to the next crew.'), [
      { label: text('지연 시각과 승객 상황 모두 전달', 'Pass delay and passenger status') },
      { label: text('지연만 전달', 'Pass delay only') },
      { label: text('취소', 'Cancel') }
    ]);
    if (result === 0) state = reduce(state, ACTIONS.HANDOVER, { note: '다음 승무원에게 지연과 승객 상황을 인계함' });
    if (result === 1) state = reduce(state, ACTIONS.HANDOVER, { note: '지연만 기록함' });
  }
  if (action === 'finish') {
    const rewardEligible = canReward(state, state.shiftId);
    state = reduce(state, ACTIONS.FINISH);
    if (rewardEligible) {
      const quests = await G()?.ensureQuests?.().catch(() => null);
      quests?.addXp?.(evaluation(state).grade === '우수' ? 30 : 15);
      state.rewardedShifts = [...new Set([...state.rewardedShifts, state.shiftId])];
    }
  }
  save();
  if (state.phase !== 'off-duty' || action === 'sign' || action === 'accept') setTimeout(() => open(station), 0);
}
export function start() {
  const game = G();
  if (!game?.interact?.register || mounted) return mounted;
  const origin = game.manifest?.origin;
  if (!origin) return false;
  const desks = STATIONS.map(station => ({
    station, px: (station.lon - origin.lon) * origin.kx,
    pz: (origin.lat - station.lat) * origin.kz
  }));
  mounted = true;
  game.interact.register({ near(x, z, out) {
    for (const {station, px, pz} of desks) {
      const distance = Math.hypot(x - px, z - pz);
      if (distance < 52) out.push({ kind: 'railway-crew-duty-v2', placeId: `railway-v2-${station.id}`, x: px, z: pz, r: 52,
        d: distance, icon: '🚆', label: text('승무 교대실', 'Crew change room'), run: () => open(station) });
    }
  }});
  game.railwayCrewDutyV2 = { get state() { return state; }, stationAt, evaluation, reset() { state = freshState(); save(); } };
  return true;
}
